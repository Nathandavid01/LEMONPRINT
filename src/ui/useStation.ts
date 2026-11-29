import { useCallback, useEffect, useState } from "react"
import { loadSession, saveSession } from "../adapters/storage"
import type { OperatorSession } from "../domain/types"

export function useStation() {
  const [session, setSession] = useState<OperatorSession>(() => loadSession(localStorage))
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    saveSession(localStorage, session)
  }, [session])

  const update = useCallback((change: (current: OperatorSession) => OperatorSession) => {
    setNotice(null)
    setSession((current) => change(current))
  }, [])

  const commit = useCallback((next: OperatorSession, nextNotice: string | null) => {
    setSession(next)
    setNotice(nextNotice)
  }, [])

  return { session, update, commit, notice, setNotice }
}

export type StationApi = ReturnType<typeof useStation>
