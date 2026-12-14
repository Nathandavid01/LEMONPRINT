import type { Crop, PageSize, PrintMode, RectMm } from "../domain/types"

/**
 * What a printer adapter receives. The domain decides the job; the adapter only draws it.
 * Two adapters fill it:
 * - `station-printer.ts` when the iPad is on the Pi station: the sheet goes straight to the
 *   HP Smart Tank 5100 through CUPS, with no dialog.
 * - `browser-printer.ts` everywhere else: the browser print dialog, AirPrint on iPad.
 */
export type PrintPayload = {
  jobId: string
  mode: PrintMode
  page: PageSize
  placement: RectMm
  imageUrl: string
  designUrl: string | null
  brightness: number
  crop: Crop
  copies: number
}

export interface StationPrinter {
  id: string
  label: string
  /** Resolves once the job reaches the printer queue. Rejects with a reason the operator can read. */
  print(payload: PrintPayload): void | Promise<void>
}
