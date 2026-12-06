import { AuthProvider, useAuth } from './lib/auth'
import { StoreProvider, initialState, resolveTheme, userKey } from './lib/store'
import { CloudSync } from './lib/cloud'
import { getDevice } from './lib/device'
import { Shell } from './app/Shell'
import { LogoMark } from './components/Logo'

/**
 * One store per account. Signed out → an in-memory store showing the intro or
 * sign-in. Signed in → that account's private local cache + cloud sync.
 * Keyed by user id so switching accounts can never leak data between them.
 */
function Root() {
  const { ready, user } = useAuth()
  const device = getDevice()
  if (!ready)
    return (
      <div data-theme={resolveTheme(device.themeMode)} className="grid h-dvh place-items-center bg-bg">
        <LogoMark size={72} />
      </div>
    )
  if (user) {
    const key = userKey(user.id)
    return (
      <StoreProvider key={user.id} storageKey={key}>
        <CloudSync user={user} storageKey={key}>
          <Shell />
        </CloudSync>
      </StoreProvider>
    )
  }
  return (
    <StoreProvider
      key="signed-out"
      initial={{ stage: device.welcomed ? 'auth' : 'splash', theme: resolveTheme(device.themeMode), settings: { ...initialState.settings, themeMode: device.themeMode } }}
    >
      <Shell />
    </StoreProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  )
}
