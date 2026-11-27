import { useEffect, useRef, type RefObject } from 'react'

export interface ScreenPoint {
  x: number
  y: number
}

export interface LinkRefs {
  /** Projected anchor positions in stage pixels, written by the 3D scene each frame. */
  anchors: RefObject<Record<string, ScreenPoint>>
  cards: RefObject<Record<string, HTMLElement | null>>
  paths: RefObject<Record<string, SVGPathElement | null>>
  dots: RefObject<Record<string, SVGCircleElement | null>>
}

/** Stable bag of mutable refs shared by the 3D scene and the overlay. */
export function useLinkRefs(): LinkRefs {
  const r = useRef<LinkRefs | null>(null)
  r.current ??= {
    anchors: { current: {} },
    cards: { current: {} },
    paths: { current: {} },
    dots: { current: {} },
  }
  return r.current
}

/**
 * Every animation frame, connects each card edge to its projected 3D anchor
 * with a cubic curve. Mutates SVG attributes directly (no React re-render).
 */
export function useLinkLines(stage: RefObject<HTMLElement | null>, refs: LinkRefs, sides: Record<string, 'left' | 'right'>) {
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const el = stage.current
      if (el) {
        const box = el.getBoundingClientRect()
        for (const [id, side] of Object.entries(sides)) {
          const card = refs.cards.current[id]
          const path = refs.paths.current[id]
          const dot = refs.dots.current[id]
          const a = refs.anchors.current[id]
          if (!card || !path || !a) continue
          const r = card.getBoundingClientRect()
          const x0 = (side === 'left' ? r.right : r.left) - box.left
          const y0 = r.top + r.height / 2 - box.top
          const dx = Math.max(40, Math.abs(a.x - x0) * 0.5) * (side === 'left' ? 1 : -1)
          path.setAttribute('d', `M${x0},${y0} C${x0 + dx},${y0} ${a.x - dx * 0.6},${a.y} ${a.x},${a.y}`)
          if (dot) {
            dot.setAttribute('cx', String(a.x))
            dot.setAttribute('cy', String(a.y))
          }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stage, refs, sides])
}
