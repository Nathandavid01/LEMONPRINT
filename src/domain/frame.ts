import type { Crop, PageSize, PhotoBox, RectMm } from "./types"

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export const FULL_CROP: Crop = { x: 0, y: 0, width: 1, height: 1 }

export const MIN_BOX_MM = 20

export function placementOf(box: PhotoBox, offset: { dx: number; dy: number }): RectMm {
  return {
    x: box.x + offset.dx,
    y: box.y + offset.dy,
    width: box.width,
    height: box.height,
  }
}

export function placementInsidePage(placement: RectMm, page: PageSize): boolean {
  const slop = 0.01
  return (
    placement.width > 0 &&
    placement.height > 0 &&
    placement.x >= -slop &&
    placement.y >= -slop &&
    placement.x + placement.width <= page.widthMm + slop &&
    placement.y + placement.height <= page.heightMm + slop
  )
}

export function fitPhotoBox(box: PhotoBox, page: PageSize): PhotoBox {
  const width = clamp(box.width, MIN_BOX_MM, page.widthMm)
  const height = clamp(box.height, MIN_BOX_MM, page.heightMm)
  return {
    width,
    height,
    x: clamp(box.x, 0, page.widthMm - width),
    y: clamp(box.y, 0, page.heightMm - height),
  }
}

/** Closer crops toward the center. Wider opens back toward the full photo. */
export function zoomCrop(crop: Crop, closer: boolean): Crop {
  const factor = closer ? 0.8 : 1.25
  const width = clamp(crop.width * factor, 0.35, 1)
  const height = clamp(crop.height * factor, 0.35, 1)
  const cx = crop.x + crop.width / 2
  const cy = crop.y + crop.height / 2
  return {
    width,
    height,
    x: clamp(cx - width / 2, 0, 1 - width),
    y: clamp(cy - height / 2, 0, 1 - height),
  }
}

/** Shared by the on-screen preview and the print sheet so they cannot drift. */
export function cropFrame(crop: Crop): {
  widthPct: number
  heightPct: number
  leftPct: number
  topPct: number
} {
  const width = crop.width <= 0 ? 1 : crop.width
  const height = crop.height <= 0 ? 1 : crop.height
  return {
    widthPct: (1 / width) * 100,
    heightPct: (1 / height) * 100,
    leftPct: (-crop.x / width) * 100,
    topPct: (-crop.y / height) * 100,
  }
}

export function brightnessFilter(brightness: number): string {
  const stopped = clamp(brightness, -5, 5)
  const amount = 1 + stopped * 0.14
  return `grayscale(1) contrast(1.12) brightness(${amount.toFixed(3)})`
}
