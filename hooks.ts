import { useEffect, useRef, useState } from 'react'

/**
 * Keeps list order stable while a screen is open: completing a task
 * restyles it in place instead of moving it (no layout jumps). New items
 * appear at the top, removed items collapse away. Order is re-sorted the
 * next time the screen mounts.
 */
export function useStableOrder(ids: string[]) {
  const ref = useRef<string[]>(ids)
  const prev = ref.current
  const added = ids.filter((i) => !prev.includes(i))
  const next = [...added, ...prev.filter((i) => ids.includes(i))]
  ref.current = next
  return next
}

/** Simulated async load for skeleton states */
export function useFakeLoad(ms: number, skip: boolean) {
  const [loading, setLoading] = useState(!skip)
  useEffect(() => {
    if (skip) return
    const t = setTimeout(() => setLoading(false), ms)
    return () => clearTimeout(t)
  }, [ms, skip])
  return loading
}
