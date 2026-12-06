import type { ThemeMode } from './types'

/** Device-level preferences (not tied to an account) */
interface Device {
  welcomed: boolean
  themeMode: ThemeMode
}
const KEY = 'todo:device'

export function getDevice(): Device {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    // Anyone who used TODO before accounts existed has already seen the intro.
    const legacy = !!localStorage.getItem('todo:v2')
    return { welcomed: d.welcomed ?? legacy, themeMode: d.themeMode ?? 'system' }
  } catch {
    return { welcomed: false, themeMode: 'system' }
  }
}

export function setDevice(patch: Partial<Device>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...getDevice(), ...patch }))
  } catch {
    /* ignore */
  }
}
