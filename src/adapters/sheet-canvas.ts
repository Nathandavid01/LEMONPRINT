import { coverSource, toneLevel } from "../domain/frame"
import type { PrintPayload } from "../ports/printer"

/** 300 dpi keeps a Letter sheet near 8.4 MP, inside the iPad Safari canvas limit. */
export const SHEET_DPI = 300

function toPx(mm: number, dpi: number): number {
  return Math.round((mm / 25.4) * dpi)
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.decoding = "async"
  image.src = src
  await image.decode()
  return image
}

/**
 * Draws one sheet the way the preview shows it: white paper, the design in full-page mode,
 * and the photo covering its box in black and white. The station prints this image at true size.
 */
export async function renderSheet(payload: PrintPayload, dpi = SHEET_DPI): Promise<Blob> {
  const { page, placement } = payload
  const canvas = document.createElement("canvas")
  canvas.width = toPx(page.widthMm, dpi)
  canvas.height = toPx(page.heightMm, dpi)
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Could not draw the print sheet.")
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  if (payload.mode === "full-page" && payload.designUrl) {
    ctx.drawImage(await loadImage(payload.designUrl), 0, 0, canvas.width, canvas.height)
  }

  const photo = await loadImage(payload.imageUrl)
  const box = document.createElement("canvas")
  box.width = Math.max(1, toPx(placement.width, dpi))
  box.height = Math.max(1, toPx(placement.height, dpi))
  const boxCtx = box.getContext("2d")
  if (!boxCtx) throw new Error("Could not draw the photo.")
  const source = coverSource(
    { width: photo.naturalWidth, height: photo.naturalHeight },
    { width: placement.width, height: placement.height },
    payload.crop,
  )
  boxCtx.imageSmoothingQuality = "high"
  boxCtx.drawImage(photo, source.sx, source.sy, source.sw, source.sh, 0, 0, box.width, box.height)

  const pixels = boxCtx.getImageData(0, 0, box.width, box.height)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    const level = toneLevel(data[i], data[i + 1], data[i + 2], payload.brightness)
    data[i] = level
    data[i + 1] = level
    data[i + 2] = level
  }
  boxCtx.putImageData(pixels, 0, 0)
  ctx.drawImage(box, toPx(placement.x, dpi), toPx(placement.y, dpi))

  return new Promise((done, fail) => {
    canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("Could not save the print sheet."))), "image/jpeg", 0.92)
  })
}
