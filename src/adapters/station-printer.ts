import type { PrintPayload, StationPrinter } from "../ports/printer"
import { renderSheet } from "./sheet-canvas"
import { sendSheet } from "./station-link"

/** Prints on the suitcase HP through the Pi. No dialog. Copies go to the printer as one job. */
export const stationPrinter: StationPrinter = {
  id: "station",
  label: "Station",
  async print(payload: PrintPayload) {
    const sheet = await renderSheet(payload)
    await sendSheet(sheet, payload.copies, payload.page)
  },
}
