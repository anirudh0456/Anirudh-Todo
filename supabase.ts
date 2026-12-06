import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../../utils/supabase/info'

/**
 * Browser client — uses only the public anon key. Service-role access lives
 * exclusively in the server function.
 *
 * "Keep me signed in": sessions go to localStorage (survive restarts) or
 * sessionStorage (cleared when the browser/app is closed).
 */
const REMEMBER = 'todo:remember'
const pick = () => (localStorage.getItem(REMEMBER) === '0' ? sessionStorage : localStorage)
export const setRemember = (on: boolean) => localStorage.setItem(REMEMBER, on ? '1' : '0')
export const getRemember = () => localStorage.getItem(REMEMBER) !== '0'

const authStorage = {
  getItem: (k: string) => pick().getItem(k),
  setItem: (k: string, v: string) => pick().setItem(k, v),
  removeItem: (k: string) => {
    localStorage.removeItem(k)
    sessionStorage.removeItem(k)
  },
}

export const SUPABASE_URL = `https://${projectId}.supabase.co`
export const API = `${SUPABASE_URL}/functions/v1/make-server-50d2b6de`

export const supabase = createClient(SUPABASE_URL, publicAnonKey, {
  auth: { storage: authStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})
