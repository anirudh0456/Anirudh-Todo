import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { API, supabase } from './supabase'
import { LEGACY_KEY, hasContent, readPersisted, serialize, useStore, type Persisted } from './store'

export type SyncStatus = 'connecting' | 'synced' | 'saving' | 'offline' | 'unavailable' | 'error'

interface Cloud {
  status: SyncStatus
  lastSynced: number | null
  /** push pending changes now; resolves true when the server has everything */
  flush: () => Promise<boolean>
  /** delete this account's cloud copy (Reset App Data) */
  wipe: () => Promise<boolean>
  /** move pre-account device data into this account (with consent) */
  importLegacy: () => void
}

const CloudCtx = createContext<Cloud | null>(null)
export const useCloud = () => useContext(CloudCtx)

type Remote = { data: Persisted | null; updatedAt: number }

// The synced parts of state; compared by reference to tell real edits from re-renders.
const synced = (s: ReturnType<typeof useStore>['state']) => [s.tasks, s.lists, s.settings, s.profile, s.birthdays, s.history, s.favQuotes, s.samplesChecked]

async function call(method: 'GET' | 'PUT' | 'DELETE', body?: unknown): Promise<{ status: number; json: any }> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { status: 401, json: { error: 'Not signed in' } }
  const res = await fetch(`${API}/me/data`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  let json: any = null
  try {
    json = await res.json()
  } catch {
    /* empty body */
  }
  return { status: res.status, json }
}

/**
 * Local-first sync for one signed-in account. The device cache is the working
 * copy (instant, offline-capable); the server copy is the account's source of
 * truth across devices. Newer copy wins; the server refuses stale writes.
 */
export function CloudSync({ user, storageKey, children }: { user: User; storageKey: string; children: ReactNode }) {
  const { state, dispatch } = useStore()
  const metaKey = `${storageKey}:meta`
  const meta = useRef<{ updatedAt: number }>(JSON.parse(localStorage.getItem(metaKey) ?? '{"updatedAt":0}'))
  const stateRef = useRef(state)
  stateRef.current = state
  const [status, setStatus] = useState<SyncStatus>('connecting')
  const [lastSynced, setLastSynced] = useState<number | null>(null)
  const dirty = useRef(false)
  // Last state known to match the server (or the device cache at mount). Only a
  // difference from it counts as an edit — robust to StrictMode double effects.
  const baseline = useRef(synced(state))
  const adoptNext = useRef(false) // the next state change is a hydration, not an edit
  const nameFilled = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const ready = useRef(false)

  const saveMeta = () => localStorage.setItem(metaKey, JSON.stringify(meta.current))
  const fail = (e: unknown, s: number) => setStatus(s === 404 ? 'unavailable' : e instanceof TypeError || !navigator.onLine ? 'offline' : 'error')

  const hydrate = useCallback(
    (r: Remote) => {
      if (!r.data) return
      adoptNext.current = true
      dispatch({ type: 'hydrate', p: r.data })
      meta.current.updatedAt = r.updatedAt
      saveMeta()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dispatch],
  )

  const pullRef = useRef<() => Promise<void>>(async () => {})
  const push = useCallback(async (): Promise<boolean> => {
    // Never reached the server yet (e.g. started offline): reconcile first; pull pushes if needed.
    if (!ready.current) {
      await pullRef.current()
      return ready.current && !dirty.current
    }
    setStatus('saving')
    try {
      const { status: s, json } = await call('PUT', { data: serialize(stateRef.current), updatedAt: meta.current.updatedAt })
      if (s === 409 && json?.data) {
        hydrate(json as Remote) // another device saved something newer
        setStatus('synced')
        setLastSynced(Date.now())
        dirty.current = false
        return true
      }
      if (s >= 400) {
        fail(null, s)
        return false
      }
      dirty.current = false
      setStatus('synced')
      setLastSynced(Date.now())
      return true
    } catch (e) {
      fail(e, 0)
      return false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrate])

  const pull = useCallback(async (): Promise<void> => {
    try {
      const { status: s, json } = await call('GET')
      if (s >= 400) return fail(null, s)
      const r = json as Remote
      ready.current = true
      if (r.data && r.updatedAt > meta.current.updatedAt) hydrate(r)
      else if (meta.current.updatedAt > (r.updatedAt ?? 0) || dirty.current || (!r.data && hasContent(serialize(stateRef.current)))) await push()
      else if (!r.data) {
        // New account. Offer device data from before sign-in existed — never silently.
        const legacy = readPersisted(LEGACY_KEY)
        if (hasContent(legacy) && !hasContent(serialize(stateRef.current))) dispatch({ type: 'set', patch: { dialog: { type: 'import-local', tasks: legacy!.tasks.length } } })
      }
      setStatus('synced')
      setLastSynced(Date.now())
    } catch (e) {
      fail(e, 0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrate, push])
  pullRef.current = pull

  // initial pull
  useEffect(() => {
    pull()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id])

  // After the first successful sync has rendered, take the name from the account if the profile has none.
  useEffect(() => {
    if (status === 'connecting' || nameFilled.current) return
    nameFilled.current = true
    const m = user.user_metadata as { full_name?: string; name?: string }
    const name = m?.full_name || m?.name
    if (!state.profile.name && name) dispatch({ type: 'profile', patch: { name: name.slice(0, 32) } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  // user edits → debounced push
  useEffect(() => {
    const cur = synced(state)
    if (cur.every((v, i) => v === baseline.current[i])) return
    baseline.current = cur
    if (adoptNext.current) {
      adoptNext.current = false
      return
    }
    dirty.current = true
    // A device that has never synced can't claim to be newer than the server.
    if (ready.current || meta.current.updatedAt > 0) {
      meta.current.updatedAt = Date.now()
      saveMeta()
    }
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(push, 1500)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.tasks, state.lists, state.settings, state.profile, state.birthdays, state.history, state.favQuotes, state.samplesChecked])

  // come back online / to the foreground → reconcile
  useEffect(() => {
    const onVis = () => document.visibilityState === 'visible' && (dirty.current ? push() : pull())
    const onHide = () => document.visibilityState === 'hidden' && dirty.current && push()
    const onOnline = () => (dirty.current ? push() : pull())
    document.addEventListener('visibilitychange', onVis)
    document.addEventListener('visibilitychange', onHide)
    addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      document.removeEventListener('visibilitychange', onHide)
      removeEventListener('online', onOnline)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [push, pull])

  const value = useMemo<Cloud>(
    () => ({
      status,
      lastSynced,
      flush: async () => (dirty.current ? push() : status === 'synced'),
      wipe: async () => {
        try {
          const { status: s } = await call('DELETE')
          meta.current.updatedAt = 0
          saveMeta()
          return s < 400
        } catch {
          return false
        }
      },
      importLegacy: () => {
        const legacy = readPersisted(LEGACY_KEY)
        if (!legacy) return
        dispatch({ type: 'hydrate', p: legacy })
        localStorage.removeItem(LEGACY_KEY) // moved into this account
        dispatch({ type: 'set', patch: { dialog: null, toast: { id: String(Date.now()), message: 'Device tasks added to your account', icon: 'check' } } })
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [status, lastSynced, push],
  )
  return <CloudCtx.Provider value={value}>{children}</CloudCtx.Provider>
}
