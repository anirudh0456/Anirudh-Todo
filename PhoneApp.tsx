import { useEffect, useId } from 'react'
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useMotionValue, type Variants } from 'motion/react'
import { useStore } from '../lib/store'
import { ease } from '../lib/motion'
import type { Route } from '../lib/types'
import { Ambient, GestureBar, ScrollCtx, StatusBar, Toast } from '../components/chrome'
import { NavBar } from '../components/NavBar'
import { Dialogs, Sheets } from '../components/overlays'
import { Splash, Welcome } from '../screens/Intro'
import { AuthFlow } from '../screens/Auth'
import { useAuth } from '../lib/auth'
import { TodayScreen } from '../screens/Today'
import { CalendarScreen, UpcomingScreen } from '../screens/Planner'
import { ListDetailScreen, ListsScreen, SearchScreen, TasksScreen } from '../screens/Tasks'
import { TaskDetailScreen } from '../screens/Detail'
import { FocusScreen } from '../screens/Focus'
import { AnalyticsScreen, SettingsScreen, StatesScreen } from '../screens/More'
import { BirthdaysScreen, ProfileScreen } from '../screens/Profile'
import { NotificationBanner } from '../components/Banner'
import { useReminderEngine } from '../lib/notify'

const routeKey = (r: Route) => ('id' in r ? `${r.name}-${r.id}` : r.name)

function RouteView({ route }: { route: Route }) {
  switch (route.name) {
    case 'task':
      return <TaskDetailScreen id={route.id} />
    case 'calendar':
      return <CalendarScreen />
    case 'lists':
      return <ListsScreen />
    case 'list':
      return <ListDetailScreen id={route.id} />
    case 'analytics':
      return <AnalyticsScreen />
    case 'search':
      return <SearchScreen />
    case 'states':
      return <StatesScreen />
    case 'profile':
      return <ProfileScreen />
    case 'birthdays':
      return <BirthdaysScreen />
  }
}

const TAB_VIEWS = { today: TodayScreen, upcoming: UpcomingScreen, tasks: TasksScreen, focus: FocusScreen, settings: SettingsScreen }

/* Screen transitions — short and calm.
   Tabs: quick cross-fade (the tab bar itself never moves).
   Push/pop: fade + 20dp slide in the travel direction, outgoing screen
   leaves faster so the two never visibly overlap.
   Compose: AnimatedContent(fadeIn(220) + slideInHorizontally { 20.dp }). */
const variants: Variants = {
  initial: (dir: number) => (dir === 0 ? { opacity: 0 } : { opacity: 0, x: dir > 0 ? 20 : -20 }),
  animate: (dir: number) => ({ opacity: 1, x: 0, transition: dir === 0 ? { duration: 0.2, ease: 'easeOut' as const } : { duration: 0.3, ease } }),
  exit: (dir: number) => (dir === 0 ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, x: dir > 0 ? -12 : 12, transition: { duration: 0.14, ease: 'easeIn' as const } }),
}

export function PhoneApp({ framed = true }: { framed?: boolean }) {
  const { state, dispatch } = useStore()
  const scrollY = useMotionValue(0)
  useReminderEngine()
  const gid = useId()
  const top = state.stack[state.stack.length - 1]
  const key = top ? routeKey(top) : `tab-${state.tab}`

  useEffect(() => {
    if (state.isStatic) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (state.dialog) dispatch({ type: 'set', patch: { dialog: null } })
      else if (state.sheet) dispatch({ type: 'set', patch: { sheet: null } })
      else if (state.stack.length) dispatch({ type: 'pop' })
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [state.isStatic, state.dialog, state.sheet, state.stack.length, dispatch])

  const auth = useAuth()
  // Auth screens: after the intro when signed out, for password-reset links, and for expired links.
  const showAuth = state.isStatic ? state.stage === 'auth' : state.stage === 'auth' || (auth.recovery && !!auth.user) || (!auth.user && auth.link?.kind === 'error')
  const Tab = TAB_VIEWS[state.tab]
  const navVisible = state.stage === 'app' && !showAuth && state.stack.length === 0

  return (
    <MotionConfig reducedMotion={state.settings.reduceMotion ? 'always' : 'user'}>
      <LayoutGroup id={gid}>
        <ScrollCtx.Provider value={scrollY}>
          <div
            data-theme={state.theme}
            data-static={state.isStatic}
            style={
              (framed
                ? { '--inset-top': '36px', '--inset-bottom': '14px' }
                : { '--inset-top': 'max(env(safe-area-inset-top), 12px)', '--inset-bottom': 'max(env(safe-area-inset-bottom), 10px)' }) as React.CSSProperties
            }
            className="@container relative h-full w-full select-none overflow-hidden bg-bg font-sans text-ink [&_input]:select-text [&_textarea]:select-text">
            <Ambient glow={state.tab === 'focus' && state.focus.running ? 1.4 : 1} />
            <AnimatePresence mode="wait">
              {state.stage === 'splash' && <Splash key="splash" />}
              {state.stage === 'welcome' && !showAuth && <Welcome key="welcome" />}
              {showAuth && <AuthFlow key="auth" />}
              {state.stage === 'app' && !showAuth && (
                <motion.div key="app" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease }}>
                  <AnimatePresence custom={state.navDir} initial={false}>
                    <motion.div key={key} custom={state.navDir} variants={variants} initial="initial" animate="animate" exit="exit" className="absolute inset-0">
                      {top ? <RouteView route={top} /> : <Tab />}
                    </motion.div>
                  </AnimatePresence>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-bg to-transparent" style={{ opacity: navVisible ? 0.9 : 0, transition: 'opacity .25s' }} />
                  <NavBar visible={navVisible} />
                  <Toast lifted={navVisible} />
                  <Sheets />
                  <Dialogs />
                  <NotificationBanner />
                </motion.div>
              )}
            </AnimatePresence>
            {framed && <StatusBar />}
            {framed && <GestureBar />}
          </div>
        </ScrollCtx.Provider>
      </LayoutGroup>
    </MotionConfig>
  )
}
