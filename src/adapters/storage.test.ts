import { describe, expect, it } from "vitest"
import { addShot, createSession, createShot } from "../domain/session"
import { loadSession, saveSession, STORAGE_KEY } from "./storage"

function memoryStore() {
  const values = new Map<string, string>()
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
  }
}

describe("station storage", () => {
  it("round-trips the session that holds the counter", () => {
    const store = memoryStore()
    const session = addShot(
      createSession(),
      createShot({ id: "a", capturedAt: 1, imageRef: "a", source: "phone" }),
    )
    saveSession(store, session)
    expect(loadSession(store).selectedShotId).toBe("a")
  })

  it("falls back when the saved value is corrupt", () => {
    const store = memoryStore()
    store.setItem(STORAGE_KEY, "{not json")
    expect(loadSession(store).template.name).toBe("Nuevo evento")
    store.setItem(STORAGE_KEY, JSON.stringify({ phase: "nope" }))
    expect(loadSession(store).phase).toBe("setup")
  })

  it("drops photos when the store refuses the full session, and keeps the jobs", () => {
    const values = new Map<string, string>()
    const store = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (value.includes("huge-photo")) throw new Error("QuotaExceededError")
        values.set(key, value)
      },
    }
    const session = addShot(
      createSession(),
      createShot({ id: "a", capturedAt: 1, imageRef: "huge-photo", source: "phone" }),
    )
    const withJob = { ...session, jobs: session.jobs }
    saveSession(store, {
      ...withJob,
      jobs: [
        {
          id: "job-1",
          eventId: withJob.template.id,
          shotId: "a",
          printerId: "browser",
          mode: "photo-only",
          kind: "guest",
          copies: 2,
          reprint: false,
          placement: { ...withJob.template.photoBox },
          createdAt: 1,
        },
      ],
    })
    const loaded = loadSession(store)
    expect(loaded.shots).toEqual([])
    expect(loaded.jobs).toHaveLength(1)
    expect(loaded.jobs[0].copies).toBe(2)
  })
})
