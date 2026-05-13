import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

export interface PanZoomState {
  offset: { x: number; y: number }
  scale: number
  dragging: boolean
}

export interface PanZoomHandlers {
  /** Attach this ref to the viewport div — the hook registers a native wheel
   *  listener on it with { passive: false } so preventDefault() actually works
   *  and the page doesn't scroll while the user zooms the canvas. */
  viewportRef: React.RefObject<HTMLDivElement>
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void
  onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void
  onPointerUp: () => void
  reset: () => void
  centerOn: (cx: number, cy: number, viewportW: number, viewportH: number, targetScale?: number) => void
  setOffset: (o: { x: number; y: number }) => void
}

export type PanZoom = PanZoomState & PanZoomHandlers

const MIN_SCALE = 0.55
const MAX_SCALE = 2.5

export function usePanZoom(): PanZoom {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(0.8)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  // Keep a ref to scale so the native wheel handler (closed over once) can read
  // the current value without being re-registered every render.
  const scaleRef = useRef(scale)
  scaleRef.current = scale

  // Register a NON-PASSIVE native wheel listener on the viewport element.
  // React's synthetic onWheel runs on a passive listener in modern browsers,
  // which means calling e.preventDefault() there is silently ignored — the page
  // scrolls anyway. Attaching directly with { passive: false } fixes this.
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return

    function handleWheel(e: WheelEvent) {
      e.preventDefault()
      e.stopPropagation()
      setScale((prev) => {
        const next = prev - e.deltaY * 0.0012
        return Math.min(MAX_SCALE, Math.max(MIN_SCALE, next))
      })
    }

    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    setDragging(true)
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStart.current) return
    setOffset({
      x: dragStart.current.ox + e.clientX - dragStart.current.x,
      y: dragStart.current.oy + e.clientY - dragStart.current.y,
    })
  }

  const onPointerUp = () => {
    setDragging(false)
    dragStart.current = null
  }

  const reset = () => {
    setOffset({ x: 0, y: 0 })
    setScale(0.8)
  }

  const centerOn = useCallback(
    (cx: number, cy: number, viewportW: number, viewportH: number, targetScale?: number) => {
      const s = targetScale ?? scaleRef.current
      setScale(s)
      setOffset({
        x: viewportW / 2 - cx * s,
        y: viewportH / 2 - cy * s,
      })
    },
    [],
  )

  return {
    offset,
    scale,
    dragging,
    viewportRef,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    reset,
    centerOn,
    setOffset,
  }
}
