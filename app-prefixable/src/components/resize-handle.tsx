import { onCleanup } from "solid-js"
import { lockBodyScroll } from "../utils/scroll-lock"

export interface ResizeHandleProps {
  direction: "horizontal" | "vertical"
  edge?: "start" | "end"
  size: number
  min: number
  max: number
  onResize: (size: number) => void
  onCollapse?: () => void
  onDragEnd?: () => void
  collapseThreshold?: number
  class?: string
}

export function ResizeHandle(props: ResizeHandleProps) {
  let cleanup: (() => void) | null = null
  let releaseScroll: (() => void) | null = null
  let dragging = false

  onCleanup(() => {
    if (cleanup) cleanup()
    if (dragging) {
      dragging = false
      props.onDragEnd?.()
    }
  })

  const handlePointerDown = (e: PointerEvent) => {
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return
    e.preventDefault()
    const edge = props.edge ?? (props.direction === "vertical" ? "start" : "end")
    const start = props.direction === "horizontal" ? e.clientX : e.clientY
    const startSize = props.size
    let current = startSize

    dragging = true
    document.body.style.userSelect = "none"
    releaseScroll = lockBodyScroll()

    const onPointerMove = (moveEvent: PointerEvent) => {
      const pos = props.direction === "horizontal" ? moveEvent.clientX : moveEvent.clientY
      const delta =
        props.direction === "vertical"
          ? edge === "end"
            ? pos - start
            : start - pos
          : edge === "start"
            ? start - pos
            : pos - start
      current = startSize + delta
      const clamped = Math.min(props.max, Math.max(props.min, current))
      props.onResize(clamped)
    }

    const onPointerUp = () => {
      dragging = false
      document.body.style.userSelect = ""
      releaseScroll?.()
      releaseScroll = null
      document.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("pointerup", onPointerUp)
      document.removeEventListener("pointercancel", onPointerUp)
      cleanup = null

      const threshold = props.collapseThreshold ?? 0
      if (props.onCollapse && threshold > 0 && current < threshold) {
        props.onCollapse()
      }
      props.onDragEnd?.()
    }

    cleanup = () => {
      document.body.style.userSelect = ""
      releaseScroll?.()
      releaseScroll = null
      document.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("pointerup", onPointerUp)
      document.removeEventListener("pointercancel", onPointerUp)
    }

    document.addEventListener("pointermove", onPointerMove)
    document.addEventListener("pointerup", onPointerUp)
    document.addEventListener("pointercancel", onPointerUp)
  }

  const isHorizontal = () => props.direction === "horizontal"

  return (
    <div
      class={`${props.class ?? ""} group flex items-center justify-center`}
      style={{
        cursor: isHorizontal() ? "col-resize" : "row-resize",
        width: isHorizontal() ? "6px" : "100%",
        height: isHorizontal() ? "100%" : "8px",
        "flex-shrink": 0,
        "touch-action": "none",
      }}
      onPointerDown={handlePointerDown}
    >
      <div
        class="transition-colors group-hover:bg-[var(--interactive-base)]"
        style={{
          width: isHorizontal() ? "2px" : "40px",
          height: isHorizontal() ? "40px" : "2px",
          "border-radius": "2px",
          background: "var(--border-base)",
        }}
      />
    </div>
  )
}
