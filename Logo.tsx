import { useId, useMemo } from 'react'
import { iconSvg, type IconVariant } from '../brand/icon'

/** TODO app mark — rendered from the same vector source as the launcher icons. */
export function LogoMark({ size = 64, className = '', variant = 'square' }: { size?: number; className?: string; variant?: IconVariant }) {
  const p = useId().replace(/[^a-zA-Z0-9]/g, '')
  const html = useMemo(() => iconSvg(variant, p, size), [variant, p, size])
  return <span role="img" aria-label="TODO logo" className={`inline-block shrink-0 leading-[0] ${className}`} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: html }} />
}

export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`font-extrabold tracking-[-0.04em] ${className}`}>TODO</span>
}
