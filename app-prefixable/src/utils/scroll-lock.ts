let locks = 0
let previousOverflow = ""
let previousPaddingRight = ""

export function lockBodyScroll() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return () => {}
  }

  if (locks === 0) {
    previousOverflow = document.body.style.overflow
    previousPaddingRight = document.body.style.paddingRight

    const scrollbar = Math.max(0, window.innerWidth - document.documentElement.clientWidth)
    document.body.style.overflow = "hidden"
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`
  }

  locks += 1
  let released = false

  return () => {
    if (released) return
    released = true
    locks = Math.max(0, locks - 1)

    if (locks === 0) {
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPaddingRight
    }
  }
}
