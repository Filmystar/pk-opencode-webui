export const MOBILE_BREAKPOINT = 900
export const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 0.02}px)`
export const COARSE_POINTER_QUERY = "(hover: none), (pointer: coarse)"

export function matchesMobileWidth(width: number) {
  return width < MOBILE_BREAKPOINT
}
