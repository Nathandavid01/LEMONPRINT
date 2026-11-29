import type { Crop, PageSize, PrintMode, RectMm } from "../domain/types"

/**
 * What a printer adapter receives. The domain decides the job; the adapter only draws it.
 * Browser printing is the stand-in on this computer.
 * The station build swaps in AirPrint on iPhone/iPad or Mopria on Android,
 * aimed at the HP Smart Tank 5100 on the suitcase router. Same payload.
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
  print(payload: PrintPayload): void
}
