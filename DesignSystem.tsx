import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Bell, Check, Plus, RotateCcw, Search, Sun, Moon, Trash2, ArrowRight, CalendarDays, Sparkles } from 'lucide-react'
import { StoreProvider, previewState, useStore } from '../lib/store'
import { SEED_TASKS } from '../lib/data'
import { spring } from '../lib/motion'
import type { Task } from '../lib/types'
import { LogoMark, Wordmark } from '../components/Logo'
import { Button, Checkbox, Chip, IconButton, ListBadge, PriorityFlag, ProgressBar, ProgressRing, Segmented, Toggle, cx } from '../components/ui'
import { TaskCard, TaskSkeleton } from '../components/TaskCard'
import { NavBar } from '../components/NavBar'
import { Dialogs, Sheets } from '../components/overlays'
import { Ambient } from '../components/chrome'

function Section({ id, n, title, intro, children }: { id: string; n: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 border-t border-hairline-2 py-14">
      <div className="mb-8 grid gap-2 md:grid-cols-[180px_1fr]">
        <span className="tnum text-[13px] font-bold uppercase tracking-[0.12em] text-accent-strong">{n}</span>
        <div>
          <h2 className="text-[30px] font-extrabold tracking-[-0.035em] text-ink">{title}</h2>
          {intro && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-2">{intro}</p>}
        </div>
      </div>
      <div className="md:pl-[180px]">{children}</div>
    </section>
  )
}

function Spec({ children }: { children: ReactNode }) {
  return <code className="rounded-md bg-hairline px-1.5 py-0.5 font-mono text-[11.5px] text-ink-2">{children}</code>
}

function Tile({ label, spec, children, className }: { label: string; spec?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx('surface flex flex-col rounded-[22px] p-5', className)}>
      <div className="flex flex-1 flex-wrap items-center gap-3">{children}</div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-hairline pt-3">
        <span className="text-[13px] font-bold text-ink">{label}</span>
        {spec && <span className="text-right font-mono text-[11px] text-ink-3">{spec}</span>}
      </div>
    </div>
  )
}

const COLORS: [string, string, string, string][] = [
  ['Background', 'bg', '#FAF8F4', '#0B0D12'],
  ['Surface', 'surface', '#FFFFFF', '#15181E'],
  ['Ink', 'ink', '#1C1F24', '#F2F4F7'],
  ['Ink secondary', 'ink-2', '#4D5460', '#B3B9C3'],
  ['Ink tertiary', 'ink-3', '#868D98', '#7B828E'],
  ['Primary blue', 'accent', '#5B9BFF', '#7AB0FF'],
  ['Deep blue', 'accent-strong', '#3478E5', '#8DBBFF'],
  ['Text blue', 'accent-ink', '#2463CC', '#A8CCFF'],
  ['Pale blue', 'accent-soft', '#EAF3FF', '#7AB0FF · 14%'],
  ['Priority high', 'p-high', '#E0524A', '#FF7A70'],
  ['Priority medium', 'p-med', '#DC9330', '#F2B35A'],
  ['Priority low', 'p-low', '#8A94A6', '#8F9AAD'],
  ['Danger', 'danger', '#D9443C', '#FF6B63'],
  ['Glass · bars', 'glass-2', '#FFFFFF · 74%', '#1C2028 · 70%'],
  ['Glass · dialogs', 'glass-3', '#FFFFFF · 90%', '#22262F · 92%'],
]

const TYPE: { name: string; size: number; lh: number; w: number; ls: number; upper?: boolean; sample: string; use: string }[] = [
  { name: 'Display', size: 34, lh: 1.08, w: 800, ls: -0.04, sample: 'Good morning, Alex.', use: 'Today greeting' },
  { name: 'Title Large', size: 32, lh: 1.1, w: 800, ls: -0.035, sample: 'Upcoming', use: 'Screen titles' },
  { name: 'Timer', size: 64, lh: 1, w: 800, ls: -0.05, sample: '24:59', use: 'Focus countdown · tabular' },
  { name: 'Title Medium', size: 24, lh: 1.2, w: 700, ls: -0.03, sample: 'Finalize Q3 roadmap', use: 'Task detail, sheets' },
  { name: 'Title Small', size: 19, lh: 1.25, w: 700, ls: -0.025, sample: 'Tomorrow', use: 'Group headers, dialogs' },
  { name: 'Headline', size: 17, lh: 1.3, w: 700, ls: -0.02, sample: 'Priorities', use: 'Section headers' },
  { name: 'Body Strong', size: 15.5, lh: 1.35, w: 600, ls: -0.01, sample: 'Design review with Maya', use: 'Task titles' },
  { name: 'Body', size: 15, lh: 1.55, w: 400, ls: 0, sample: 'Capture anything in seconds.', use: 'Paragraphs, notes' },
  { name: 'Label', size: 13, lh: 1.3, w: 600, ls: 0, sample: 'Tomorrow · 9:00 AM', use: 'Chips, buttons, meta' },
  { name: 'Overline', size: 12, lh: 1.3, w: 700, ls: 0.08, upper: true, sample: 'Daily progress', use: 'Eyebrows, group labels' },
  { name: 'Micro', size: 10.5, lh: 1.2, w: 600, ls: 0, sample: 'Upcoming', use: 'Navigation labels' },
]

const MOTION: [string, string, string, string][] = [
  ['snappy', 'stiffness 700 · damping 52', 'spring(1.0f, 1400f)', 'Press, toggles, checkmarks'],
  ['tab', 'stiffness 520 · damping 46', 'spring(1.0f, 900f)', 'Tab pill, segmented control'],
  ['smooth', 'stiffness 420 · damping 41', 'spring(1.0f, 700f)', 'Selections, toasts'],
  ['gentle', 'stiffness 140 · damping 26', 'spring(1.0f, 200f)', 'Progress rings, charts'],
  ['sheet', 'stiffness 460 · damping 44', 'spring(1.0f, 750f)', 'Bottom sheets, dialogs'],
  ['screen', 'tab 200ms fade · push 300ms', 'fadeIn + slideIn(20.dp)', 'Screen transitions'],
  ['reveal', '560ms · circle clip', 'CircleRevealShape', 'Theme switch'],
]

const HANDOFF: [string, string, string][] = [
  ['GlassSurface(level)', 'controls 20 · bars 28 · dialogs 32', 'Haze (API 31+ RenderEffect) · solid 92% fill fallback'],
  ['TodoCard', 'solid surface · 1dp hairline', 'Surface(color = colors.surface, border = hairline)'],
  ['FloatingTabBar', '62dp · 16dp inset · capsule', 'Row(5 × weight 1f) · offset { index × cellWidth } spring'],
  ['QuickAddButton', '56dp · blue gradient', 'FloatingActionButton(shape = CircleShape)'],
  ['TaskCard', 'radius 18dp · padding 16 × 14dp', 'Card + stable keys in LazyColumn (no reorder on complete)'],
  ['CompletionCheckbox', '24dp · 1.6dp stroke · 48dp target', 'Canvas + animateFloatAsState(pathLength)'],
  ['ProgressRing', '92dp · 9dp stroke · blue gradient', 'Canvas drawArc(Brush.sweepGradient)'],
  ['GlassBottomSheet', 'radius 30dp · 8dp inset', 'ModalBottomSheet(containerColor = Transparent)'],
  ['ConfirmDialog', 'radius 26dp · 32dp margin', 'BasicAlertDialog + GlassSurface(dialog)'],
  ['Touch targets', '≥ 48dp', 'Modifier.minimumInteractiveComponentSize()'],
]

const SAMPLE: Task[] = [
  { ...SEED_TASKS[0], id: 'ds1' },
  { ...SEED_TASKS[4], id: 'ds2' },
  { ...SEED_TASKS[2], id: 'ds3' },
]

function DialogDemo() {
  const { state, dispatch } = useStore()
  return (
    <>
      <Ambient />
      {!state.dialog && (
        <div className="absolute inset-0 grid place-items-center">
          <Button variant="secondary" icon={RotateCcw} onClick={() => dispatch({ type: 'set', patch: { dialog: { type: 'clear-completed' } } })}>
            Show dialog
          </Button>
        </div>
      )}
      <Dialogs />
    </>
  )
}
function SheetDemo() {
  const { state, dispatch } = useStore()
  return (
    <>
      <Ambient />
      {!state.sheet && (
        <div className="absolute inset-0 grid place-items-center">
          <Button variant="secondary" icon={RotateCcw} onClick={() => dispatch({ type: 'set', patch: { sheet: { type: 'filter' } } })}>
            Show sheet
          </Button>
        </div>
      )}
      <Sheets />
    </>
  )
}

function MotionDemos() {
  const [k, setK] = useState(0)
  const [ring, setRing] = useState(0.62)
  const [chk, setChk] = useState(false)
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a')
  const [tg, setTg] = useState(true)
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Tile label="Spring card entry" spec="smooth">
        <div className="flex w-full flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <motion.div key={`${k}-${i}`} initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...spring.smooth, delay: i * 0.06 }} className="surface h-11 rounded-2xl" />
          ))}
        </div>
        <Button size="sm" variant="soft" icon={RotateCcw} onClick={() => setK((x) => x + 1)}>
          Replay
        </Button>
      </Tile>
      <Tile label="Animated checkmark" spec="snappy + 320ms path">
        <div className="flex w-full items-center justify-center gap-6 py-6">
          <Checkbox size={44} checked={chk} onChange={() => setChk((c) => !c)} />
          <span className="text-[13px] text-ink-3">Tap to toggle</span>
        </div>
      </Tile>
      <Tile label="Progress ring" spec="gentle">
        <div className="flex w-full items-center justify-center gap-6">
          <ProgressRing value={ring} size={110} stroke={11} delay={0}>
            <span className="tnum text-[22px] font-extrabold text-ink">{Math.round(ring * 100)}%</span>
          </ProgressRing>
          <Button size="sm" variant="soft" onClick={() => setRing(Math.round(Math.random() * 100) / 100)}>
            Randomize
          </Button>
        </div>
      </Tile>
      <Tile label="Sliding selection" spec="smooth · shared bounds">
        <Segmented
          className="w-full"
          value={seg}
          onChange={(v) => setSeg(v)}
          options={[
            { value: 'a', label: 'Day' },
            { value: 'b', label: 'Week' },
            { value: 'c', label: 'Month' },
          ]}
        />
      </Tile>
      <Tile label="Glass toggle" spec="snappy · squash on press">
        <div className="flex w-full items-center justify-center gap-4 py-4">
          <Toggle on={tg} onChange={setTg} label="Demo" />
          <Toggle on={!tg} onChange={(v) => setTg(!v)} label="Demo 2" />
        </div>
      </Tile>
      <Tile label="FAB press" spec="snappy · scale 0.9 · sweep">
        <div className="flex w-full justify-center py-2">
          <motion.button whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.04 }} transition={spring.snappy} className="accent-fill relative grid size-16 place-items-center rounded-full" aria-label="Demo FAB">
            <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
              <span className="absolute inset-y-0 left-0 w-1/3 bg-white/30 blur-md" style={{ animation: 'sweep 4.5s ease-in-out infinite' }} />
            </span>
            <Plus size={28} strokeWidth={2.4} />
          </motion.button>
        </div>
      </Tile>
    </div>
  )
}

export function DesignSystem() {
  const NAV = [
    ['brand', 'Brand'],
    ['color', 'Colour'],
    ['type', 'Typography'],
    ['space', 'Spacing & radius'],
    ['glass', 'Glass & elevation'],
    ['components', 'Components'],
    ['motion', 'Motion'],
    ['handoff', 'Compose handoff'],
  ]
  return (
    <div className="mx-auto max-w-[1280px] px-6 pb-24 md:px-10">
      <div className="flex flex-col gap-6 pb-10 pt-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-[13px] font-bold uppercase tracking-[0.12em] text-accent-strong">TODO Design System · v1.1</div>
          <h1 className="mt-2 max-w-3xl text-[48px] font-extrabold leading-[1.02] tracking-[-0.045em] text-ink">Liquid glass, made for every day.</h1>
          <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-2">Tokens, components and motion for the TODO Android app — mirrored 1:1 in Jetpack Compose. Toggle the theme in the top bar to inspect every specimen in light and dark.</p>
        </div>
        <nav className="flex flex-wrap gap-2 lg:max-w-[420px] lg:justify-end">
          {NAV.map(([id, l]) => (
            <a key={id} href={`#${id}`} className="surface rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-ink-2 hover:text-ink">
              <span>{l}</span>
            </a>
          ))}
        </nav>
      </div>

      <Section id="brand" n="01" title="Brand" intro="A frosted glass tile — white-blue on top, flowing light-blue and cyan below — with a bold white check, floating on deep navy. One vector source (src/brand/icon.ts) generates the in-app mark and every Android launcher asset.">
        <div className="grid gap-4 md:grid-cols-[1.3fr_1fr_1fr]">
          <div className="relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-[28px]" data-theme="light" style={{ background: 'var(--bg)' }}>
            <div className="absolute -top-20 size-80 rounded-full blur-3xl" style={{ background: 'radial-gradient(closest-side, var(--ambient-1), transparent)' }} />
            <LogoMark size={96} className="relative drop-shadow-[0_18px_30px_rgba(52,120,229,0.28)]" />
            <Wordmark className="relative mt-5 text-[34px] text-ink" />
            <span className="relative mt-1 text-[13px] font-medium text-ink-2">Make Every Day Count.</span>
          </div>
          <div className="relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-[28px]" data-theme="dark" style={{ background: 'var(--bg)' }}>
            <div className="absolute -top-20 size-80 rounded-full blur-3xl" style={{ background: 'radial-gradient(closest-side, var(--ambient-1), transparent)' }} />
            <LogoMark size={80} className="relative drop-shadow-[0_18px_30px_rgba(122,176,255,0.25)]" />
            <Wordmark className="relative mt-4 text-[28px] text-ink" />
          </div>
          <div className="surface flex flex-col justify-between rounded-[28px] p-5">
            <div className="flex items-end gap-4">
              {[72, 48, 36, 24].map((s) => (
                <div key={s} className="flex flex-col items-center gap-2">
                  <LogoMark size={s} />
                  <span className="font-mono text-[10.5px] text-ink-3">{s}dp</span>
                </div>
              ))}
            </div>
            <div className="mt-6 space-y-1.5 text-[13px] text-ink-2">
              <div>Adaptive icon · 108dp canvas, 72dp safe zone</div>
              <div>Clear space ≥ ¼ of the mark</div>
              <div>Wordmark · Plus Jakarta Sans ExtraBold, −4%</div>
            </div>
          </div>
        </div>
      </Section>

      <div className="-mt-6 mb-14 md:pl-[180px]">
        <div className="surface grid gap-6 rounded-[22px] p-6 md:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="mb-3 text-[13px] font-semibold text-ink-3">Adaptive icon under OEM masks</div>
            <div className="flex flex-wrap items-end gap-4">
              {['50%', '30%', '14%', '50% 50% 50% 14%'].map((r, i) => (
                <div key={i} className="overflow-hidden" style={{ width: 72, height: 72, borderRadius: r }}>
                  <LogoMark size={72} variant="adaptive" />
                </div>
              ))}
              <div className="grid size-[72px] place-items-center rounded-[16px] bg-[#2b2f38] text-[#cfe1ff]">
                <span className="[&_path]:stroke-current [&_rect]:stroke-current">
                  <LogoMark size={72} variant="monochrome" />
                </span>
              </div>
            </div>
            <p className="mt-3 text-[12.5px] text-ink-3">Circle · squircle · rounded square · teardrop · themed (Android 13 monochrome)</p>
          </div>
          <div>
            <div className="mb-3 text-[13px] font-semibold text-ink-3">Round & legacy at density sizes</div>
            <div className="flex items-end gap-3">
              {[64, 48, 36, 24].map((sz) => (
                <div key={sz} className="flex flex-col items-center gap-1.5">
                  <LogoMark size={sz} variant="round" />
                  <LogoMark size={sz} />
                  <span className="font-mono text-[10.5px] text-ink-3">{sz}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[12.5px] text-ink-3">Exports: android/app/src/main/res/mipmap-* (mdpi → xxxhdpi), adaptive XML, Play Store 512px.</p>
          </div>
        </div>
      </div>

      <Section id="color" n="02" title="Colour" intro="Warm ivory and midnight graphite foundations with a single light-blue accent. Priority hues are tuned for contrast in each theme; all text pairs meet WCAG AA.">
        <div className="grid gap-4 lg:grid-cols-2">
          {(['light', 'dark'] as const).map((m) => (
            <div key={m} data-theme={m} className="rounded-[28px] p-5" style={{ background: 'var(--bg)' }}>
              <div className="mb-4 flex items-center gap-2 text-[14px] font-bold text-ink">
                {m === 'light' ? <Sun size={16} /> : <Moon size={16} />} {m === 'light' ? 'Light' : 'Dark'} scheme
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {COLORS.map(([name, v, l, d]) => (
                  <div key={v} className="overflow-hidden rounded-2xl border border-hairline-2" style={{ background: 'var(--bg-2)' }}>
                    <div className="relative h-14" style={{ background: v.startsWith('glass') ? 'linear-gradient(135deg, #bcd8ff, #f2c9a0)' : undefined }}>
                      <div className="absolute inset-0" style={{ background: `var(--${v})` }} />
                    </div>
                    <div className="px-2.5 py-2">
                      <div className="text-[12px] font-bold text-ink">{name}</div>
                      <div className="font-mono text-[10.5px] text-ink-3">{m === 'light' ? l : d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="type" n="03" title="Typography" intro="Plus Jakarta Sans throughout. Tight negative tracking at display sizes, tabular figures for times, counts and the focus timer.">
        <div className="surface overflow-hidden rounded-[28px]">
          {TYPE.map((t, i) => (
            <div key={t.name} className={cx('grid items-center gap-4 px-6 py-5 md:grid-cols-[160px_1fr_220px]', i && 'border-t border-hairline')}>
              <div>
                <div className="text-[13px] font-bold text-ink">{t.name}</div>
                <div className="text-[12px] text-ink-3">{t.use}</div>
              </div>
              <div className={cx('truncate text-ink', t.name === 'Timer' && 'tnum')} style={{ fontSize: t.size, lineHeight: t.lh, fontWeight: t.w, letterSpacing: `${t.ls}em`, textTransform: t.upper ? 'uppercase' : undefined }}>
                {t.sample}
              </div>
              <div className="font-mono text-[11.5px] text-ink-3 md:text-right">
                {t.size}sp / {Math.round(t.size * t.lh)} · {t.w} · {t.ls > 0 ? '+' : ''}
                {Math.round(t.ls * 100)}%
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="space" n="04" title="Spacing & radius" intro="A 4dp base grid. Screen gutters are 16dp for content and 24dp for titles. Radii grow with surface size so nested corners stay concentric.">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="surface rounded-[28px] p-6">
            <div className="space-y-2.5">
              {[2, 4, 8, 12, 16, 20, 24, 32, 40, 56].map((s) => (
                <div key={s} className="flex items-center gap-4">
                  <span className="w-14 font-mono text-[12px] text-ink-3">{s}dp</span>
                  <motion.span initial={{ width: 0 }} whileInView={{ width: s * 4 }} viewport={{ once: true }} transition={spring.gentle} className="h-3 rounded-full bg-accent" />
                </div>
              ))}
            </div>
          </div>
          <div className="surface grid grid-cols-4 gap-4 rounded-[28px] p-6">
            {[
              [8, 'xs · badges'],
              [12, 'sm · tiles'],
              [16, 'md · inputs'],
              [22, 'lg · task cards'],
              [28, 'xl · hero cards'],
              [34, '2xl · sheets'],
              [60, 'device'],
              [999, 'full · pills'],
            ].map(([r, l]) => (
              <div key={l} className="flex flex-col items-center gap-2">
                <div className="aspect-square w-full border-2 border-accent bg-accent-softer" style={{ borderRadius: Math.min(Number(r), 999) === 999 ? 999 : Number(r) * 0.8 }} />
                <span className="text-center font-mono text-[10.5px] leading-tight text-ink-3">
                  {r === 999 ? '∞' : `${r}dp`}
                  <br />
                  {String(l).split(' · ')[1]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section id="glass" n="05" title="Glass & elevation" intro="Glass is used only for things that float: the tab bar, header controls, the add button, sheets and dialogs. Each level pairs a backdrop blur with a translucent fill, a 0.5dp hairline edge and a 1dp inner highlight. Task cards and lists use solid surfaces for maximum readability.">
        <div className="relative overflow-hidden rounded-[32px] p-8" style={{ background: 'var(--bg-3)' }}>
          <div className="absolute left-[8%] top-[10%] size-56 rounded-full" style={{ background: 'linear-gradient(135deg,#bcd8ff,#5b9bff)' }} />
          <div className="absolute bottom-[-10%] right-[12%] size-72 rounded-full" style={{ background: 'linear-gradient(135deg,#fde68a,#f59e0b)', opacity: 0.7 }} />
          <div className="absolute left-[45%] top-[30%] size-40 rounded-full" style={{ background: 'linear-gradient(135deg,#a5b4fc,#8b7cf6)', opacity: 0.8 }} />
          <div className="relative grid gap-5 md:grid-cols-3">
            {[
              ['glass', 'Controls', 'blur 20 · fill 70% · icon buttons'],
              ['glass-2', 'Tab bar & sheets', 'blur 28 · fill 74% · E2'],
              ['glass-3', 'Dialogs & toasts', 'blur 32 · fill 90% · E3'],
            ].map(([c, t, s]) => (
              <div key={c} className={cx(c, 'flex h-[200px] flex-col justify-end rounded-[28px] p-5')}>
                <div className="text-[17px] font-bold text-ink">{t}</div>
                <div className="mt-1 font-mono text-[11.5px] text-ink-2">{s}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          {[
            ['E1', 'var(--shadow-1)', 'Solid cards, lists'],
            ['E2', 'var(--shadow-2)', 'Nav, hero, sheets'],
            ['E3', 'var(--shadow-3)', 'Dialogs, toasts'],
            ['Accent', 'var(--shadow-accent)', 'FAB, primary'],
          ].map(([n, s, u]) => (
            <div key={n} className="rounded-[24px] p-5" style={{ background: 'var(--bg-2)', boxShadow: s }}>
              <div className="text-[15px] font-bold text-ink">{n}</div>
              <div className="text-[12.5px] text-ink-3">{u}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="components" n="06" title="Components" intro="Every specimen below is the live production component used in the prototype.">
        <StoreProvider initial={{ ...previewState(), stage: 'app', tasks: [...SAMPLE, ...SEED_TASKS], isStatic: true }}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Tile label="Buttons" spec="56 / 48 / 36dp">
              <Button size="lg" icon={Check}>
                Primary
              </Button>
              <Button variant="secondary">Glass</Button>
              <Button variant="soft" size="sm" icon={Plus}>
                Soft
              </Button>
              <Button variant="danger" size="sm" icon={Trash2}>
                Delete
              </Button>
              <Button variant="ghost" size="sm">
                Ghost
              </Button>
            </Tile>
            <Tile label="Icon buttons" spec="44dp visual · 48dp target">
              <IconButton icon={Search} label="Search" />
              <IconButton icon={CalendarDays} label="Calendar" />
              <IconButton icon={Bell} label="Bell" />
              <IconButton icon={Trash2} label="Delete" className="!text-danger" />
            </Tile>
            <Tile label="Chips" spec="36dp · radius full">
              <Chip group="ds-chip" selected>
                All
              </Chip>
              <Chip group="ds-chip" color="#4c8df6">
                Work
              </Chip>
              <Chip group="ds-chip" color="#9a86f5">
                Personal
              </Chip>
              <Chip icon={Sparkles}>Smart</Chip>
            </Tile>
            <Tile label="Inputs" spec="52–56dp · radius 16–20">
              <div className="glass-2 flex h-14 w-full items-center gap-3 rounded-[20px] px-4">
                <Search size={20} className="text-accent-strong" />
                <input placeholder="Search tasks, notes, lists" className="flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-4" />
              </div>
              <input placeholder="What needs to be done?" className="w-full bg-transparent text-[22px] font-bold tracking-[-0.03em] text-ink outline-none placeholder:text-ink-4" />
            </Tile>
            <Tile label="Controls" spec="toggle 52×30 · checkbox 26">
              <ToggleDemo />
              <CheckDemo />
              <Segmented className="w-full" value="a" onChange={() => {}} options={[{ value: 'a', label: 'Focus' }, { value: 'b', label: 'Short' }, { value: 'c', label: 'Long' }]} />
            </Tile>
            <Tile label="Progress & meta" spec="ring 128/13 · bar 6">
              <ProgressRing value={0.62} size={84} stroke={9}>
                <span className="tnum text-[17px] font-extrabold text-ink">62%</span>
              </ProgressRing>
              <div className="flex flex-1 flex-col gap-3">
                <ProgressBar value={0.5} />
                <div className="flex flex-wrap gap-2">
                  <PriorityFlag p="high" withLabel />
                  <PriorityFlag p="medium" withLabel />
                  <PriorityFlag p="low" withLabel />
                </div>
                <div className="flex gap-2">
                  <ListBadge name="Work" color="#4c8df6" icon="briefcase" />
                  <ListBadge name="Health" color="#ec7a6a" icon="activity" />
                </div>
              </div>
            </Tile>
          </div>

          <h3 className="mb-4 mt-10 text-[17px] font-bold text-ink">Task card states</h3>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              ['Pending · subtasks', SAMPLE[0]],
              ['Completed', SAMPLE[1]],
              ['Overdue', SAMPLE[2]],
            ].map(([l, t]) => (
              <div key={l as string}>
                <div className="mb-2 px-1 text-[12px] font-bold uppercase tracking-[0.08em] text-ink-3">{l as string}</div>
                <div className="pointer-events-auto [&>div]:pointer-events-auto">
                  <TaskCardLocal task={t as Task} />
                </div>
              </div>
            ))}
            <div>
              <div className="mb-2 px-1 text-[12px] font-bold uppercase tracking-[0.08em] text-ink-3">Loading</div>
              <TaskSkeleton />
            </div>
          </div>

          <h3 className="mb-4 mt-10 text-[17px] font-bold text-ink">Floating navigation, dialog & bottom sheet</h3>
          <div className="grid gap-4 lg:grid-cols-3">
            <StoreProvider initial={{ ...previewState(), stage: 'app', tab: 'today' }}>
              <div className="relative h-[540px] overflow-hidden rounded-[32px] border border-hairline-2">
                <Ambient />
                <div className="absolute inset-x-0 top-10 px-6 text-center text-[13px] text-ink-3">Tap tabs to see the lens glide. The FAB hides on Focus & Settings.</div>
                <NavBar visible />
                <Sheets />
              </div>
            </StoreProvider>
            <StoreProvider initial={{ ...previewState(), stage: 'app', dialog: { type: 'clear-completed' } }}>
              <div className="relative h-[540px] overflow-hidden rounded-[32px] border border-hairline-2">
                <DialogDemo />
              </div>
            </StoreProvider>
            <StoreProvider initial={{ ...previewState(), stage: 'app', sheet: { type: 'filter' } }}>
              <div className="relative h-[540px] overflow-hidden rounded-[32px] border border-hairline-2">
                <SheetDemo />
              </div>
            </StoreProvider>
          </div>
        </StoreProvider>
      </Section>

      <Section id="motion" n="07" title="Motion" intro="Critically damped springs — no overshoot, no bounce. Everything is interruptible and animates only transform and opacity, so it holds 60fps and scales cleanly to 120Hz. Indicators move by whole cell widths, never by measured layout, so they cannot jump or flicker. Reduce motion removes movement and keeps fades.">
        <div className="surface mb-6 overflow-hidden rounded-[28px]">
          <div className="grid grid-cols-[110px_1fr_1fr] gap-4 border-b border-hairline px-6 py-3 text-[11.5px] font-bold uppercase tracking-[0.08em] text-ink-3 md:grid-cols-[130px_1fr_1fr_1fr]">
            <span>Token</span>
            <span>Web spec</span>
            <span>Compose</span>
            <span className="hidden md:block">Usage</span>
          </div>
          {MOTION.map(([n, w, c, u]) => (
            <div key={n} className="grid grid-cols-[110px_1fr_1fr] gap-4 border-b border-hairline px-6 py-3.5 text-[13px] last:border-0 md:grid-cols-[130px_1fr_1fr_1fr]">
              <span className="font-bold text-ink">{n}</span>
              <span className="font-mono text-[12px] text-ink-2">{w}</span>
              <span className="font-mono text-[12px] text-accent-strong">{c}</span>
              <span className="hidden text-ink-3 md:block">{u}</span>
            </div>
          ))}
        </div>
        <MotionDemos />
        <div className="surface mt-4 grid gap-6 rounded-[28px] p-6 md:grid-cols-3">
          {[
            ['Stable lists', 'Completing a task restyles it in place; lists re-sort only when the screen is reopened, so nothing jumps under your finger.'],
            ['Theme switch', 'A circular reveal expands from the toggle point over 560ms while tokens swap underneath.'],
            ['Top bar', 'The compact glass top bar fades in over the first 8–48dp of scroll; ambient light drifts at 0.15× scroll.'],
          ].map(([t, b]) => (
            <div key={t}>
              <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
                <ArrowRight size={15} className="text-accent-strong" /> {t}
              </div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{b}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="handoff" n="08" title="Compose handoff" intro="Every effect maps to a stable Compose API. Backdrop blur uses RenderEffect via the Haze library on Android 12+, with a solid high-opacity fill on older devices — the hierarchy reads identically either way.">
        <div className="surface overflow-hidden rounded-[28px]">
          {HANDOFF.map(([c, d, api], i) => (
            <div key={c} className={cx('grid gap-2 px-6 py-4 md:grid-cols-[220px_1fr_1.4fr]', i && 'border-t border-hairline')}>
              <span className="font-mono text-[13px] font-semibold text-ink">{c}</span>
              <span className="text-[13px] text-ink-2">{d}</span>
              <span className="font-mono text-[12px] text-accent-strong">{api}</span>
            </div>
          ))}
        </div>
        <pre className="mt-4 overflow-x-auto rounded-[24px] bg-[#0c100e] p-6 font-mono text-[12.5px] leading-relaxed text-[#cfe9de]">
          {`@Composable
fun GlassSurface(
    level: GlassLevel,
    shape: Shape,
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit,
) {
    val c = TodoTheme.colors
    Box(
        modifier
            .shadow(level.elevation, shape, ambientColor = c.shadow)
            .clip(shape)
            .hazeChild(LocalHazeState.current, style = level.hazeStyle(c)) // API 31+
            .background(c.glass(level))                                  // fallback fill
            .border(1.dp, c.specularRim, shape),                          // Brush.linearGradient
        content = content,
    )
}`}
        </pre>
        <p className="mt-4 text-[13px] text-ink-3">
          Token names in this file map directly: <Spec>--accent</Spec> → <Spec>TodoTheme.colors.accent</Spec>, <Spec>spring.smooth</Spec> → <Spec>TodoMotion.smooth</Spec>.
        </p>
      </Section>
    </div>
  )
}

function ToggleDemo() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  return (
    <>
      <Toggle on={a} onChange={setA} label="On" />
      <Toggle on={b} onChange={setB} label="Off" />
    </>
  )
}
function CheckDemo() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  return (
    <>
      <Checkbox checked={a} onChange={() => setA((x) => !x)} />
      <Checkbox checked={b} onChange={() => setB((x) => !x)} />
    </>
  )
}

/** Task card wired to the local specimen store so toggling works in place */
function TaskCardLocal({ task }: { task: Task }) {
  const { state } = useStore()
  const live = state.tasks.find((t) => t.id === task.id) ?? task
  return <TaskCard task={live} />
}
