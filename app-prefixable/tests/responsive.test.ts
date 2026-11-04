import { describe, expect, test } from "bun:test"
import {
  MOBILE_BREAKPOINT,
  MOBILE_QUERY,
  matchesMobileWidth,
} from "../src/utils/responsive"

describe("responsive breakpoints", () => {
  test("uses a 900px breakpoint", () => {
    expect(MOBILE_BREAKPOINT).toBe(900)
    expect(MOBILE_QUERY).toBe("(max-width: 899.98px)")
  })

  test("treats widths below 900 as mobile", () => {
    expect(matchesMobileWidth(320)).toBe(true)
    expect(matchesMobileWidth(390)).toBe(true)
    expect(matchesMobileWidth(768)).toBe(true)
    expect(matchesMobileWidth(899)).toBe(true)
  })

  test("keeps 900 and wider on the desktop layout", () => {
    expect(matchesMobileWidth(900)).toBe(false)
    expect(matchesMobileWidth(1024)).toBe(false)
    expect(matchesMobileWidth(1440)).toBe(false)
  })
})
