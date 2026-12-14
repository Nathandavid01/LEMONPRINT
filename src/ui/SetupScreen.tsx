import { useEffect, useState } from "react"
import { readImageFile } from "../adapters/files"
import { practiceShots } from "../adapters/sample-shots"
import { exportList } from "../domain/counter"
import {
  A4_PAGE,
  addShot,
  goToVenue,
  LEGAL_PAGE,
  LETTER_PAGE,
  newEvent,
  nudgeOffset,
  photoLandsOnPage,
  PRINTER_PAGE_MAX,
  PRINTER_PAGE_MIN,
  PrintBlocked,
  renameEvent,
  selectedShot,
  setCopies,
  setDesign,
  setLanguage,
  setMode,
  setPage,
  setPhotoBox,
} from "../domain/session"
import type { PageSize } from "../domain/types"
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

function samePage(a: PageSize, b: PageSize): boolean {
  return Math.abs(a.widthMm - b.widthMm) < 0.05 && Math.abs(a.heightMm - b.heightMm) < 0.05
}

export function SetupScreen({ station, t }: { station: StationApi; t: Copy }) {
  const { session, update, commit, notice } = station
  const [confirmingNew, setConfirmingNew] = useState(false)
  const page = session.template.page
  const [widthDraft, setWidthDraft] = useState(String(page.widthMm))
  const [heightDraft, setHeightDraft] = useState(String(page.heightMm))
  const shot = selectedShot(session)
  const onPage = photoLandsOnPage(session)

  useEffect(() => {
    setWidthDraft(String(page.widthMm))
    setHeightDraft(String(page.heightMm))
  }, [page.widthMm, page.heightMm])

  function choosePage(next: PageSize) {
    try {
      const updated = setPage(session, next)
      if (updated !== session) update(() => updated)
    } catch (error) {
      station.setNotice(error instanceof PrintBlocked ? t.pageRejected : String(error))
      setWidthDraft(String(page.widthMm))
      setHeightDraft(String(page.heightMm))
    }
  }

  function applyDraft(event: React.FocusEvent<HTMLInputElement>) {
    const next = event.relatedTarget
    if (next instanceof HTMLElement && next.dataset.pageDraft === "true") return
    choosePage({ widthMm: Number(widthDraft), heightMm: Number(heightDraft) })
  }

  async function onDesign(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      station.setNotice(t.pngOnly)
      return
    }
    const imageRef = await readImageFile(file)
    update((current) => setDesign(current, imageRef))
  }

  function onTestPrint() {
    try {
      const result = dispatchPrint(session, Date.now(), station.printer)
      commit(result.session, `${t.printed} · ${result.job.copies}`)
      result.sent.catch((error: unknown) => station.setNotice(`${t.printFailed} ${error instanceof Error ? error.message : String(error)}`))
    } catch (error) {
      station.setNotice(error instanceof PrintBlocked ? t.chooseFirst : String(error))
    }
  }

  return (
    <div className="stage">
      <div className="page-wrap">
        <PagePreview
          template={session.template}
          offsetMm={session.offsetMm}
          shot={shot}
          interactive
          onBoxChange={(box) => update((current) => setPhotoBox(current, box))}
        />
        <p className="help">{t.boxHint}</p>
        {!session.template.blankDesignRef && <p className="help">{t.designMissing}</p>}
        {!onPage && <p className="warn">{t.outside}</p>}
      </div>
      <div className="controls">
        <label className="field">
          {t.eventName}
          <input
            data-testid="event-name"
            value={session.template.name}
            onChange={(event) => update((current) => renameEvent(current, event.target.value))}
          />
        </label>

        <div className="field">
          <span>{t.language}</span>
          <div className="row">
            <button type="button" className="tap" aria-pressed={session.language === "es"} onClick={() => update((current) => setLanguage(current, "es"))}>
              Español
            </button>
            <button type="button" className="tap" aria-pressed={session.language === "en"} onClick={() => update((current) => setLanguage(current, "en"))}>
              English
            </button>
          </div>
        </div>

        <div className="field">
          <span>{t.mode}</span>
          <div className="row">
            <button type="button" className="tap" data-testid="mode-photo" aria-pressed={session.mode === "photo-only"} onClick={() => update((current) => setMode(current, "photo-only"))}>
              {t.photoOnly}
            </button>
            <button type="button" className="tap" data-testid="mode-full" aria-pressed={session.mode === "full-page"} onClick={() => update((current) => setMode(current, "full-page"))}>
              {t.fullPage}
            </button>
          </div>
          <p className="help">{session.mode === "photo-only" ? t.photoOnlyHelp : t.fullPageHelp}</p>
        </div>

        <div className="field">
          <span>
            {t.pageSize} · {page.widthMm} × {page.heightMm} mm
          </span>
          <div className="row">
            <button type="button" className="tap" data-testid="page-letter" aria-pressed={samePage(page, LETTER_PAGE)} onClick={() => choosePage(LETTER_PAGE)}>
              {t.letter}
            </button>
            <button type="button" className="tap" data-testid="page-legal" aria-pressed={samePage(page, LEGAL_PAGE)} onClick={() => choosePage(LEGAL_PAGE)}>
              {t.legal}
            </button>
            <button type="button" className="tap" data-testid="page-a4" aria-pressed={samePage(page, A4_PAGE)} onClick={() => choosePage(A4_PAGE)}>
              {t.a4}
            </button>
          </div>
          <div className="row">
            <label className="field">
              {t.widthMm}
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                data-testid="page-width"
                data-page-draft="true"
                value={widthDraft}
                onChange={(event) => setWidthDraft(event.target.value)}
                onBlur={applyDraft}
              />
            </label>
            <label className="field">
              {t.heightMm}
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                data-testid="page-height"
                data-page-draft="true"
                value={heightDraft}
                onChange={(event) => setHeightDraft(event.target.value)}
                onBlur={applyDraft}
              />
            </label>
          </div>
          <p className="help">
            {t.pageHelp} {PRINTER_PAGE_MIN.widthMm} × {PRINTER_PAGE_MIN.heightMm} mm – {PRINTER_PAGE_MAX.widthMm} × {PRINTER_PAGE_MAX.heightMm} mm.
          </p>
        </div>

        <div className="row">
          <label className="tap file-tap">
            {t.loadDesign}
            <input className="hidden-file" type="file" accept="image/*" data-testid="design-file" onChange={(event) => void onDesign(event.target.files?.[0])} />
          </label>
          {session.template.blankDesignRef && (
            <button type="button" className="tap" onClick={() => update((current) => setDesign(current, null))}>
              {t.clearDesign}
            </button>
          )}
        </div>

        <button
          type="button"
          className="tap"
          data-testid="practice"
          onClick={() => {
            const shots = practiceShots(Date.now())
            update((current) => shots.reduce((next, item) => addShot(next, item), current))
          }}
        >
          {t.practice}
        </button>

        <div className="field">
          <span>
            {t.nudge} · {t.offsetAt} {session.offsetMm.dx} mm, {session.offsetMm.dy} mm
          </span>
          <div className="nudge-pad">
            <button type="button" className="tap" data-testid="nudge-up" onClick={() => update((current) => nudgeOffset(current, "up"))}>{t.up}</button>
            <div className="row">
              <button type="button" className="tap" data-testid="nudge-left" onClick={() => update((current) => nudgeOffset(current, "left"))}>{t.left}</button>
              <button type="button" className="tap" data-testid="nudge-right" onClick={() => update((current) => nudgeOffset(current, "right"))}>{t.right}</button>
            </div>
            <button type="button" className="tap" data-testid="nudge-down" onClick={() => update((current) => nudgeOffset(current, "down"))}>{t.down}</button>
          </div>
          <p className="help">{t.nudgeHelp}</p>
        </div>

        <div className="row">
          <button type="button" className="tap" data-testid="copies-minus" onClick={() => update((current) => setCopies(current, current.copies - 1))}>−</button>
          <div className="copies" data-testid="copies">{session.copies}</div>
          <button type="button" className="tap" data-testid="copies-plus" onClick={() => update((current) => setCopies(current, current.copies + 1))}>+</button>
        </div>

        <button type="button" className="tap" data-testid="test-print" disabled={!shot} onClick={onTestPrint}>
          {t.testPrint}
        </button>
        <p className="help">{t.testPrintHelp}</p>
        <p className="help">{station.link.station ? t.stationNote : t.browserNote}</p>
        {notice && <p className="notice" data-testid="notice">{notice}</p>}

        <button type="button" className="tap" data-testid="export" onClick={() => downloadList(session.template.name, exportList(session))}>
          {t.exportList}
        </button>

        {confirmingNew ? (
          <div className="row">
            <button type="button" className="tap" data-testid="confirm-new" onClick={() => { update((current) => newEvent(current, Date.now())); setConfirmingNew(false) }}>
              {t.confirmNew}
            </button>
            <button type="button" className="tap" onClick={() => setConfirmingNew(false)}>{t.cancel}</button>
          </div>
        ) : (
          <button type="button" className="tap" data-testid="new-event" onClick={() => setConfirmingNew(true)}>{t.newEvent}</button>
        )}

        <button type="button" className="tap primary" data-testid="to-venue" onClick={() => update(goToVenue)}>
          {t.toVenue}
        </button>
      </div>
    </div>
  )
}
