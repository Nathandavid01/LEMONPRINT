import { useState } from "react"
import { readImageFile } from "../adapters/files"
import { exportList, summarize } from "../domain/counter"
import {
  addShot,
  changeBrightness,
  changeZoom,
  createShot,
  discardShot,
  PrintBlocked,
  returnToSetup,
  selectShot,
  selectedShot,
  setCopies,
} from "../domain/session"
import type { Copy } from "../i18n/strings"
import { dispatchPrint } from "./print-current"
import { PagePreview } from "./PagePreview"
import type { StationApi } from "./useStation"

function downloadList(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }))
  const link = document.createElement("a")
  link.href = url
  link.download = `${name || "lemon"}-prints.txt`
  link.click()
  URL.revokeObjectURL(url)
}

export function EventScreen({ station, t }: { station: StationApi; t: Copy }) {
  const { session, update, commit, notice } = station
  const [confirmingExit, setConfirmingExit] = useState(false)
  const shot = selectedShot(session)
  const summary = summarize(session.jobs)

  async function onPhoto(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return
    const imageRef = await readImageFile(file)
    update((current) =>
      addShot(
        current,
        createShot({
          id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          capturedAt: Date.now(),
          imageRef,
          source: "phone",
        }),
      ),
    )
  }

  function onPrint() {
    try {
      const result = dispatchPrint(session, Date.now(), station.printer)
      const label = result.job.reprint ? t.reprintSent : `${t.printed} · ${result.job.copies}`
      commit(result.session, label)
      result.sent.catch((error: unknown) => station.setNotice(`${t.printFailed} ${error instanceof Error ? error.message : String(error)}`))
    } catch (error) {
      station.setNotice(error instanceof PrintBlocked ? t.chooseFirst : String(error))
    }
  }

  return (
    <div className="stage">
      <div className="page-wrap">
        <PagePreview template={session.template} offsetMm={session.offsetMm} shot={shot} interactive={false} />
        <p className="help">{t.lockedNote}</p>
      </div>
      <div className="controls">
        <div className="strip" data-testid="shot-strip">
          {session.shots.map((item) => (
            <button
              type="button"
              key={item.id}
              className="shot"
              data-testid={`shot-${item.id}`}
              aria-pressed={item.id === session.selectedShotId}
              onClick={() => update((current) => selectShot(current, item.id))}
            >
              <img alt="" src={item.imageRef} style={{ filter: "grayscale(1)" }} />
            </button>
          ))}
        </div>
        {session.shots.length === 0 && <p className="help">{t.noShots}</p>}

        {station.link.camera && <p className="help" data-testid="canon-live">{t.canonLive}</p>}

        <label className="tap file-tap">
          {t.takePhoto}
          <input className="hidden-file" type="file" accept="image/*" capture="environment" data-testid="camera-file" onChange={(event) => void onPhoto(event.target.files?.[0])} />
        </label>

        <div className="adjusts">
          <button type="button" className="tap" data-testid="darker" disabled={!shot} onClick={() => update((current) => changeBrightness(current, -1))}>{t.darker}</button>
          <button type="button" className="tap" data-testid="brighter" disabled={!shot} onClick={() => update((current) => changeBrightness(current, 1))}>{t.brighter}</button>
          <button type="button" className="tap" data-testid="wider" disabled={!shot} onClick={() => update((current) => changeZoom(current, false))}>{t.wider}</button>
          <button type="button" className="tap" data-testid="closer" disabled={!shot} onClick={() => update((current) => changeZoom(current, true))}>{t.closer}</button>
        </div>

        <div className="print-dock">
          <div className="field">
            <span>{t.copies}</span>
            <div className="row">
              <button type="button" className="tap" data-testid="copies-minus" onClick={() => update((current) => setCopies(current, current.copies - 1))}>−</button>
              <div className="copies" data-testid="copies">{session.copies}</div>
              <button type="button" className="tap" data-testid="copies-plus" onClick={() => update((current) => setCopies(current, current.copies + 1))}>+</button>
            </div>
            <p className="help">{t.oneEach}</p>
          </div>
          <div className="row decide">
            <button type="button" className="tap retake" data-testid="retake" disabled={!shot} onClick={() => shot && update((current) => discardShot(current, shot.id))}>
              {t.retake}
            </button>
            <button type="button" className="tap primary" data-testid="print" disabled={!shot} onClick={onPrint}>
              {t.print}
            </button>
          </div>
          {notice && <p className="notice" data-testid="notice">{notice}</p>}
          <p className="tally" data-testid="tally">
            {summary.billableUnits} {t.units} · {summary.reprintCopies} {t.reprints} · {summary.testSheets} {t.tests}
          </p>
        </div>
        <div className="dock-spacer" />

        <button type="button" className="tap" data-testid="export" onClick={() => downloadList(session.template.name, exportList(session))}>
          {t.exportList}
        </button>

        {confirmingExit ? (
          <div className="row">
            <button type="button" className="tap" data-testid="confirm-end" onClick={() => update(returnToSetup)}>{t.confirmEnd}</button>
            <button type="button" className="tap" onClick={() => setConfirmingExit(false)}>{t.cancel}</button>
          </div>
        ) : (
          <button type="button" className="tap" data-testid="end-event" onClick={() => setConfirmingExit(true)}>{t.endEvent}</button>
        )}
      </div>
    </div>
  )
}
