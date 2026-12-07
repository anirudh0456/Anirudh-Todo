import fs from 'node:fs'
import path from 'node:path'

const root = process.argv[2] || '.'
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')
const write = (p, s) => fs.writeFileSync(path.join(root, p), s)

// Remove the first-run branded splash delay. Signed-out users go directly to
// sign-in; signed-in users continue to enter the app normally.
{
  const p = 'src/App.tsx'
  let s = read(p)
  s = s.replace("import { LogoMark } from './components/Logo'\n", '')
  s = s.replace(/if \(!ready\)\s*return \([\s\S]*?\n    \)\n  if \(user\)/, "if (!ready)\n    return <div className=\"h-dvh w-full bg-bg\" aria-label=\"Loading TODO\" />\n  if (user)")
  s = s.replace("stage: device.welcomed ? 'auth' : 'splash'", "stage: 'auth'")
  if (s.includes("stage: device.welcomed ? 'auth' : 'splash'")) throw new Error('Could not bypass first-launch splash')
  write(p, s)
}

// Handle Android system back and edge-swipe gestures consistently.
{
  const p = 'src/app/PhoneApp.tsx'
  let s = read(p)
  s = s.replace("import { useEffect, useId } from 'react'", "import { useEffect, useId, useRef } from 'react'\nimport { App as CapacitorApp } from '@capacitor/app'\nimport { Capacitor } from '@capacitor/core'")
  s = s.replace("import type { Route } from '../lib/types'", "import type { Route, Tab } from '../lib/types'")
  const anchor = "  const { state, dispatch } = useStore()\n  const scrollY = useMotionValue(0)\n  useReminderEngine()\n  const gid = useId()"
  const replacement = `  const { state, dispatch } = useStore()
  const scrollY = useMotionValue(0)
  useReminderEngine()
  const gid = useId()
  const latestState = useRef(state)
  latestState.current = state
  const tabHistory = useRef<Tab[]>([])
  const previousTab = useRef<Tab>(state.tab)

  useEffect(() => {
    if (previousTab.current !== state.tab) {
      tabHistory.current.push(previousTab.current)
      previousTab.current = state.tab
    }
  }, [state.tab])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let disposed = false
    let listener: { remove: () => Promise<void> } | undefined
    void CapacitorApp.addListener('backButton', () => {
      const current = latestState.current
      if (current.dialog) {
        dispatch({ type: 'set', patch: { dialog: null } })
        return
      }
      if (current.sheet) {
        dispatch({ type: 'set', patch: { sheet: null } })
        return
      }
      if (current.stack.length > 0) {
        dispatch({ type: 'pop' })
        return
      }
      if (current.stage === 'auth') {
        window.dispatchEvent(new Event('todo:native-back'))
        return
      }
      const previous = tabHistory.current.pop()
      if (previous) {
        previousTab.current = previous
        dispatch({ type: 'tab', tab: previous })
        return
      }
      void CapacitorApp.exitApp()
    }).then((handle) => {
      if (disposed) void handle.remove()
      else listener = handle
    })
    return () => {
      disposed = true
      void listener?.remove()
    }
  }, [dispatch])`
  if (!s.includes(anchor)) throw new Error('PhoneApp insertion point not found')
  s = s.replace(anchor, replacement)
  write(p, s)
}

// Back from secondary authentication screens returns to the sign-in screen.
{
  const p = 'src/screens/Auth.tsx'
  let s = read(p)
  const anchor = "  const [view, setView] = useState<AuthView>(start)"
  const replacement = `${anchor}
  useEffect(() => {
    const onNativeBack = () => setView((current) => current === 'signin' ? current : 'signin')
    window.addEventListener('todo:native-back', onNativeBack)
    return () => window.removeEventListener('todo:native-back', onNativeBack)
  }, [])`
  if (!s.includes(anchor)) throw new Error('AuthFlow insertion point not found')
  s = s.replace(anchor, replacement)
  write(p, s)
}

// Keep successful sign-ins across app launches so the user returns directly
// to Home. Explicit sign-out remains the way to return to the sign-in screen.
{
  const p = 'src/lib/supabase.ts'
  let s = read(p)
  s = s.replace("const pick = () => (localStorage.getItem(REMEMBER) === '0' ? sessionStorage : localStorage)", "const pick = () => localStorage")
  s = s.replace("export const setRemember = (on: boolean) => localStorage.setItem(REMEMBER, on ? '1' : '0')", "export const setRemember = (_on: boolean) => localStorage.setItem(REMEMBER, '1')")
  if (!s.includes('const pick = () => localStorage')) throw new Error('Could not enforce persistent local auth storage')
  write(p, s)
}
{
  const p = 'src/lib/auth.tsx'
  let s = read(p)
  s = s.replace('  setRemember(remember)\n  const { error } = await supabase.auth.signInWithPassword', "  setRemember(true)\n  const { error } = await supabase.auth.signInWithPassword")
  if (!s.includes('setRemember(true)\n  const { error } = await supabase.auth.signInWithPassword')) throw new Error('Could not enforce persistent sign-in')
  write(p, s)
}

console.log('Applied startup, persistent sign-in, and Android back-navigation fixes.')
