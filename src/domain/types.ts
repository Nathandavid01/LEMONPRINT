export type PageSize = {
  widthMm: number
  heightMm: number
}

export type RectMm = {
  x: number
  y: number
  width: number
  height: number
}

export type PhotoBox = RectMm

/** 0–1 window inside the source photo. The frame never shows anything outside this. */
export type Crop = {
  x: number
  y: number
  width: number
  height: number
}

export type PrintMode = "photo-only" | "full-page"

export type Phase = "setup" | "venue" | "event"

export type Language = "es" | "en"

export type CameraKind = "phone" | "canon-ccapi" | "canon-usb" | "sample"

export type Shot = {
  id: string
  capturedAt: number
  treatment: "bw"
  brightness: number
  crop: Crop
  source: CameraKind
  imageRef: string
}

export type EventTemplate = {
  id: string
  name: string
  /** Blank Canva export. The app does not design the newspaper. */
  blankDesignRef: string | null
  page: PageSize
  photoBox: PhotoBox
}

export type JobKind = "test" | "guest"

export type PrintJob = {
  id: string
  eventId: string
  shotId: string
  printerId: string
  mode: PrintMode
  kind: JobKind
  copies: number
  reprint: boolean
  placement: RectMm
  createdAt: number
}

export type StationChecks = {
  camera: boolean
  printer: boolean
  paperMode: boolean
}

export type OperatorSession = {
  phase: Phase
  language: Language
  template: EventTemplate
  /** Printer nudge, separate from the photo box so each printer can be saved later. */
  offsetMm: { dx: number; dy: number }
  printerId: string
  cameraId: string
  cameraReady: boolean
  printerReady: boolean
  paperReady: boolean
  mode: PrintMode
  shots: Shot[]
  selectedShotId: string | null
  copies: number
  jobs: PrintJob[]
}
