import type { CameraKind, Shot } from "../domain/types"

/**
 * Where a photo comes from.
 * The phone path is live: the event screen turns a file or a camera roll pick into a Shot.
 * Canon CCAPI (Wi-Fi, EOS R100, needs Canon's developer program) and USB are the other
 * kinds. Either one should call addShot and leave the strip, the taps, and the print path alone.
 * The T6 is not a CCAPI camera.
 */
export type CameraSource = {
  id: string
  kind: CameraKind
  label: string
}

export type IncomingShot = Pick<Shot, "imageRef" | "capturedAt" | "source">
