import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react'

export interface PanZoomState {
  offset: { x: number; y: number }
  scale: number
  dragging: boolean
}

export interface PanZoomHandlers {
  onWheel: (e: ReactWheelEvent<HTMLDivElement>) => void
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void
  onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void
  onPointerUp: () => void
  reset: () => void
}

export type PanZoom = PanZoomState & PanZoomHandlers

export function usePanZoom(minScale = 0.45, maxScale = 2.2): PanZoom {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(1)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  const onWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.preventDefault()
    setScale((prev) => Math.min(maxScale, Math.max(minScale, prev - e.deltaY * 0.0015)))
  }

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
    setScale(1)
  }

  return { offset, scale, dragging, onWheel, onPointerDown, onPointerMove, onPointerUp, reset }
}
