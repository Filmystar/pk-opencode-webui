import { describe, expect, test } from "bun:test"
import {
  clearFreeUsageMark,
  freeUsageKey,
  isFreeUsageLimitError,
  markFreeUsageExhausted,
  normalizeResetAt,
  readFreeUsageMarks,
} from "../src/utils/free-usage"

const zenError = {
  name: "APIError",
  data: {
    message:
      "Free usage limit reached. Free models work in OpenCode (https://opencode.ai); subscribe to OpenCode Go to keep going: https://opencode.ai/go",
    statusCode: 429,
    isRetryable: false,
    responseBody: '{"type":"error","error":{"type":"FreeUsageLimitError","message":"Free usage limit reached. Subscribe to OpenCode Go to keep going: https://opencode.ai/go"}}',
  },
}

describe("free usage detection", () => {
  test("detects Zen APIError bodies", () => {
    expect(isFreeUsageLimitError(zenError)).toBe(true)
  })

  test("detects plain message strings", () => {
    expect(isFreeUsageLimitError("Free usage exceeded, subscribe to Go")).toBe(true)
    expect(isFreeUsageLimitError("Free usage exceeded, subscribe to Go - retrying in 28366s - attempt #1")).toBe(true)
    expect(isFreeUsageLimitError("free tier exceeded, subscribe to go [16h 50min]")).toBe(true)
    expect(isFreeUsageLimitError("You've used today's free messages")).toBe(true)
  })

  test("detects nested type field with FreeUsageLimitError", () => {
    expect(isFreeUsageLimitError({ type: "FreeUsageLimitError" })).toBe(true)
    expect(isFreeUsageLimitError({ error: { type: "FreeUsageLimitError" } })).toBe(true)
  })

  test("ignores unrelated errors", () => {
    expect(isFreeUsageLimitError("Aborted")).toBe(false)
    expect(isFreeUsageLimitError({ name: "MessageAbortedError", data: { message: "Aborted" } })).toBe(false)
    expect(isFreeUsageLimitError({ name: "ContextOverflowError", data: { message: "prompt is too long" } })).toBe(false)
    expect(isFreeUsageLimitError(undefined)).toBe(false)
    expect(isFreeUsageLimitError({})).toBe(false)
  })

  test("normalizes reset timestamps in seconds or ms", () => {
    expect(normalizeResetAt(1_793_795_600)).toBe(1_793_795_600_000)
    expect(normalizeResetAt(1_793_795_600_000)).toBe(1_793_795_600_000)
    expect(normalizeResetAt(undefined)).toBeUndefined()
    expect(normalizeResetAt(Number.NaN)).toBeUndefined()
  })

  test("storage helpers degrade gracefully without localStorage", () => {
    expect(() => readFreeUsageMarks()).not.toThrow()
    expect(() => markFreeUsageExhausted("opencode", "deepseek-v4.1-flash-free", 1_793_795_600_000)).not.toThrow()
    expect(() => clearFreeUsageMark(freeUsageKey("opencode", "deepseek-v4.1-flash-free"))).not.toThrow()
  })
})
