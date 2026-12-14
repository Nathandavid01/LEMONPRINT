import { useEffect } from "react"
import {
  checksReady,
  PrintBlocked,
  returnToSetup,
  selectedShot,
  setReady,
  startEvent,
  stationChecks,
} from "../domain/session"
import type { Copy } from "../i18n/strings"
import { PagePreview } from "./PagePreview"
import type { StationApi } from "./useStation"

export function VenueScreen({ station, t }: { station: StationApi; t: Copy }) {
  const { session, update, notice } = station
  const checks = stationChecks(session)
  const ready = checksReady(checks)
  const paperLabel = session.mode === "photo-only" ? t.photoOnly : t.fullPage
  const { link } = station

  // On the Pi station, camera and printer mark themselves once they answer. Paper stays a person's check.
  useEffect(() => {
    if (link.camera) update((current) => (current.cameraReady ? current : setReady(current, "camera", true)))
    if (link.printer) update((current) => (current.printerReady ? current : setReady(current, "printer", true)))
  }, [link.camera, link.printer, update])

  function toggle(which: "camera" | "printer" | "paper") {
    update((current) => {
      const checks = stationChecks(current)
      const on = which === "camera" ? checks.camera : which === "printer" ? checks.printer : checks.paperMode
      return setReady(current, which, !on)
    })
  }

  return (
    <div className="stage">
      <div className="page-wrap">
        <PagePreview template={session.template} offsetMm={session.offsetMm} shot={selectedShot(session)} interactive={false} />
        <p className="help">{paperLabel}</p>
      </div>
      <div className="controls">
        <button type="button" className="check" data-testid="check-camera" aria-pressed={checks.camera} onClick={() => toggle("camera")}>
          <strong>{t.camera}</strong>
          <em>{checks.camera ? t.ready : t.notReady}</em>
          <span>{link.camera ? t.canonFound : t.cameraHelp}</span>
        </button>
        <button type="button" className="check" data-testid="check-printer" aria-pressed={checks.printer} onClick={() => toggle("printer")}>
          <strong>{t.printer}</strong>
          <em>{checks.printer ? t.ready : t.notReady}</em>
          <span>{link.printer ? t.printerFound : t.printerHelp}</span>
        </button>
        <button type="button" className="check" data-testid="check-paper" aria-pressed={checks.paperMode} onClick={() => toggle("paper")}>
          <strong>{t.paper}</strong>
          <em>{checks.paperMode ? t.ready : t.notReady}</em>
          <span>{t.paperHelp} {paperLabel}.</span>
        </button>
        {!ready && <p className="help">{t.needChecks}</p>}
        {notice && <p className="notice" data-testid="notice">{notice}</p>}
        <button
          type="button"
          className="tap primary"
          data-testid="start-event"
          disabled={!ready}
          onClick={() => {
            try {
              const next = startEvent(session)
              update(() => next)
            } catch (error) {
              station.setNotice(error instanceof PrintBlocked ? t.needChecks : String(error))
            }
          }}
        >
          {t.startEvent}
        </button>
        <button type="button" className="tap" data-testid="back-setup" onClick={() => update(returnToSetup)}>
          {t.backSetup}
        </button>
      </div>
    </div>
  )
}
