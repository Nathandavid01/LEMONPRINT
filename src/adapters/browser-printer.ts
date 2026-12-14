import { brightnessFilter, cropFrame } from "../domain/frame"
import type { PrintPayload, StationPrinter } from "../ports/printer"

function sheetHtml(payload: PrintPayload): string {
  const { page, placement } = payload
  const frame = cropFrame(payload.crop)
  const filter = brightnessFilter(payload.brightness)
  const left = (placement.x / page.widthMm) * 100
  const top = (placement.y / page.heightMm) * 100
  const width = (placement.width / page.widthMm) * 100
  const height = (placement.height / page.heightMm) * 100
  const design =
    payload.mode === "full-page" && payload.designUrl
      ? `<img class="design" alt="" src="${payload.designUrl}" />`
      : ""
  const photo = `
    <div class="photo" style="left:${left}%;top:${top}%;width:${width}%;height:${height}%">
      <img alt="" src="${payload.imageUrl}" style="width:${frame.widthPct}%;height:${frame.heightPct}%;left:${frame.leftPct}%;top:${frame.topPct}%;filter:${filter}" />
    </div>`
  const sheets = Array.from({ length: payload.copies }, () => `<section class="sheet">${design}${photo}</section>`).join("")
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Lemon Print ${payload.jobId}</title>
<style>
  @page { size: ${page.widthMm}mm ${page.heightMm}mm; margin: 0; }
  html, body { margin: 0; padding: 0; }
  .sheet {
    position: relative;
    width: ${page.widthMm}mm;
    height: ${page.heightMm}mm;
    overflow: hidden;
    break-after: page;
    page-break-after: always;
    background: ${payload.mode === "full-page" ? "#fff" : "transparent"};
  }
  .sheet:last-child { break-after: auto; page-break-after: auto; }
  .design { position: absolute; inset: 0; width: 100%; height: 100%; }
  .photo { position: absolute; overflow: hidden; }
  .photo img { position: absolute; max-width: none; object-fit: cover; }
</style>
</head>
<body>${sheets}</body>
</html>`
}

/**
 * One print dialog for the whole copy count.
 * AirPrint should pass `copies` to the printer job instead of repeating pages.
 */
export function printInBrowser(payload: PrintPayload): void {
  const iframe = document.createElement("iframe")
  iframe.setAttribute("aria-hidden", "true")
  iframe.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden"
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument
  const win = iframe.contentWindow
  if (!doc || !win) {
    iframe.remove()
    throw new Error("Could not open the print sheet.")
  }
  doc.open()
  doc.write(sheetHtml(payload))
  doc.close()
  win.focus()
  win.print()
  win.addEventListener("afterprint", () => iframe.remove())
  window.setTimeout(() => iframe.remove(), 60_000)
}

export const browserPrinter: StationPrinter = {
  id: "browser",
  label: "Browser",
  print: printInBrowser,
}
