import { useEffect, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowLeft, Check, CircleAlert, Eye, EyeOff, KeyRound, Lock, Mail, MailCheck, UserRound, CircleCheck } from 'lucide-react'
import { useStore } from '../lib/store'
import { setDevice } from '../lib/device'
import { friendly, passwordStrength, resendVerification, sendReset, signIn, signInWithGoogle, signUp, updatePassword, useAuth } from '../lib/auth'
import { getRemember } from '../lib/supabase'
import { ease } from '../lib/motion'
import { LogoMark } from '../components/Logo'
import { Toggle, cx } from '../components/ui'
import type { AuthView } from '../lib/types'

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

/* ---------------------------------------------------------------- pieces */

function Field({
  icon: Icon,
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  inputMode,
  error,
  trailing,
  autoFocus,
}: {
  icon: typeof Mail
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  autoComplete?: string
  inputMode?: 'email' | 'text'
  error?: string
  trailing?: ReactNode
  autoFocus?: boolean
}) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <div
        className={cx(
          'flex h-[52px] items-center gap-3 rounded-[16px] bg-surface px-4 transition-shadow duration-200 focus-within:shadow-[0_0_0_2px_var(--accent)]',
          error ? 'shadow-[0_0_0_1.5px_var(--danger)]' : 'shadow-[0_0_0_1px_var(--hairline-2)]',
        )}
      >
        <Icon size={18} strokeWidth={1.8} className="shrink-0 text-ink-3" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          type={type}
          placeholder={label}
          aria-label={label}
          aria-invalid={!!error}
          autoComplete={autoComplete}
          inputMode={inputMode}
          autoCapitalize={type === 'email' || inputMode === 'email' ? 'none' : undefined}
          spellCheck={false}
          autoFocus={autoFocus}
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-4"
        />
        {trailing}
      </div>
      {error && <span className="mt-1.5 block px-1 text-[12.5px] text-danger">{error}</span>}
    </label>
  )
}

function PasswordField(props: Omit<Parameters<typeof Field>[0], 'icon' | 'type' | 'trailing'>) {
  const [show, setShow] = useState(false)
  return (
    <Field
      {...props}
      icon={Lock}
      type={show ? 'text' : 'password'}
      trailing={
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full text-ink-3">
          {show ? <EyeOff size={18} strokeWidth={1.8} /> : <Eye size={18} strokeWidth={1.8} />}
        </button>
      }
    />
  )
}

function Strength({ value }: { value: string }) {
  if (!value) return null
  const s = passwordStrength(value)
  const color = s.score <= 1 ? 'var(--danger)' : s.score === 2 ? 'var(--p-med)' : 'var(--accent)'
  return (
    <div className="flex items-center gap-2.5 px-1">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1 flex-1 rounded-full transition-colors duration-300" style={{ background: i < s.score ? color : 'var(--hairline-2)' }} />
        ))}
      </div>
      <span className="w-[64px] text-right text-[12px] font-semibold" style={{ color }}>
        {s.label}
      </span>
    </div>
  )
}

function Primary({ children, loading, disabled, onClick }: { children: ReactNode; loading?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <motion.button
      type="submit"
      onClick={onClick}
      disabled={disabled || loading}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.1 }}
      className="accent-fill specular relative flex h-[52px] w-full items-center justify-center gap-2 rounded-[16px] text-[16px] font-semibold disabled:opacity-50"
    >
      {loading ? <span className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-label="Loading" /> : children}
    </motion.button>
  )
}

function GoogleButton({ onError, label = 'Continue with Google' }: { onError: (m: string) => void; label?: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.1 }}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        onError('')
        try {
          await signInWithGoogle()
        } catch (e) {
          onError(friendly(e))
        } finally {
          setBusy(false)
        }
      }}
      className="flex h-[52px] w-full items-center justify-center gap-3 rounded-[16px] bg-surface text-[15.5px] font-semibold text-ink shadow-[inset_0_1px_0_var(--glass-hi),0_0_0_1px_var(--hairline-2)] disabled:opacity-60"
    >
      {busy ? (
        <span className="size-5 animate-spin rounded-full border-2 border-ink-3 border-r-transparent" aria-label="Loading" />
      ) : (
        <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden>
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
      )}
      {label}
    </motion.button>
  )
}

function Alert({ tone = 'danger', children }: { tone?: 'danger' | 'info'; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2, ease }}
      className="overflow-hidden"
      role="alert"
    >
      <div className={cx('flex items-start gap-2.5 rounded-[14px] px-3.5 py-3 text-[13.5px] leading-snug', tone === 'danger' ? 'bg-danger-soft text-ink' : 'bg-accent-soft text-ink')}>
        {tone === 'danger' ? <CircleAlert size={17} strokeWidth={2} className="mt-px shrink-0 text-danger" /> : <CircleCheck size={17} strokeWidth={2} className="mt-px shrink-0 text-accent-strong" />}
        <span>{children}</span>
      </div>
    </motion.div>
  )
}

const Divider = () => (
  <div className="flex items-center gap-3 text-[12.5px] font-medium text-ink-3">
    <span className="h-px flex-1 bg-hairline-2" />
    or
    <span className="h-px flex-1 bg-hairline-2" />
  </div>
)

function Header({ title, body, icon }: { title: string; body?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-7 text-center">
      <div className="mb-5 flex justify-center">{icon ?? <LogoMark size={60} className="drop-shadow-[0_12px_24px_rgba(52,120,229,0.28)]" />}</div>
      <h1 className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-ink">{title}</h1>
      {body && <p className="mx-auto mt-2 max-w-[320px] text-[15px] leading-relaxed text-ink-3">{body}</p>}
    </div>
  )
}

const IconBadge = ({ icon: Icon }: { icon: typeof Mail }) => (
  <span className="grid size-[64px] place-items-center rounded-full bg-accent-soft text-accent-strong">
    <Icon size={28} strokeWidth={1.75} />
  </span>
)

function useCooldown() {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (!left) return
    const t = setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  return [left, () => setLeft(60)] as const
}

/* ---------------------------------------------------------------- flow */

export function AuthFlow() {
  const { state } = useStore()
  const auth = useAuth()
  const preview = state.isStatic
  const start: AuthView = preview ? (state.authView ?? 'signin') : auth.recovery && auth.user ? 'reset' : auth.link?.kind === 'error' ? 'link-error' : 'signin'
  const [view, setView] = useState<AuthView>(start)
  const [email, setEmail] = useState(preview ? 'sam@example.com' : '')
  const [notice, setNotice] = useState<'exists' | null>(null)

  useEffect(() => {
    if (!preview && auth.recovery && auth.user) setView('reset')
  }, [auth.recovery, auth.user, preview])

  const go = (v: AuthView) => setView(v)

  return (
    <motion.div className="no-scrollbar absolute inset-0 overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.35, ease }}>
      <div className="mx-auto flex min-h-full max-w-[420px] flex-col px-6" style={{ paddingTop: 'calc(var(--inset-top) + 36px)', paddingBottom: 'calc(var(--inset-bottom) + 24px)' }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease }} className="flex flex-1 flex-col">
            {view === 'signin' && <SignIn email={email} setEmail={setEmail} go={go} preview={preview} />}
            {view === 'signup' && <SignUp email={email} setEmail={setEmail} go={go} preview={preview} setNotice={setNotice} />}
            {view === 'verify' && <Verify email={email} go={go} notice={notice} />}
            {view === 'forgot' && <Forgot email={email} setEmail={setEmail} go={go} preview={preview} />}
            {view === 'forgot-sent' && <ForgotSent email={email} go={go} />}
            {view === 'reset' && <Reset go={go} preview={preview} />}
            {view === 'reset-done' && <ResetDone />}
            {view === 'link-error' && <LinkError go={go} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

type ViewProps = { go: (v: AuthView) => void; preview?: boolean }

function SignIn({ email, setEmail, go, preview }: ViewProps & { email: string; setEmail: (v: string) => void }) {
  const [password, setPassword] = useState(preview ? 'password1' : '')
  const [remember, setRem] = useState(getRemember())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) return setError('Enter a valid email address.')
    if (!password) return setError('Enter your password.')
    setBusy(true)
    setError('')
    try {
      await signIn(email, password, remember)
    } catch (err) {
      const m = (err as Error).message ?? ''
      if (/email not confirmed/i.test(m)) {
        go('verify')
        return
      }
      setError(friendly(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col" noValidate>
      <Header title="Welcome back" body="Sign in to pick up right where you left off." />
      <div className="space-y-3">
        <Field icon={Mail} label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={setEmail} />
        <PasswordField label="Password" autoComplete="current-password" value={password} onChange={setPassword} />
      </div>
      <div className="mt-3.5 flex items-center justify-between gap-3 px-1">
        <label className="flex min-w-0 items-center gap-2.5 text-[14px] leading-tight text-ink-2">
          <Toggle on={remember} onChange={setRem} label="Stay signed in" />
          Stay signed in
        </label>
        <button type="button" onClick={() => go('forgot')} className="shrink-0 py-1 text-[14px] font-semibold whitespace-nowrap text-accent-ink">
          Forgot password?
        </button>
      </div>
      <div className="mt-5 space-y-3">
        <AnimatePresence>{error && <Alert>{error}</Alert>}</AnimatePresence>
        <Primary loading={busy}>Sign In</Primary>
        <Divider />
        <GoogleButton onError={setError} />
      </div>
      <p className="mt-auto pt-8 text-center text-[14.5px] text-ink-3">
        New to TODO?{' '}
        <button type="button" onClick={() => go('signup')} className="font-semibold text-accent-ink">
          Create an account
        </button>
      </p>
    </form>
  )
}

function SignUp({ email, setEmail, go, preview, setNotice }: ViewProps & { email: string; setEmail: (v: string) => void; setNotice: (n: 'exists' | null) => void }) {
  const [name, setName] = useState(preview ? 'Sam Taylor' : '')
  const [password, setPassword] = useState(preview ? 'sunrise2026' : '')
  const [confirm, setConfirm] = useState(preview ? 'sunrise2026' : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)
  const strength = passwordStrength(password)
  const errs = {
    name: !name.trim() ? 'Enter your full name.' : '',
    email: !isEmail(email) ? 'Enter a valid email address.' : '',
    password: !strength.ok ? 'Use at least 8 characters with letters and numbers.' : '',
    confirm: confirm !== password ? 'Passwords don’t match.' : '',
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (Object.values(errs).some(Boolean)) return
    setBusy(true)
    setError('')
    try {
      const r = await signUp(name, email, password)
      setNotice(r === 'exists' ? 'exists' : null)
      if (r !== 'signed-in') go('verify')
    } catch (err) {
      setError(friendly(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col" noValidate>
      <Header title="Create your account" body="Your tasks stay private to your account and sync across devices." />
      <div className="space-y-3">
        <Field icon={UserRound} label="Full name" autoComplete="name" value={name} onChange={setName} error={touched ? errs.name : ''} />
        <Field icon={Mail} label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={setEmail} error={touched ? errs.email : ''} />
        <PasswordField label="Create password" autoComplete="new-password" value={password} onChange={setPassword} error={touched ? errs.password : ''} />
        <Strength value={password} />
        <Field
          icon={Lock}
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          error={touched ? errs.confirm : ''}
          trailing={confirm && confirm === password ? <Check size={18} strokeWidth={2.4} className="text-accent-strong" aria-label="Passwords match" /> : null}
        />
      </div>
      <div className="mt-5 space-y-3">
        <AnimatePresence>{error && <Alert>{error}</Alert>}</AnimatePresence>
        <Primary loading={busy}>Create Account</Primary>
        <Divider />
        <GoogleButton onError={setError} label="Sign up with Google" />
      </div>
      <p className="mt-auto pt-8 text-center text-[14.5px] text-ink-3">
        Already have an account?{' '}
        <button type="button" onClick={() => go('signin')} className="font-semibold text-accent-ink">
          Sign in
        </button>
      </p>
    </form>
  )
}

function ResendRow({ onResend }: { onResend: () => Promise<void> }) {
  const [left, start] = useCooldown()
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | string>('idle')
  return (
    <div className="space-y-3">
      <AnimatePresence>
        {state === 'sent' && <Alert tone="info">Sent again. It can take a minute — check spam too.</Alert>}
        {state !== 'idle' && state !== 'busy' && state !== 'sent' && <Alert>{state}</Alert>}
      </AnimatePresence>
      <button
        type="button"
        disabled={left > 0 || state === 'busy'}
        onClick={async () => {
          setState('busy')
          try {
            await onResend()
            setState('sent')
            start()
          } catch (e) {
            setState(friendly(e))
          }
        }}
        className="h-[52px] w-full rounded-[16px] bg-surface text-[15.5px] font-semibold text-accent-ink shadow-[inset_0_1px_0_var(--glass-hi),0_0_0_1px_var(--hairline-2)] disabled:text-ink-3"
      >
        {state === 'busy' ? 'Sending…' : left > 0 ? `Resend in ${left}s` : 'Resend Email'}
      </button>
    </div>
  )
}

function BackLink({ onClick, children = 'Back to sign in' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="mx-auto mt-auto inline-flex items-center gap-1.5 pt-8 text-[14.5px] font-semibold text-ink-2">
      <ArrowLeft size={16} strokeWidth={2} /> {children}
    </button>
  )
}

function Verify({ email, go, notice }: ViewProps & { email: string; notice: 'exists' | null }) {
  return (
    <div className="flex flex-1 flex-col">
      <Header
        icon={<IconBadge icon={MailCheck} />}
        title="Check your inbox"
        body={
          <>
            We sent a verification link to <b className="font-semibold text-ink">{email || 'your email'}</b>. Open it to activate your account.
          </>
        }
      />
      {notice === 'exists' && (
        <div className="mb-3">
          <Alert tone="info">If this email already has an account, sign in instead — or reset your password.</Alert>
        </div>
      )}
      <ResendRow onResend={() => resendVerification(email)} />
      <button type="button" onClick={() => go('signup')} className="mt-3 h-11 text-[14.5px] font-medium text-ink-3">
        Use a different email
      </button>
      <BackLink onClick={() => go('signin')} />
    </div>
  )
}

function Forgot({ email, setEmail, go, preview }: ViewProps & { email: string; setEmail: (v: string) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) return setError('Enter the email you registered with.')
    setBusy(true)
    setError('')
    try {
      if (!preview) await sendReset(email)
      go('forgot-sent')
    } catch (err) {
      setError(friendly(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col" noValidate>
      <Header icon={<IconBadge icon={KeyRound} />} title="Reset your password" body="Enter the email you registered with and we’ll send you a secure reset link." />
      <Field icon={Mail} label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={setEmail} />
      <div className="mt-5 space-y-3">
        <AnimatePresence>{error && <Alert>{error}</Alert>}</AnimatePresence>
        <Primary loading={busy}>Send Reset Link</Primary>
      </div>
      <BackLink onClick={() => go('signin')} />
    </form>
  )
}

function ForgotSent({ email, go }: ViewProps & { email: string }) {
  return (
    <div className="flex flex-1 flex-col">
      <Header
        icon={<IconBadge icon={MailCheck} />}
        title="Check your email"
        body={
          <>
            If an account exists for <b className="font-semibold text-ink">{email}</b>, you’ll receive a link to create a new password.
          </>
        }
      />
      <ResendRow onResend={() => sendReset(email)} />
      <BackLink onClick={() => go('signin')} />
    </div>
  )
}

function Reset({ go, preview }: ViewProps) {
  const [password, setPassword] = useState(preview ? 'newsunrise2026' : '')
  const [confirm, setConfirm] = useState(preview ? 'newsunrise2026' : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const s = passwordStrength(password)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!s.ok) return setError('Use at least 8 characters with letters and numbers.')
    if (confirm !== password) return setError('Passwords don’t match.')
    setBusy(true)
    setError('')
    try {
      await updatePassword(password)
      go('reset-done')
    } catch (err) {
      setError(friendly(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-1 flex-col" noValidate>
      <Header icon={<IconBadge icon={Lock} />} title="Create a new password" body="Choose a strong password you haven’t used before." />
      <div className="space-y-3">
        <PasswordField label="New password" autoComplete="new-password" value={password} onChange={setPassword} autoFocus={!preview} />
        <Strength value={password} />
        <Field
          icon={Lock}
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          trailing={confirm && confirm === password ? <Check size={18} strokeWidth={2.4} className="text-accent-strong" aria-label="Passwords match" /> : null}
        />
      </div>
      <div className="mt-5 space-y-3">
        <AnimatePresence>{error && <Alert>{error}</Alert>}</AnimatePresence>
        <Primary loading={busy}>Update Password</Primary>
      </div>
    </form>
  )
}

function ResetDone() {
  const { endRecovery } = useAuth()
  const { dispatch } = useStore()
  return (
    <div className="flex flex-1 flex-col">
      <Header
        icon={
          <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} className="accent-fill grid size-[64px] place-items-center rounded-full">
            <Check size={30} strokeWidth={2.6} />
          </motion.span>
        }
        title="Password updated"
        body="Your new password is set. You’re signed in and ready to go."
      />
      <Primary
        onClick={() => {
          endRecovery()
          dispatch({ type: 'set', patch: { stage: 'app' } })
        }}
      >
        Continue to TODO
      </Primary>
    </div>
  )
}

function LinkError({ go }: ViewProps) {
  const { clearLink } = useAuth()
  // Supabase's error redirect doesn't say which kind of link it was, so offer both paths.
  return (
    <div className="flex flex-1 flex-col">
      <Header icon={<IconBadge icon={CircleAlert} />} title="This link has expired" body="Email links work once and expire after a while. Request a new password reset link, or sign in — we’ll help you resend a verification email if needed." />
      <div className="space-y-3">
        <Primary
          onClick={() => {
            clearLink()
            go('forgot')
          }}
        >
          Request a New Reset Link
        </Primary>
        <button
          type="button"
          onClick={() => {
            clearLink()
            go('signin')
          }}
          className="h-[52px] w-full rounded-[16px] bg-surface text-[15.5px] font-semibold text-ink shadow-[inset_0_1px_0_var(--glass-hi),0_0_0_1px_var(--hairline-2)]"
        >
          Go to Sign In
        </button>
      </div>
    </div>
  )
}

/** Called by Welcome: mark intro seen on this device */
export const markWelcomed = () => setDevice({ welcomed: true })
