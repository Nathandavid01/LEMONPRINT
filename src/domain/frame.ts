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

const CONTRAST = 1.12
const BRIGHTNESS_STEP = 0.14

function brightnessAmount(brightness: number): number {
  return 1 + clamp(brightness, -5, 5) * BRIGHTNESS_STEP
}

export function brightnessFilter(brightness: number): string {
  return `grayscale(1) contrast(${CONTRAST}) brightness(${brightnessAmount(brightness).toFixed(3)})`
}

/**
 * The same tone as `brightnessFilter`, for one pixel, 0–255 in and out.
 * The station printer draws on a canvas, and canvas filters are not reliable on iPad Safari.
 */
export function toneLevel(r: number, g: number, b: number, brightness: number): number {
  const gray = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  const contrasted = clamp((gray - 0.5) * CONTRAST + 0.5, 0, 1)
  return Math.round(clamp(contrasted * brightnessAmount(brightness), 0, 1) * 255)
}

/**
 * The part of the photo that lands in the box, in photo pixels.
 * The photo first covers the box without stretching, then the crop window cuts inside that.
 * The preview gets the same result from `object-fit: cover` plus `cropFrame`.
 */
export function coverSource(
  photo: { width: number; height: number },
  box: { width: number; height: number },
  crop: Crop,
): { sx: number; sy: number; sw: number; sh: number } {
  const photoAspect = photo.width / photo.height
  const boxAspect = box.width / box.height
  const coverW = photoAspect > boxAspect ? photo.height * boxAspect : photo.width
  const coverH = photoAspect > boxAspect ? photo.height : photo.width / boxAspect
  const coverX = (photo.width - coverW) / 2
  const coverY = (photo.height - coverH) / 2
  return {
    sx: coverX + crop.x * coverW,
    sy: coverY + crop.y * coverH,
    sw: crop.width * coverW,
    sh: crop.height * coverH,
  }
}
