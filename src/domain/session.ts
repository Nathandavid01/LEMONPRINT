import { clamp, fitPhotoBox, FULL_CROP, placementInsidePage, placementOf, zoomCrop } from "./frame"
import type {
  CameraKind,
  Crop,
  JobKind,
  Language,
  OperatorSession,
  PageSize,
  PhotoBox,
  PrintJob,
  PrintMode,
  Shot,
  StationChecks,
} from "./types"

export class EventModeLocked extends Error {
  constructor() {
    super("Event mode is locked.")
    this.name = "EventModeLocked"
  }
}

export class PrintBlocked extends Error {
  constructor(message: string) {
    super(message)
    this.name = "PrintBlocked"
  }
}

export const COPY_MIN = 1
export const COPY_MAX = 20
export const BRIGHTNESS_MIN = -5
export const BRIGHTNESS_MAX = 5
export const NUDGE_STEP_MM = 1
export const OFFSET_LIMIT_MM = 40
export const STRIP_LIMIT = 12

/** Feed window of the station printer named in the spec, the HP Smart Tank 5100. */
export const PRINTER_PAGE_MIN: PageSize = { widthMm: 88.9, heightMm: 127 }
export const PRINTER_PAGE_MAX: PageSize = { widthMm: 215.9, heightMm: 355.6 }

export const LETTER_PAGE: PageSize = { widthMm: 215.9, heightMm: 279.4 }
export const LEGAL_PAGE: PageSize = { widthMm: 215.9, heightMm: 355.6 }
export const A4_PAGE: PageSize = { widthMm: 210, heightMm: 297 }

export function createSession(): OperatorSession {
  return {
    phase: "setup",
    language: "es",
    template: {
      id: "event-1",
      name: "Nuevo evento",
      blankDesignRef: null,
      page: { ...LETTER_PAGE },
      photoBox: { x: 18, y: 48, width: 180, height: 115 },
    },
    offsetMm: { dx: 0, dy: 0 },
    printerId: "browser",
    cameraId: "phone",
    cameraReady: false,
    printerReady: false,
    paperReady: false,
    mode: "photo-only",
    shots: [],
    selectedShotId: null,
    copies: 1,
    jobs: [],
  }
}

export function createShot(input: {
  id: string
  capturedAt: number
  imageRef: string
  source: CameraKind
  crop?: Crop
}): Shot {
  return {
    id: input.id,
    capturedAt: input.capturedAt,
    imageRef: input.imageRef,
    source: input.source,
    treatment: "bw",
    brightness: 0,
    crop: input.crop ?? { ...FULL_CROP },
  }
}

function assertUnlocked(session: OperatorSession) {
  if (session.phase === "event") throw new EventModeLocked()
}

export function selectedShot(session: OperatorSession): Shot | null {
  return session.shots.find((shot) => shot.id === session.selectedShotId) ?? null
}

export function stationChecks(session: OperatorSession): StationChecks {
  return {
    camera: session.cameraReady,
    printer: session.printerReady,
    paperMode: session.paperReady,
  }
}

export function checksReady(checks: StationChecks): boolean {
  return checks.camera && checks.printer && checks.paperMode
}

export function photoLandsOnPage(session: OperatorSession): boolean {
  return placementInsidePage(
    placementOf(session.template.photoBox, session.offsetMm),
    session.template.page,
  )
}

export function goToVenue(session: OperatorSession): OperatorSession {
  assertUnlocked(session)
  if (session.phase === "venue") return session
  return { ...session, phase: "venue" }
}

export function startEvent(session: OperatorSession): OperatorSession {
  if (session.phase === "event") return session
  if (session.phase !== "venue") {
    throw new PrintBlocked("Confirm the station checks before starting the event.")
  }
  if (!checksReady(stationChecks(session))) {
    throw new PrintBlocked("Camera, printer, and paper are not all ready.")
  }
  return { ...session, phase: "event" }
}

export function returnToSetup(session: OperatorSession): OperatorSession {
  if (session.phase === "setup") return session
  return { ...session, phase: "setup" }
}

export function newEvent(session: OperatorSession, now: number): OperatorSession {
  assertUnlocked(session)
  const fresh = createSession()
  return {
    ...fresh,
    language: session.language,
    mode: session.mode,
    template: {
      ...session.template,
      id: `event-${now}`,
    },
  }
}

export function renameEvent(session: OperatorSession, name: string): OperatorSession {
  assertUnlocked(session)
  return { ...session, template: { ...session.template, name: name.slice(0, 80) } }
}

export function setDesign(session: OperatorSession, blankDesignRef: string | null): OperatorSession {
  assertUnlocked(session)
  return { ...session, template: { ...session.template, blankDesignRef } }
}

export function setPhotoBox(session: OperatorSession, box: PhotoBox): OperatorSession {
  assertUnlocked(session)
  return {
    ...session,
    template: {
      ...session.template,
      photoBox: fitPhotoBox(box, session.template.page),
    },
  }
}

function roundMm(value: number): number {
  return Math.round(value * 10) / 10
}

function samePage(a: PageSize, b: PageSize): boolean {
  return Math.abs(a.widthMm - b.widthMm) < 0.05 && Math.abs(a.heightMm - b.heightMm) < 0.05
}

export function pageFitsPrinter(page: PageSize): boolean {
  return (
    Number.isFinite(page.widthMm) &&
    Number.isFinite(page.heightMm) &&
    page.widthMm >= PRINTER_PAGE_MIN.widthMm - 0.05 &&
    page.heightMm >= PRINTER_PAGE_MIN.heightMm - 0.05 &&
    page.widthMm <= PRINTER_PAGE_MAX.widthMm + 0.05 &&
    page.heightMm <= PRINTER_PAGE_MAX.heightMm + 0.05
  )
}

/** Letter until a design says otherwise. A new size refits the hole and clears the paper check. */
export function setPage(session: OperatorSession, page: PageSize): OperatorSession {
  assertUnlocked(session)
  const next = { widthMm: roundMm(page.widthMm), heightMm: roundMm(page.heightMm) }
  if (!pageFitsPrinter(next)) {
    throw new PrintBlocked("That page does not fit the station printer.")
  }
  if (samePage(session.template.page, next)) return session
  return {
    ...session,
    paperReady: false,
    template: {
      ...session.template,
      page: next,
      photoBox: fitPhotoBox(session.template.photoBox, next),
    },
  }
}

export function nudgeOffset(
  session: OperatorSession,
  direction: "left" | "right" | "up" | "down",
): OperatorSession {
  assertUnlocked(session)
  const step = NUDGE_STEP_MM
  const delta = {
    left: { dx: -step, dy: 0 },
    right: { dx: step, dy: 0 },
    up: { dx: 0, dy: -step },
    down: { dx: 0, dy: step },
  }[direction]
  return {
    ...session,
    offsetMm: {
      dx: clamp(session.offsetMm.dx + delta.dx, -OFFSET_LIMIT_MM, OFFSET_LIMIT_MM),
      dy: clamp(session.offsetMm.dy + delta.dy, -OFFSET_LIMIT_MM, OFFSET_LIMIT_MM),
    },
  }
}

export function setMode(session: OperatorSession, mode: PrintMode): OperatorSession {
  assertUnlocked(session)
  if (session.mode === mode) return session
  // The loaded paper no longer matches. The venue check has to be given again.
  return { ...session, mode, paperReady: false }
}

export function setLanguage(session: OperatorSession, language: Language): OperatorSession {
  assertUnlocked(session)
  return { ...session, language }
}

export function setReady(
  session: OperatorSession,
  which: "camera" | "printer" | "paper",
  ready: boolean,
): OperatorSession {
  assertUnlocked(session)
  if (which === "camera") return { ...session, cameraReady: ready }
  if (which === "printer") return { ...session, printerReady: ready }
  return { ...session, paperReady: ready }
}

export function addShot(session: OperatorSession, shot: Shot): OperatorSession {
  const next: Shot = {
    ...shot,
    treatment: "bw",
    brightness: clamp(shot.brightness, BRIGHTNESS_MIN, BRIGHTNESS_MAX),
    crop: shot.crop ?? { ...FULL_CROP },
  }
  const shots = [next, ...session.shots.filter((item) => item.id !== next.id)].slice(0, STRIP_LIMIT)
  // A new photo starts at one copy so the previous guest's count cannot reprint by habit.
  return { ...session, shots, selectedShotId: next.id, copies: 1 }
}

/**
 * Retake: the operator turns a photo down. It leaves the strip and the newest one left is selected.
 * Allowed in event mode. Jobs already printed from it stay on the counter.
 */
export function discardShot(session: OperatorSession, shotId: string): OperatorSession {
  if (!session.shots.some((shot) => shot.id === shotId)) {
    throw new PrintBlocked("That photo is not on the strip.")
  }
  const shots = session.shots.filter((shot) => shot.id !== shotId)
  const selectedShotId =
    session.selectedShotId === shotId ? (shots[0]?.id ?? null) : session.selectedShotId
  return { ...session, shots, selectedShotId, copies: 1 }
}

export function selectShot(session: OperatorSession, shotId: string): OperatorSession {
  if (!session.shots.some((shot) => shot.id === shotId)) {
    throw new PrintBlocked("That photo is not on the strip.")
  }
  return { ...session, selectedShotId: shotId, copies: 1 }
}

function replaceSelected(session: OperatorSession, edit: (shot: Shot) => Shot): OperatorSession {
  const shot = selectedShot(session)
  if (!shot) throw new PrintBlocked("Choose a photo first.")
  const next = edit(shot)
  return {
    ...session,
    shots: session.shots.map((item) => (item.id === shot.id ? next : item)),
  }
}

export function changeBrightness(session: OperatorSession, delta: number): OperatorSession {
  return replaceSelected(session, (shot) => ({
    ...shot,
    brightness: clamp(shot.brightness + delta, BRIGHTNESS_MIN, BRIGHTNESS_MAX),
  }))
}

export function changeZoom(session: OperatorSession, closer: boolean): OperatorSession {
  return replaceSelected(session, (shot) => ({
    ...shot,
    crop: zoomCrop(shot.crop, closer),
  }))
}

export function setCopies(session: OperatorSession, copies: number): OperatorSession {
  return { ...session, copies: clamp(Math.round(copies), COPY_MIN, COPY_MAX) }
}

export function printSelected(
  session: OperatorSession,
  now: number,
): { session: OperatorSession; job: PrintJob } {
  const shot = selectedShot(session)
  if (!shot) throw new PrintBlocked("Choose a photo first.")
  const kind: JobKind = session.phase === "event" ? "guest" : "test"
  const reprint =
    kind === "guest" && session.jobs.some((job) => job.kind === "guest" && job.shotId === shot.id)
  const job: PrintJob = {
    id: `job-${now}-${session.jobs.length}`,
    eventId: session.template.id,
    shotId: shot.id,
    printerId: session.printerId,
    mode: session.mode,
    kind,
    copies: session.copies,
    reprint,
    placement: placementOf(session.template.photoBox, session.offsetMm),
    createdAt: now,
  }
  return { session: { ...session, jobs: [...session.jobs, job] }, job }
}
