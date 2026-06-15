import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'

export interface PanZoom {
  offset: { x: number; y: number }
  scale: number
  dragging: boolean
  viewportRef: RefObject<HTMLDivElement | null>
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void
  onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void
  onPointerUp: () => void
  centerOn: (cx: number, cy: number, targetScale?: number) => void
  centerOnTop: (cx: number, cy: number, targetScale?: number) => void
}

const MIN_SCALE = 0.5
const MAX_SCALE = 2.5

export function usePanZoom(): PanZoom {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(0.8)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const viewportRef = useRef<HTMLDivElement>(null)

  const offsetRef = useRef(offset)
  const scaleRef  = useRef(scale)
  offsetRef.current = offset
  scaleRef.current  = scale

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    function handleWheel(e: WheelEvent) {
      e.preventDefault()
      e.stopPropagation()
      const rect = el!.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      const oldScale  = scaleRef.current
      const oldOffset = offsetRef.current
      const rawNext   = oldScale * (1 - e.deltaY * 0.001)
      const newScale  = Math.min(MAX_SCALE, Math.max(MIN_SCALE, rawNext))
      const newOffset = {
        x: mx - (mx - oldOffset.x) * (newScale / oldScale),
        y: my - (my - oldOffset.y) * (newScale / oldScale),
      }
      scaleRef.current  = newScale
      offsetRef.current = newOffset
      setScale(newScale)
      setOffset(newOffset)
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

  /** Centre the canvas point (cx, cy) in the middle of the viewport. */
  const centerOn = useCallback((cx: number, cy: number, targetScale?: number) => {
    const el = viewportRef.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    const s = targetScale ?? scaleRef.current
    const newOffset = {
      x: width  / 2 - cx * s,
      y: height / 2 - cy * s,
    }
    scaleRef.current  = s
    offsetRef.current = newOffset
    setScale(s)
    setOffset(newOffset)
  }, [])

  /** Place the canvas point (cx, cy) near the top of the viewport (80px from top, horizontally centred). */
  const centerOnTop = useCallback((cx: number, cy: number, targetScale?: number) => {
    const el = viewportRef.current
    if (!el) return
    const { width } = el.getBoundingClientRect()
    const s = targetScale ?? scaleRef.current
    const newOffset = {
      x: width / 2 - cx * s,
      y: 80 - cy * s,
    }
    scaleRef.current  = s
    offsetRef.current = newOffset
    setScale(s)
    setOffset(newOffset)
  }, [])

  return { offset, scale, dragging, viewportRef, onPointerDown, onPointerMove, onPointerUp, centerOn, centerOnTop }
}
