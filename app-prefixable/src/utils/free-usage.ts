export type FreeUsageMark = {
  markedAt: number
  resetAt?: number
}

const STORAGE_KEY = "opencode-free-usage-exhausted"
const MARK_MAX_AGE = 36 * 60 * 60 * 1000

const FREE_USAGE_PATTERNS = [
  /freeusagelimit/i,
  /free\s+usage\s+(limit\s+)?(reached|exceeded|used\s*up)/i,
  /free\s+tier\s+exceeded/i,
  /used\s+today.{0,3}s?\s+free\s+messages/i,
  /free\s+(model|message)\w*\s+(limit\s+)?(reached|exceeded|used\s*up)/i,
  /free[^\n]{0,120}opencode\.ai\/go/i,
]

export function freeUsageKey(providerID: string, modelID: string): string {
  return `${providerID}:${modelID}`
}

export function isFreeUsageLimitError(error: unknown): boolean {
  if (!error) return false
  const texts: string[] = []
  const collect = (value: unknown, depth = 0) => {
    if (depth > 5 || texts.length > 64) return
    if (typeof value === "string") {
      if (value) texts.push(value)
      return
    }
    if (!value || typeof value !== "object") return
    const obj = value as Record<string, unknown>
    for (const field of ["name", "type", "message", "responseBody", "statusText"]) {
      collect(obj[field], depth + 1)
    }
    for (const field of ["metadata", "data", "error", "cause"]) {
      collect(obj[field], depth + 1)
    }
  }
  collect(error)
  if (texts.length === 0) return false
  const blob = texts.join("\n")
  return FREE_USAGE_PATTERNS.some((pattern) => pattern.test(blob))
}

export function normalizeResetAt(next: number | undefined): number | undefined {
  if (typeof next !== "number" || !Number.isFinite(next) || next <= 0) return undefined
  return next < 1e12 ? Math.round(next * 1000) : Math.round(next)
}

function parseMarks(): Record<string, FreeUsageMark> | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return undefined
    return parsed as Record<string, FreeUsageMark>
  } catch {
    return undefined
  }
}

function prune(marks: Record<string, FreeUsageMark>, now: number): Record<string, FreeUsageMark> {
  const next: Record<string, FreeUsageMark> = {}
  for (const [key, mark] of Object.entries(marks)) {
    if (!mark || typeof mark.markedAt !== "number") continue
    if (typeof mark.resetAt === "number" && mark.resetAt > 0) {
      if (mark.resetAt > now) next[key] = mark
      continue
    }
    if (now - mark.markedAt < MARK_MAX_AGE) next[key] = mark
  }
  return next
}

function write(marks: Record<string, FreeUsageMark>): Record<string, FreeUsageMark> {
  try {
    if (Object.keys(marks).length === 0) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(marks))
  } catch { /* localStorage unavailable — marks are best-effort */ }
  return marks
}

export function readFreeUsageMarks(now = Date.now()): Record<string, FreeUsageMark> {
  const parsed = parseMarks()
  if (!parsed) return {}
  const pruned = prune(parsed, now)
  if (JSON.stringify(pruned) !== JSON.stringify(parsed)) write(pruned)
  return pruned
}

export function markFreeUsageExhausted(
  providerID: string,
  modelID: string,
  resetAt?: number,
  now = Date.now(),
): Record<string, FreeUsageMark> {
  const marks = readFreeUsageMarks(now)
  const reset = normalizeResetAt(resetAt)
  marks[freeUsageKey(providerID, modelID)] = { markedAt: now, resetAt: reset }
  return write(prune(marks, now))
}

export function clearFreeUsageMark(key: string): Record<string, FreeUsageMark> {
  const marks = readFreeUsageMarks()
  delete marks[key]
  return write(marks)
}
