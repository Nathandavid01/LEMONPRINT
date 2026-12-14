import type { CameraKind, Shot } from "../domain/types"

/**
 * Where a photo comes from.
 * The phone path is live: the event screen turns a file or a camera roll pick into a Shot.
 * The Canon path is live on the Pi station: gphoto2 holds the camera on USB, and
 * `adapters/station-link.ts` turns each new file into a "canon-usb" shot for addShot.
 * That works for the T6, which Canon CCAPI does not cover. CCAPI stays unbuilt.
 */
export type CameraSource = {
  id: string
  kind: CameraKind
  label: string
}

export type IncomingShot = Pick<Shot, "imageRef" | "capturedAt" | "source">
