import { motion, AnimatePresence } from 'motion/react'
import { useId, type ReactNode, type ComponentProps } from 'react'
import { Activity, BookOpen, Briefcase, ChevronsUpDown, Heart, House, Plane, ShoppingCart, Star, type LucideIcon } from 'lucide-react'
import { spring, ease } from '../lib/motion'
import type { ListIcon as LI, Priority } from '../lib/types'
import { PRIORITY_META } from '../lib/data'

export const cx = (...c: (string | number | false | null | undefined)[]) => c.filter((x) => typeof x === 'string' && x).join(' ')

/* Icon system: Lucide outline, 1.75 stroke at 18–22px, 2 at ≤16px. */
export const ICON = { strokeWidth: 1.75 }

export const LIST_ICONS: Record<LI, LucideIcon> = {
  briefcase: Briefcase,
  heart: Heart,
  activity: Activity,
  book: BookOpen,
  home: House,
  cart: ShoppingCart,
  plane: Plane,
  star: Star,
}

type PressProps = ComponentProps<typeof motion.button>

/** Subtle press feedback: scale 0.97 + slight dim, no bounce */
export function Pressable({ className, children, ...p }: PressProps) {
  return (
    <motion.button whileTap={{ scale: 0.97, opacity: 0.85 }} transition={spring.snappy} className={cx('outline-none', className as string)} {...p}>
      {children}
    </motion.button>
  )
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'
export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  className,
  children,
  ...p
}: PressProps & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; icon?: LucideIcon }) {
  const v: Record<BtnVariant, string> = {
    primary: 'accent-fill',
    secondary: 'bg-surface-2 text-ink shadow-[0_0_0_1px_var(--hairline)]',
    ghost: 'text-ink-2',
    danger: 'bg-danger text-white',
    soft: 'bg-accent-soft text-accent-ink',
  }
  const s = { sm: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-full', md: 'h-12 px-5 text-[15px] gap-2 rounded-[14px]', lg: 'h-[52px] px-6 text-[15.5px] gap-2 rounded-[16px]' }
  return (
    <Pressable className={cx('inline-flex items-center justify-center font-semibold tracking-[-0.01em] select-none disabled:opacity-40', v[variant], s[size], className as string)} {...p}>
      {Icon && <Icon size={size === 'sm' ? 16 : 18} strokeWidth={2} />}
      <span>{children as ReactNode}</span>
    </Pressable>
  )
}

/** Floating glass icon button (header controls) — 40dp visual, 48dp target */
export function IconButton({ icon: Icon, label, className, size = 40, ...p }: PressProps & { icon: LucideIcon; label: string; size?: number }) {
  return (
    <Pressable aria-label={label} style={{ width: size, height: size }} className={cx('glass grid shrink-0 place-items-center rounded-full text-ink', className as string)} {...p}>
      <Icon size={19} {...ICON} />
    </Pressable>
  )
}

/** Chip — selected state cross-fades (no sliding between variable widths) */
export function Chip({ selected, children, color, icon: Icon, className, ...p }: PressProps & { selected?: boolean; color?: string; icon?: LucideIcon; group?: string }) {
  const { group: _g, ...rest } = p as PressProps & { group?: string }
  void _g
  return (
    <Pressable
      aria-pressed={selected}
      className={cx(
        'relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-[color,background-color,box-shadow] duration-200',
        selected ? 'bg-accent-soft text-accent-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_35%,transparent)]' : 'bg-surface text-ink-2 shadow-[0_0_0_1px_var(--hairline-2)]',
        className as string,
      )}
      {...rest}
    >
      {color && <span className="size-2 rounded-full" style={{ background: color }} />}
      {Icon && <Icon size={15} strokeWidth={2} />}
      <span>{children as ReactNode}</span>
    </Pressable>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cx('relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-200', on ? 'bg-accent' : 'bg-hairline-2')}
    >
      <motion.span
        initial={false}
        animate={{ x: on ? 22 : 2 }}
        transition={spring.snappy}
        className="absolute left-0 top-[2px] block size-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.18),0_0_0_0.5px_rgba(0,0,0,0.04)]"
      />
    </button>
  )
}

/** Segmented control — equal-width options, indicator moves by % of its own width */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (v: T, e: React.MouseEvent) => void
  options: { value: T; label: string; icon?: LucideIcon }[]
  className?: string
}) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  return (
    <div className={cx('relative flex rounded-[12px] bg-hairline p-[3px]', className)} role="tablist">
      <motion.span
        aria-hidden
        className="absolute bottom-[3px] left-[3px] top-[3px] rounded-[9px] bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.08),0_0_0_0.5px_var(--hairline)] [[data-theme=dark]_&]:bg-surface-2"
        style={{ width: `calc((100% - 6px) / ${options.length})` }}
        initial={false}
        animate={{ x: `${idx * 100}%` }}
        transition={spring.tab}
      />
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={(e) => onChange(o.value, e)}
            className={cx('relative z-[1] flex h-8 flex-1 items-center justify-center gap-1.5 text-[13px] font-semibold transition-colors duration-200', active ? 'text-ink' : 'text-ink-3')}
          >
            {o.icon && <o.icon size={15} strokeWidth={2} />}
            <span>{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Completion checkbox: fill + check stroke draw. */
export function Checkbox({ checked, onChange, color, size = 24, label }: { checked: boolean; onChange: () => void; color?: string; size?: number; label?: string }) {
  return (
    <motion.button
      role="checkbox"
      aria-checked={checked}
      aria-label={label ?? 'Complete task'}
      onClick={(e) => {
        e.stopPropagation()
        onChange()
      }}
      whileTap={{ scale: 0.88 }}
      transition={spring.snappy}
      className="relative grid shrink-0 place-items-center rounded-full before:absolute before:-inset-3 before:content-['']"
      style={{ width: size, height: size }}
    >
      <span className="absolute inset-0 rounded-full border-[1.6px] transition-colors duration-200" style={{ borderColor: checked ? 'transparent' : (color ?? 'var(--ink-4)') }} />
      <motion.span className="absolute inset-0 rounded-full bg-accent" initial={false} animate={{ scale: checked ? 1 : 0.5, opacity: checked ? 1 : 0 }} transition={spring.snappy} />
      <AnimatePresence>
        {checked && (
          <motion.span
            key="halo"
            className="pointer-events-none absolute inset-0 rounded-full bg-accent"
            initial={{ scale: 1, opacity: 0.25 }}
            animate={{ scale: 1.7, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease }}
          />
        )}
      </AnimatePresence>
      <svg viewBox="0 0 24 24" className="relative" style={{ width: size * 0.6, height: size * 0.6 }}>
        <motion.path
          d="M5.5 12.5l4 4L18.5 7.5"
          fill="none"
          stroke="var(--on-accent)"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={{ duration: 0.26, delay: checked ? 0.06 : 0, ease }}
        />
      </svg>
    </motion.button>
  )
}

export function ProgressRing({ value, size = 120, stroke = 10, children, delay = 0.1 }: { value: number; size?: number; stroke?: number; children?: ReactNode; delay?: number }) {
  const id = useId().replace(/:/g, '')
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <defs>
          <linearGradient id={`rg${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--ring-a)' }} />
            <stop offset="0.55" style={{ stopColor: 'var(--ring-b)' }} />
            <stop offset="1" style={{ stopColor: 'var(--ring-c)' }} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--hairline-2)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#rg${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0.001, Math.min(1, value))) }}
          transition={{ ...spring.gentle, delay }}
        />
      </svg>
      <div className="relative">{children}</div>
    </div>
  )
}

export function ProgressBar({ value, className, height = 5 }: { value: number; className?: string; height?: number }) {
  return (
    <div className={cx('overflow-hidden rounded-full bg-hairline-2', className)} style={{ height }}>
      <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${Math.round(value * 100)}%` }} transition={spring.gentle} />
    </div>
  )
}

/** Priority: a small filled flag-dot with optional label */
export function PriorityFlag({ p, withLabel }: { p: Priority; withLabel?: boolean }) {
  if (p === 'none') return null
  const m = PRIORITY_META[p]
  const bars = p === 'high' ? 3 : p === 'medium' ? 2 : 1
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-semibold" style={{ color: m.color }} aria-label={`${m.label} priority`}>
      <span className="flex items-end gap-[2px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="w-[3px] rounded-full" style={{ height: 5 + i * 3, background: 'currentColor', opacity: i < bars ? 1 : 0.2 }} />
        ))}
      </span>
      {withLabel && m.label}
    </span>
  )
}

export function SectionHeader({ title, action, onAction, count }: { title: string; action?: string; onAction?: () => void; count?: number }) {
  return (
    <div className="mb-2.5 flex items-center justify-between px-1">
      <h2 className="flex items-center gap-2 text-[17px] font-bold tracking-[-0.02em] text-ink">
        {title}
        {count !== undefined && <span className="tnum text-[15px] font-semibold text-ink-3">{count}</span>}
      </h2>
      {action && (
        <button onClick={onAction} className="text-[14px] font-semibold text-accent-ink">
          {action}
        </button>
      )}
    </div>
  )
}

export function ListBadge({ name, color }: { name: string; color: string; icon?: LI }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-3">
      <span className="size-[7px] rounded-full" style={{ background: color }} />
      {name}
    </span>
  )
}

export function EmptyState({ icon: Icon, title, body, action, onAction, tone = 'accent' }: { icon: LucideIcon; title: string; body: string; action?: string; onAction?: () => void; tone?: 'accent' | 'danger' }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="flex flex-col items-center px-8 py-10 text-center">
      <div className={cx('mb-5 grid size-14 place-items-center rounded-[18px]', tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent-strong')}>
        <Icon size={26} strokeWidth={1.75} />
      </div>
      <h3 className="text-[18px] font-bold tracking-[-0.02em] text-ink">{title}</h3>
      <p className="mt-1.5 max-w-[260px] text-[14px] leading-relaxed text-ink-3">{body}</p>
      {action && (
        <Button className="mt-5" size="sm" variant={tone === 'danger' ? 'secondary' : 'soft'} onClick={onAction}>
          {action}
        </Button>
      )}
    </motion.div>
  )
}

/** Inline picker (Android: ExposedDropdownMenu) styled as trailing value + chevrons */
export function Select<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { v: T; l: string }[]; label: string }) {
  return (
    <span className="relative inline-flex items-center">
      <select
        aria-label={label}
        value={String(value)}
        onChange={(e) => {
          const o = options.find((x) => String(x.v) === e.target.value)
          if (o) onChange(o.v)
        }}
        className="cursor-pointer appearance-none bg-transparent py-1 pl-2 pr-5 text-right text-[15px] text-ink-3 outline-none"
      >
        {options.map((o) => (
          <option key={String(o.v)} value={String(o.v)}>
            {o.l}
          </option>
        ))}
      </select>
      <ChevronsUpDown size={14} strokeWidth={2} className="pointer-events-none absolute right-0 text-ink-4" />
    </span>
  )
}
