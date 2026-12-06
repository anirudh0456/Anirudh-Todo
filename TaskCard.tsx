import { motion } from 'motion/react'
import { CalendarDays, Clock, ListChecks, Repeat } from 'lucide-react'
import { useStore, useH24 } from '../lib/store'
import { dueLabel, isOverdue, timeLabel } from '../lib/data'
import { ease } from '../lib/motion'
import type { Task } from '../lib/types'
import { Checkbox, PriorityFlag, cx } from './ui'

/**
 * Task card — solid surface for readability. States:
 *  pending  · ink title, priority bars
 *  overdue  · red date + red ring on the checkbox
 *  done     · muted title with a drawn strike-through, stays in place
 * The wrapper carries the 10dp gap so removal collapses without a jump.
 */
export function TaskCard({ task, showDate = false, compact = false }: { task: Task; showDate?: boolean; compact?: boolean }) {
  const { state, dispatch } = useStore()
  const h24 = useH24()
  const list = state.lists.find((l) => l.id === task.listId)
  const overdue = isOverdue(task)
  const subDone = task.subtasks.filter((s) => s.done).length
  const open = () => dispatch({ type: 'push', route: { name: 'task', id: task.id } })

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.24, ease } }}
      transition={{ duration: 0.2 }}
      className="pb-2.5"
      style={{ overflow: 'clip', overflowClipMargin: 8 }}
    >
      <motion.div
        whileTap={{ scale: 0.985 }}
        transition={{ duration: 0.12 }}
        onClick={open}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && open()}
        className={cx('surface flex cursor-pointer gap-3 rounded-[18px] outline-none', compact ? 'px-3.5 py-3' : 'px-4 py-3.5')}
      >
        <div className="pt-[1px]">
          <Checkbox checked={task.done} onChange={() => dispatch({ type: 'toggleTask', id: task.id })} color={overdue ? 'var(--danger)' : undefined} label={`Complete ${task.title}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <p className={cx('flex-1 text-[15.5px] font-semibold leading-[1.35] tracking-[-0.01em] transition-colors duration-300', task.done ? 'text-ink-3' : 'text-ink')}>
              <span className="relative">
                {task.title}
                <motion.span
                  className="absolute left-0 top-[55%] h-[1.5px] w-full origin-left rounded bg-ink-3"
                  initial={false}
                  animate={{ scaleX: task.done ? 1 : 0 }}
                  transition={{ duration: 0.3, ease }}
                />
              </span>
            </p>
            {!task.done && (
              <span className="pt-[3px]">
                <PriorityFlag p={task.priority} />
              </span>
            )}
          </div>
          <div className={cx('mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-medium transition-opacity duration-300', task.done ? 'opacity-60' : '', 'text-ink-3')}>
            {(showDate || overdue) && task.due !== null && (
              <span className={cx('inline-flex items-center gap-1', overdue && 'font-semibold text-danger')}>
                <CalendarDays size={13} strokeWidth={2} />
                {overdue ? `Overdue · ${dueLabel(task.due)}` : dueLabel(task.due)}
              </span>
            )}
            {task.time && (
              <span className="tnum inline-flex items-center gap-1">
                <Clock size={13} strokeWidth={2} />
                {timeLabel(task.time, h24)}
              </span>
            )}
            {task.repeat && task.repeat !== 'none' && <Repeat size={13} strokeWidth={2} aria-label="Repeats" />}
            {list && (
              <span className="inline-flex items-center gap-1.5">
                <span className="size-[7px] rounded-full" style={{ background: list.color }} />
                {list.name}
              </span>
            )}
            {task.subtasks.length > 0 && (
              <span className="tnum inline-flex items-center gap-1">
                <ListChecks size={13} strokeWidth={2} />
                {subDone}/{task.subtasks.length}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export function TaskSkeleton() {
  return (
    <div className="surface flex gap-3 rounded-[18px] px-4 py-3.5">
      <div className="skeleton size-6 rounded-full" />
      <div className="flex-1 space-y-2.5 pt-1">
        <div className="skeleton h-3.5 w-3/4 rounded-full" />
        <div className="flex gap-2">
          <div className="skeleton h-3 w-16 rounded-full" />
          <div className="skeleton h-3 w-12 rounded-full" />
        </div>
      </div>
    </div>
  )
}
