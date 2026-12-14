// Pure helpers for the station server. No camera, no printer, no network.

const MM_TO_PT = 72 / 25.4

/** Photo files the camera drops into the shots folder. RAW files are ignored. */
export function isPhotoName(name) {
  return /^[\w.-]+\.(jpe?g)$/i.test(name)
}

/** A shot URL may only name a file directly inside the shots folder. */
export function safeShotName(name) {
  if (typeof name !== "string") return null
  const decoded = decodeURIComponent(name)
  return isPhotoName(decoded) ? decoded : null
}

/** Width, height, and color components from a JPEG's frame header. */
export function jpegSize(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) throw new Error("Not a JPEG.")
  let at = 2
  while (at + 9 < buffer.length) {
    if (buffer[at] !== 0xff) throw new Error("Broken JPEG.")
    const marker = buffer[at + 1]
    if (marker === 0xff) {
      at += 1
      continue
    }
    const length = buffer.readUInt16BE(at + 2)
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    if (isFrame) {
      return {
        height: buffer.readUInt16BE(at + 5),
        width: buffer.readUInt16BE(at + 7),
        components: buffer[at + 9],
      }
    }
    at += 2 + length
  }
  throw new Error("JPEG has no size.")
}

/**
 * One PDF page of the exact paper size with the sheet image filling it edge to edge.
 * Printing a PDF with print-scaling=none keeps the photo where the preview put it.
 */
export function pdfFromJpeg(jpeg, page) {
  const { width, height, components } = jpegSize(jpeg)
  const colorSpace = components === 1 ? "/DeviceGray" : components === 4 ? "/DeviceCMYK" : "/DeviceRGB"
  const w = (page.widthMm * MM_TO_PT).toFixed(2)
  const h = (page.heightMm * MM_TO_PT).toFixed(2)
  const content = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`

  const parts = []
  const offsets = []
  let length = 0
  const push = (chunk) => {
    const buf = typeof chunk === "string" ? Buffer.from(chunk, "latin1") : chunk
    parts.push(buf)
    length += buf.length
  }
  const object = (n, body) => {
    offsets[n] = length
    push(`${n} 0 obj\n`)
    for (const piece of body) push(piece)
    push("\nendobj\n")
  }

  push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
  object(1, ["<< /Type /Catalog /Pages 2 0 R >>"])
  object(2, ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"])
  object(3, [
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  ])
  object(4, [
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace ${colorSpace} /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    "\nendstream",
  ])
  object(5, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`])

  const xrefAt = length
  push(`xref\n0 6\n0000000000 65535 f \n`)
  for (let n = 1; n <= 5; n += 1) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`)
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`)
  return Buffer.concat(parts)
}

/** Copies and page come from the browser, so they are checked again here. */
export function printRequest(query) {
  const copies = Math.round(Number(query.get("copies")))
  const widthMm = Number(query.get("w"))
  const heightMm = Number(query.get("h"))
  if (!Number.isFinite(copies) || copies < 1 || copies > 20) throw new Error("Copies must be 1 to 20.")
  if (!(widthMm >= 88.9 && widthMm <= 215.9 && heightMm >= 127 && heightMm <= 355.6)) {
    throw new Error("Page does not fit the station printer.")
  }
  return { copies, page: { widthMm, heightMm } }
}

export function lpArgs({ printer, copies, page, file }) {
  return [
    "-d", printer,
    "-n", String(copies),
    "-o", `media=Custom.${page.widthMm}x${page.heightMm}mm`,
    "-o", "print-scaling=none",
    "-o", "print-color-mode=monochrome",
    file,
  ]
}

/** lpstat -p output for one queue. A disabled or missing queue is not ready. */
export function printerReadyFrom(lpstatOutput, printer) {
  const line = lpstatOutput.split("\n").find((row) => row.startsWith(`printer ${printer} `))
  return !!line && !/disabled/i.test(line)
}
