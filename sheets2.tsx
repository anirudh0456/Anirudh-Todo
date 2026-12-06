import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { CalendarClock, Check, ImagePlus, Lock, Trash2, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { dateFromOffset, dayKey, dueLabel, fmt, nextBirthday, smartSort, uid } from '../lib/data'
import { ease } from '../lib/motion'
import type { AvatarRef, Birthday } from '../lib/types'
import { AVATARS, Avatar, AvatarCropper } from './Avatar'
import { Button, PriorityFlag, Select, Toggle, cx } from './ui'

function SheetHeader({ title, onCancel, onDone, doneLabel = 'Save', doneDisabled }: { title: string; onCancel: () => void; onDone?: () => void; doneLabel?: string; doneDisabled?: boolean }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <button onClick={onCancel} className="min-w-[64px] text-left text-[16px] text-accent-ink">
        Cancel
      </button>
      <span className="text-[16px] font-semibold text-ink">{title}</span>
      <button onClick={onDone} disabled={doneDisabled || !onDone} className="min-w-[64px] text-right text-[16px] font-semibold text-accent-ink disabled:opacity-35">
        {doneLabel}
      </button>
    </div>
  )
}

const Field = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cx('overflow-hidden rounded-[16px] bg-surface shadow-[0_0_0_1px_var(--hairline)]', className)}>{children}</div>

/* ------------------------------------------------------------ Edit profile */
export function EditProfileSheet() {
  const { state, dispatch } = useStore()
  const [name, setName] = useState(state.profile.name)
  const [avatar, setAvatar] = useState<AvatarRef>(state.profile.avatar)
  const [crop, setCrop] = useState<string | null>(null)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const close = () => dispatch({ type: 'set', patch: { sheet: null } })
  const save = () => {
    dispatch({ type: 'profile', patch: { name: name.trim(), avatar } })
    dispatch({ type: 'set', patch: { sheet: null, toast: { id: uid(), message: 'Profile updated', icon: 'check' } } })
  }
  const pick = (f?: File) => {
    setError('')
    if (!f) return
    if (!f.type.startsWith('image/')) return setError('Please choose an image file.')
    if (f.size > 15 * 1024 * 1024) return setError('That image is too large (max 15 MB).')
    const r = new FileReader()
    r.onload = () => setCrop(String(r.result))
    r.onerror = () => setError('Couldn’t read that image. Try another one.')
    r.readAsDataURL(f)
  }

  if (crop)
    return (
      <AvatarCropper
        src={crop}
        onCancel={() => setCrop(null)}
        onDone={(dataUrl) => {
          setAvatar({ kind: 'custom', dataUrl })
          setCrop(null)
        }}
      />
    )

  return (
    <div className="px-5 pb-6">
      <SheetHeader title="Edit Profile" onCancel={close} onDone={save} doneLabel="Done" />
      <div className="flex flex-col items-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={avatar.kind === 'custom' ? 'c' + avatar.dataUrl.length : avatar.id} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2, ease }}>
            <Avatar avatar={avatar} size={92} />
          </motion.div>
        </AnimatePresence>
        <div className="mt-3 flex items-center gap-4">
          <button onClick={() => file.current?.click()} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-accent-ink">
            <ImagePlus size={17} strokeWidth={1.9} /> Choose Photo
          </button>
          {avatar.kind === 'custom' && (
            <button onClick={() => setAvatar({ kind: 'preset', id: 'sky' })} className="text-[15px] text-ink-3">
              Remove
            </button>
          )}
        </div>
        <input ref={file} type="file" accept="image/*" className="hidden" aria-label="Upload avatar" onChange={(e) => pick(e.target.files?.[0])} />
        {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
      </div>

      <div className="mb-2 mt-6 px-1 text-[13px] font-semibold text-ink-3">Name</div>
      <Field>
        <input value={name} onChange={(e) => setName(e.target.value.slice(0, 32))} placeholder="Your name" aria-label="Display name" className="h-12 w-full bg-transparent px-4 text-[16px] text-ink outline-none placeholder:text-ink-4" />
      </Field>

      <div className="mb-2 mt-6 px-1 text-[13px] font-semibold text-ink-3">Avatars</div>
      <div className="grid grid-cols-6 gap-2.5">
        {AVATARS.map((a) => {
          const sel = avatar.kind === 'preset' && avatar.id === a.id
          return (
            <button key={a.id} onClick={() => setAvatar({ kind: 'preset', id: a.id })} aria-label={`${a.name} avatar`} aria-pressed={sel} className="relative grid aspect-square place-items-center">
              <Avatar avatar={{ kind: 'preset', id: a.id }} size={46} />
              <span className={cx('absolute -inset-[3px] rounded-full border-2 transition-opacity duration-200', sel ? 'border-accent opacity-100' : 'opacity-0')} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ Birthday edit */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function BirthdaySheet({ id }: { id?: string }) {
  const { state, dispatch } = useStore()
  const existing = state.birthdays.find((b) => b.id === id)
  const t = new Date()
  const [b, setB] = useState<Birthday>(existing ?? { id: uid(), name: '', month: t.getMonth() + 1, day: t.getDate(), notify: true, advance: 1 })
  const up = (p: Partial<Birthday>) => setB((x) => ({ ...x, ...p }))
  const close = () => dispatch({ type: 'set', patch: { sheet: null } })
  const maxDay = new Date(2024, b.month, 0).getDate()
  const nb = nextBirthday(b)
  const years = Array.from({ length: 100 }, (_, i) => t.getFullYear() - i)

  return (
    <div className="px-5 pb-6">
      <SheetHeader title={existing ? 'Edit Birthday' : 'New Birthday'} onCancel={close} onDone={() => dispatch({ type: 'upsertBirthday', birthday: { ...b, name: b.name.trim(), day: Math.min(b.day, maxDay) } })} doneDisabled={!b.name.trim()} />
      <Field>
        <input autoFocus={!existing && !state.isStatic} value={b.name} onChange={(e) => up({ name: e.target.value.slice(0, 40) })} placeholder="Name" aria-label="Name" className="h-12 w-full bg-transparent px-4 text-[16px] text-ink outline-none placeholder:text-ink-4" />
      </Field>

      <div className="mb-2 mt-5 px-1 text-[13px] font-semibold text-ink-3">Birthday</div>
      <Field>
        <div className="flex min-h-[50px] items-center justify-between border-b border-hairline px-4">
          <span className="text-[15.5px] text-ink">Month</span>
          <Select label="Month" value={b.month} onChange={(v) => up({ month: v })} options={MONTHS.map((m, i) => ({ v: i + 1, l: m }))} />
        </div>
        <div className="flex min-h-[50px] items-center justify-between border-b border-hairline px-4">
          <span className="text-[15.5px] text-ink">Day</span>
          <Select label="Day" value={Math.min(b.day, maxDay)} onChange={(v) => up({ day: v })} options={Array.from({ length: maxDay }, (_, i) => ({ v: i + 1, l: String(i + 1) }))} />
        </div>
        <div className="flex min-h-[50px] items-center justify-between px-4">
          <span className="text-[15.5px] text-ink">
            Year <span className="text-ink-3">(optional)</span>
          </span>
          <Select label="Year" value={b.year ?? 0} onChange={(v) => up({ year: v || undefined })} options={[{ v: 0, l: 'Not set' }, ...years.map((y) => ({ v: y, l: String(y) }))]} />
        </div>
      </Field>
      <p className="mt-2 px-1 text-[13px] text-ink-3">
        Next on {fmt(nb.date, { weekday: 'long', month: 'long', day: 'numeric' })} · {nb.inDays === 0 ? 'today' : nb.inDays === 1 ? 'tomorrow' : `in ${nb.inDays} days`}
        {nb.turns ? ` · turns ${nb.turns}` : ''}
      </p>

      <div className="mb-2 mt-5 px-1 text-[13px] font-semibold text-ink-3">Reminders</div>
      <Field>
        <div className="flex min-h-[52px] items-center justify-between border-b border-hairline px-4">
          <div>
            <div className="text-[15.5px] text-ink">On the day</div>
            <div className="text-[12.5px] text-ink-3">At 9:00 AM, every year</div>
          </div>
          <Toggle on={b.notify} onChange={(v) => up({ notify: v })} label="Notify on the day" />
        </div>
        <div className={cx('flex min-h-[50px] items-center justify-between px-4 transition-opacity', !b.notify && 'pointer-events-none opacity-40')}>
          <span className="text-[15.5px] text-ink">Early reminder</span>
          <Select
            label="Early reminder"
            value={b.advance}
            onChange={(v) => up({ advance: v })}
            options={[
              { v: 0, l: 'None' },
              { v: 1, l: '1 day before' },
              { v: 3, l: '3 days before' },
              { v: 7, l: '1 week before' },
            ]}
          />
        </div>
      </Field>
      <p className="mt-3 flex items-center gap-1.5 px-1 text-[12.5px] text-ink-3">
        <Lock size={13} strokeWidth={2} /> Stored only on this device.
      </p>
      {existing && (
        <Button variant="secondary" className="mt-5 w-full !text-danger" icon={Trash2} onClick={() => dispatch({ type: 'set', patch: { dialog: { type: 'delete-birthday', id: existing.id } } })}>
          Delete Birthday
        </Button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------ Carry-over (evening check-in + daily reset) */
export function CarryOverSheet({ mode }: { mode: 'eod' | 'reset' }) {
  const { state, dispatch } = useStore()
  const k = dayKey()
  const tasks = state.tasks.filter((t) => !t.done && (mode === 'eod' ? t.due === 0 && t.eodDismissed !== k : t.due !== null && t.due < 0)).sort(smartSort)
  const [picking, setPicking] = useState<string | null>(null)
  const [initial] = useState(tasks.length)
  const close = () => dispatch({ type: 'set', patch: { sheet: null } })
  const primaryDue = mode === 'eod' ? 1 : 0
  const pickBase = mode === 'eod' ? 1 : 0
  const move = (ids: string[], due: number | null) => {
    dispatch({ type: 'reschedule', ids, due })
    setPicking(null)
  }

  return (
    <div className="px-5 pb-6">
      <div className="mb-1 flex items-start justify-between">
        <div>
          <h3 className="text-[20px] font-bold tracking-[-0.02em] text-ink">{mode === 'eod' ? 'Wrap up your day' : 'Fresh start'}</h3>
          <p className="mt-1 max-w-[290px] text-[14px] leading-snug text-ink-3">
            {mode === 'eod' ? 'These are still open. Decide where they go — nothing moves without you.' : 'A few tasks didn’t get done. Carry them into today, pick a new date or let them go.'}
          </p>
        </div>
        <button onClick={close} className="grid size-8 shrink-0 place-items-center rounded-full bg-hairline text-ink-2" aria-label="Close">
          <X size={16} strokeWidth={2.2} />
        </button>
      </div>

      {tasks.length === 0 ? (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25, ease }} className="flex flex-col items-center py-10 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-accent text-on-accent">
            <Check size={24} strokeWidth={2.6} />
          </span>
          <div className="mt-3 text-[17px] font-semibold text-ink">All sorted</div>
          <p className="mt-1 text-[14px] text-ink-3">{initial ? 'Everything has a plan now.' : 'Nothing left over.'}</p>
          <Button variant="soft" size="sm" className="mt-5" onClick={close}>
            Close
          </Button>
        </motion.div>
      ) : (
        <>
          <div className="mt-4 overflow-hidden rounded-[16px] bg-surface shadow-[0_0_0_1px_var(--hairline)]">
            <AnimatePresence initial={false}>
              {tasks.map((t) => {
                const l = state.lists.find((x) => x.id === t.listId)
                return (
                  <motion.div key={t.id} initial={false} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease }} className="overflow-hidden border-b border-hairline last:border-0">
                    <div className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-[15px] font-semibold text-ink">{t.title}</div>
                          <div className="mt-0.5 flex items-center gap-2 text-[12.5px] text-ink-3">
                            <span className="size-[7px] rounded-full" style={{ background: l?.color }} />
                            {l?.name}
                            {mode === 'reset' && <span className="text-danger">· {dueLabel(t.due)}</span>}
                            {(t.postponed ?? 0) >= 2 && <span>· moved {t.postponed}×</span>}
                          </div>
                        </div>
                        <PriorityFlag p={t.priority} />
                      </div>
                      <div className="mt-2.5 flex gap-2">
                        <button onClick={() => move([t.id], primaryDue)} className="h-8 rounded-full bg-accent-soft px-3 text-[13px] font-semibold text-accent-ink">
                          {mode === 'eod' ? 'Tomorrow' : 'Today'}
                        </button>
                        <button onClick={() => setPicking(picking === t.id ? null : t.id)} aria-expanded={picking === t.id} className={cx('inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] font-semibold transition-colors', picking === t.id ? 'bg-ink text-bg' : 'bg-hairline text-ink-2')}>
                          <CalendarClock size={14} strokeWidth={2} /> Pick date
                        </button>
                        <button
                          onClick={() => (mode === 'eod' ? dispatch({ type: 'dismissEod', ids: [t.id] }) : dispatch({ type: 'deleteTask', id: t.id }))}
                          className="ml-auto h-8 rounded-full px-2 text-[13px] font-semibold text-ink-3"
                        >
                          {mode === 'eod' ? 'Dismiss' : 'Remove'}
                        </button>
                      </div>
                      <AnimatePresence initial={false}>
                        {picking === t.id && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease }} className="overflow-hidden">
                            <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pt-2.5">
                              {Array.from({ length: 8 }, (_, i) => i + pickBase + 1).map((o) => (
                                <button key={o} onClick={() => move([t.id], o)} className="flex w-[46px] shrink-0 flex-col items-center rounded-[12px] bg-surface-2 py-1.5 shadow-[0_0_0_1px_var(--hairline)]">
                                  <span className="text-[10.5px] font-semibold uppercase text-ink-3">{fmt(dateFromOffset(o), { weekday: 'short' })}</span>
                                  <span className="tnum text-[16px] font-semibold text-ink">{dateFromOffset(o).getDate()}</span>
                                </button>
                              ))}
                              <button onClick={() => move([t.id], null)} className="shrink-0 rounded-[12px] bg-surface-2 px-3 text-[12.5px] font-semibold text-ink-2 shadow-[0_0_0_1px_var(--hairline)]">
                                Someday
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
          <Button size="lg" className="mt-4 w-full" onClick={() => move(tasks.map((t) => t.id), primaryDue)}>
            {mode === 'eod' ? `Move ${tasks.length === 1 ? 'it' : `all ${tasks.length}`} to Tomorrow` : `Carry ${tasks.length === 1 ? 'it' : `all ${tasks.length}`} into Today`}
          </Button>
          <button onClick={close} className="mt-2 h-10 w-full text-[14.5px] font-medium text-ink-3">
            Not now
          </button>
        </>
      )}
    </div>
  )
}
