import { browserPrinter } from "../adapters/browser-printer"
import { printSelected, selectedShot } from "../domain/session"
import type { OperatorSession } from "../domain/types"

export function dispatchPrint(session: OperatorSession, now: number) {
  const result = printSelected(session, now)
  const shot = selectedShot(session)
  if (!shot) return result
  browserPrinter.print({
    jobId: result.job.id,
    mode: result.job.mode,
    page: session.template.page,
    placement: result.job.placement,
    imageUrl: shot.imageRef,
    designUrl: session.template.blankDesignRef,
    brightness: shot.brightness,
    crop: shot.crop,
    copies: result.job.copies,
  })
  return result
}
