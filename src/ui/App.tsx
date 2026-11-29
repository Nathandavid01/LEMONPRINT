import { useEffect } from "react"
import { summarize } from "../domain/counter"
import { strings } from "../i18n/strings"
import { EventScreen } from "./EventScreen"
import { SetupScreen } from "./SetupScreen"
import { useStation } from "./useStation"
import { VenueScreen } from "./VenueScreen"

const phaseLabel = {
  setup: "phaseSetup",
  venue: "phaseVenue",
  event: "phaseEvent",
} as const

export function App() {
  const station = useStation()
  const { session } = station
  const t = strings[session.language]
  const summary = summarize(session.jobs)

  useEffect(() => {
    document.documentElement.lang = session.language
  }, [session.language])

  return (
    <div className="app">
      <header className="top">
        <div className="mark">
          <img className="seal" src="/brand/seal.png" alt="" />
          <span>Lemon Print</span>
        </div>
        <div className="event-name">{session.template.name || t.appName}</div>
        <div className="units" data-testid="units">
          <strong>{summary.billableUnits}</strong> {t.units}
        </div>
        <div className="phase" data-testid="phase">{t[phaseLabel[session.phase]]}</div>
      </header>
      {session.phase === "setup" && <SetupScreen station={station} t={t} />}
      {session.phase === "venue" && <VenueScreen station={station} t={t} />}
      {session.phase === "event" && <EventScreen station={station} t={t} />}
    </div>
  )
}
