import { useEffect } from 'react'
import { motion } from 'motion/react'
import { CircleCheck, Timer, ChartNoAxesColumn, ShieldCheck } from 'lucide-react'
import { useStore } from '../lib/store'
import { setDevice } from '../lib/device'
import { useAuth } from '../lib/auth'
import { spring, ease } from '../lib/motion'
import { LogoMark, Wordmark } from '../components/Logo'
import { Button } from '../components/ui'

/** First launch only: brief branded splash (tap to skip) */
export function Splash() {
  const { state, dispatch } = useStore()
  const next = () => dispatch({ type: 'set', patch: { stage: 'welcome' } })
  useEffect(() => {
    if (state.isStatic) return
    const t = setTimeout(next, 1700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.isStatic])

  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center" onClick={next} exit={{ opacity: 0, transition: { duration: 0.3, ease } }}>
      <motion.div initial={{ scale: 0.86, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease }}>
        <LogoMark size={104} className="drop-shadow-[0_16px_32px_rgba(52,120,229,0.28)]" />
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5, ease }} className="mt-7 text-center">
        <Wordmark className="text-[38px] leading-none text-ink" />
        <p className="mt-2.5 text-[15px] font-medium text-ink-3">Make Every Day Count.</p>
      </motion.div>
    </motion.div>
  )
}

const BENEFITS = [
  { icon: CircleCheck, title: 'Plan with clarity', body: 'Capture tasks in seconds and see what matters today.' },
  { icon: Timer, title: 'Focus deeply', body: 'A built-in focus timer keeps distractions out.' },
  { icon: ChartNoAxesColumn, title: 'See your progress', body: 'Gentle insights help you build habits that last.' },
  { icon: ShieldCheck, title: 'Free and private', body: 'Your tasks belong to your account alone and sync securely across devices.' },
]

const list = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease } } }

/** Single welcome screen — what TODO does, its benefits, Get Started. */
export function Welcome() {
  const { dispatch } = useStore()
  const { user } = useAuth()
  return (
    <motion.div className="absolute inset-0 flex flex-col px-7" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }} transition={{ duration: 0.35 }}>
      <motion.div variants={list} initial="hidden" animate="show" className="flex flex-1 flex-col justify-center">
        <motion.div variants={item}>
          <LogoMark size={64} />
        </motion.div>
        <motion.h1 variants={item} className="mt-7 text-[34px] font-bold leading-[1.1] tracking-[-0.035em] text-ink">
          Welcome to TODO
        </motion.h1>
        <motion.p variants={item} className="mt-3 max-w-[320px] text-[16px] leading-relaxed text-ink-2">
          A calm, simple place for everything you need to do — so every day counts.
        </motion.p>
        <div className="mt-10 space-y-6">
          {BENEFITS.map((b) => (
            <motion.div key={b.title} variants={item} className="flex gap-4">
              <b.icon size={26} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent-strong" />
              <div>
                <div className="text-[15.5px] font-semibold text-ink">{b.title}</div>
                <div className="mt-0.5 text-[14px] leading-snug text-ink-3">{b.body}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring.smooth, delay: 0.35 }} style={{ paddingBottom: 'calc(var(--inset-bottom) + 28px)' }}>
        <Button size="lg" className="w-full" onClick={() => {
            setDevice({ welcomed: true })
            dispatch(user ? { type: 'completeOnboarding' } : { type: 'set', patch: { stage: 'auth' } })
          }}>
          Get Started
        </Button>
      </motion.div>
    </motion.div>
  )
}
