import { useCallback, useEffect, useState } from "react"
import { browserPrinter } from "../adapters/browser-printer"
import { NO_STATION, readHealth, type StationHealth, watchStationShots } from "../adapters/station-link"
import { stationPrinter } from "../adapters/station-printer"
import { browserStore, loadSession, saveSession } from "../adapters/storage"
import { addShot, createShot } from "../domain/session"
import type { OperatorSession } from "../domain/types"

const HEALTH_EVERY_MS = 4000

const store = browserStore()

export function useStation() {
  const [session, setSession] = useState<OperatorSession>(() => loadSession(store))
  const [notice, setNotice] = useState<string | null>(null)
  const [link, setLink] = useState<StationHealth>(NO_STATION)

  useEffect(() => {
    saveSession(store, session)
  }, [session])

  // Camera and printer status from the Pi, refreshed while the app is open.
  useEffect(() => {
    let live = true
    const check = () => void readHealth().then((health) => live && setLink(health))
    check()
    const timer = window.setInterval(check, HEALTH_EVERY_MS)
    return () => {
      live = false
      window.clearInterval(timer)
    }
  }, [])

  // Each Canon shot lands in the frame on its own. Retake or print is the operator's call.
  useEffect(() => {
    if (!link.station) return
    return watchStationShots((incoming) => {
      setSession((current) =>
        current.shots.some((item) => item.id === incoming.id)
          ? current
          : addShot(current, createShot(incoming)),
      )
    })
  }, [link.station])

  const update = useCallback((change: (current: OperatorSession) => OperatorSession) => {
    setNotice(null)
    setSession((current) => change(current))
  }, [])

  const commit = useCallback((next: OperatorSession, nextNotice: string | null) => {
    setSession(next)
    setNotice(nextNotice)
  }, [])

  const printer = link.station ? stationPrinter : browserPrinter

  return { session, update, commit, notice, setNotice, link, printer }
}

export type StationApi = ReturnType<typeof useStation>
