import { createSession } from "../domain/session"
import type { OperatorSession } from "../domain/types"

/**
 * The browser store, or a memory stand-in when the browser refuses one (private modes,
 * embedded previews). The station still runs; the session just does not survive a reload.
 */
export function browserStore(): Pick<Storage, "getItem" | "setItem"> {
  try {
    const store = window.localStorage
    store.getItem(STORAGE_KEY)
    return store
  } catch {
    const memory = new Map<string, string>()
    return {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => void memory.set(key, value),
    }
  }
}

export const STORAGE_KEY = "lemon-print-station-v1"

const PHASES = new Set(["setup", "venue", "event"])
const LANGS = new Set(["es", "en"])
const MODES = new Set(["photo-only", "full-page"])

export function isSession(value: unknown): value is OperatorSession {
  if (!value || typeof value !== "object") return false
  const session = value as OperatorSession
  return (
    PHASES.has(session.phase) &&
    LANGS.has(session.language) &&
    MODES.has(session.mode) &&
    Array.isArray(session.jobs) &&
    Array.isArray(session.shots) &&
    !!session.template &&
    typeof session.template.id === "string" &&
    typeof session.template.name === "string" &&
    typeof session.template.photoBox?.width === "number" &&
    typeof session.offsetMm?.dx === "number"
  )
}

export function loadSession(store: Pick<Storage, "getItem">, fallback = createSession()): OperatorSession {
  const raw = store.getItem(STORAGE_KEY)
  if (!raw) return fallback
  try {
    const parsed: unknown = JSON.parse(raw)
    return isSession(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function payloads(session: OperatorSession): OperatorSession[] {
  const withoutShots: OperatorSession = { ...session, shots: [], selectedShotId: null }
  const withoutArt: OperatorSession = {
    ...withoutShots,
    template: { ...session.template, blankDesignRef: null },
  }
  return [session, withoutShots, withoutArt]
}

/** Keeps the counter if the design or the photos are too large for the browser store. */
export function saveSession(store: Pick<Storage, "setItem">, session: OperatorSession): void {
  for (const payload of payloads(session)) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(payload))
      return
    } catch {
      continue
    }
  }
}
