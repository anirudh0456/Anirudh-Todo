import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { SUPABASE_URL, setRemember, supabase } from './supabase'
import { publicAnonKey } from '../../utils/supabase/info'

/** Where email links return to (verification + password reset) */
export const redirectUrl = () => Capacitor.isNativePlatform() ? 'com.todo.app://auth/callback' : `${location.origin}${location.pathname}`

type LinkEvent = { kind: 'verified' } | { kind: 'recovery' } | { kind: 'error'; message: string; recovery: boolean } | null

interface AuthCtx {
  ready: boolean
  session: Session | null
  user: User | null
  /** set when the user arrived from a password-reset link */
  recovery: boolean
  link: LinkEvent
  clearLink: () => void
  endRecovery: () => void
}

const Ctx = createContext<AuthCtx | null>(null)

/** Read Supabase's link results from the URL once, before the client consumes them. */
function readLink(): LinkEvent {
  const h = new URLSearchParams(location.hash.replace(/^#/, ''))
  const q = new URLSearchParams(location.search)
  const err = h.get('error_description') || q.get('error_description')
  const type = h.get('type') || q.get('type')
  if (err) return { kind: 'error', message: err.replace(/\+/g, ' '), recovery: /recovery/i.test(type ?? '') }
  if (type === 'recovery') return { kind: 'recovery' }
  if (type === 'signup' || type === 'email_change') return { kind: 'verified' }
  return null
}

const initialLink = typeof location !== 'undefined' ? readLink() : null

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [recovery, setRecovery] = useState(initialLink?.kind === 'recovery')
  const [link, setLink] = useState<LinkEvent>(initialLink)

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      setSession(data.session)
      setReady(true)
      // Google sign-in opened in a popup: hand the session back and close.
      if (data.session && window.opener && window.name === 'todo-google') setTimeout(() => window.close(), 300)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') setRecovery(false)
    })
    // Android OAuth and email links return through the registered app deep link.
    let deepLinkListener: { remove: () => Promise<void> } | undefined
    if (Capacitor.isNativePlatform()) {
      const handleAuthUrl = async (url: string) => {
        if (!url.startsWith('com.todo.app://auth/callback')) return
        try {
          await Browser.close()
        } catch { /* Browser may already be closed */ }
        const callback = new URL(url)
        const code = callback.searchParams.get('code')
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) setLink({ kind: 'error', message: error.message, recovery: false })
        } else {
          const hash = new URLSearchParams(callback.hash.replace(/^#/, ''))
          const access_token = hash.get('access_token')
          const refresh_token = hash.get('refresh_token')
          if (access_token && refresh_token) {
            const { error } = await supabase.auth.setSession({ access_token, refresh_token })
            if (error) setLink({ kind: 'error', message: error.message, recovery: false })
          }
          const type = hash.get('type')
          if (type === 'recovery') setRecovery(true)
          if (type === 'signup' || type === 'email_change') setLink({ kind: 'verified' })
        }
      }
      App.addListener('appUrlOpen', ({ url }) => handleAuthUrl(url)).then((handle) => { deepLinkListener = handle })
      App.getLaunchUrl().then((launch) => { if (launch?.url) void handleAuthUrl(launch.url) })
    }
    // tidy tokens / error params out of the address bar
    if (location.hash.includes('access_token') || location.hash.includes('error')) setTimeout(() => history.replaceState(null, '', location.pathname + location.search), 0)
    return () => {
      alive = false
      sub.subscription.unsubscribe()
      deepLinkListener?.remove()
    }
  }, [])

  const value = useMemo<AuthCtx>(
    () => ({ ready, session, user: session?.user ?? null, recovery, link, clearLink: () => setLink(null), endRecovery: () => setRecovery(false) }),
    [ready, session, recovery, link],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth outside AuthProvider')
  return c
}

/* ---------------------------------------------------------------- actions */

/** Human messages for Supabase Auth errors */
export function friendly(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e)
  const status = (e as { status?: number })?.status
  if (/failed to fetch|network/i.test(m)) return 'You’re offline. Check your connection and try again.'
  if (/invalid login credentials/i.test(m)) return 'That email and password don’t match.'
  if (/email not confirmed/i.test(m)) return 'Please verify your email first — check your inbox for the link.'
  if (/already registered|already exists/i.test(m)) return 'An account with this email already exists. Try signing in.'
  if (/rate limit|too many/i.test(m) || status === 429) return 'Too many attempts. Please wait a few minutes and try again.'
  if (/provider is not enabled|unsupported provider/i.test(m)) return 'Google sign-in isn’t enabled for this app yet.'
  if (/same.*password|different from the old/i.test(m)) return 'Choose a password different from your current one.'
  if (/password/i.test(m) && /least|short|weak/i.test(m)) return 'That password is too weak. Use at least 8 characters with letters and numbers.'
  if (/expired|invalid.*(token|link|otp)/i.test(m)) return 'This link has expired or was already used. Request a new one.'
  if (/not authorized|email_address_not_authorized/i.test(m)) return 'We can’t send email to this address yet. The app’s email service is still being set up — please try again later.'
  if (/valid email|invalid email/i.test(m)) return 'Enter a valid email address.'
  return m || 'Something went wrong. Please try again.'
}

export async function signIn(email: string, password: string, remember: boolean) {
  setRemember(remember)
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw error
}

/** Returns 'verify' when email confirmation is required (the default). */
export async function signUp(name: string, email: string, password: string): Promise<'verify' | 'signed-in' | 'exists'> {
  setRemember(true)
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { full_name: name.trim() }, emailRedirectTo: redirectUrl() },
  })
  if (error) throw error
  // Supabase hides existing accounts: it returns a user with no identities.
  if (data.user && data.user.identities && data.user.identities.length === 0) return 'exists'
  return data.session ? 'signed-in' : 'verify'
}

export async function resendVerification(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: redirectUrl() } })
  if (error) throw error
}

export async function sendReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectUrl() })
  if (error) throw error
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}

/**
 * Google OAuth. Inside an iframe (e.g. an embedded preview) Google refuses to
 * render, so open a popup; the popup finishes sign-in, shares the session and
 * closes itself. Otherwise use a normal redirect.
 */
/** Public auth settings — tells us whether Google is enabled before redirecting */
let providers: Promise<Record<string, boolean>> | null = null
const enabledProviders = () =>
  (providers ??= fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: publicAnonKey } })
    .then((r) => r.json())
    .then((j) => j.external ?? {})
    .catch(() => {
      providers = null
      return { google: true } // unknown → let Supabase decide
    }))

export async function signInWithGoogle() {
  if (!(await enabledProviders()).google) throw new Error('provider is not enabled')
  setRemember(true)
  const native = Capacitor.isNativePlatform()
  const framed = window.self !== window.top
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirectUrl(), skipBrowserRedirect: framed || native, queryParams: { prompt: 'select_account' } },
  })
  if (error) throw error
  if (native && data?.url) {
    await Browser.open({ url: data.url })
    return
  }
  if (framed && data?.url) {
    const w = window.open(data.url, 'todo-google', 'width=480,height=680')
    if (!w) throw new Error('Allow pop-ups for this site to continue with Google.')
    // The popup writes the session to shared storage; pick it up here.
    await new Promise<void>((resolve, reject) => {
      const t0 = Date.now()
      const iv = setInterval(async () => {
        const { data: s } = await supabase.auth.getSession()
        if (s.session) {
          clearInterval(iv)
          resolve()
        } else if (w.closed && Date.now() - t0 > 1500) {
          clearInterval(iv)
          // the popup may have stored it just before closing
          const { data: last } = await supabase.auth.getSession()
          last.session ? resolve() : reject(new Error('Google sign-in was cancelled.'))
        }
      }, 700)
    })
  }
}

export async function signOut() {
  await supabase.auth.signOut()
}

/** Password guidance: 8+ chars with letters and numbers. */
export function passwordStrength(p: string) {
  let score = 0
  if (p.length >= 8) score++
  if (/[a-z]/i.test(p) && /\d/.test(p)) score++
  if (p.length >= 12 || /[^a-z0-9]/i.test(p)) score++
  return { score, ok: p.length >= 8 && /[a-z]/i.test(p) && /\d/.test(p), label: ['Too short', 'Weak', 'Good', 'Strong'][score] }
}
