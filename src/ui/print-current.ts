import { browserPrinter } from "../adapters/browser-printer"
import { printSelected, selectedShot } from "../domain/session"
import type { OperatorSession, PrintJob } from "../domain/types"
import type { StationPrinter } from "../ports/printer"

/**
 * Counts the job, then hands the sheet to the printer.
 * `sent` settles when the printer has it, so a failure can reach the operator.
 */
export function dispatchPrint(
  session: OperatorSession,
  now: number,
  printer: StationPrinter = browserPrinter,
): { session: OperatorSession; job: PrintJob; sent: Promise<void> } {
  const result = printSelected(session, now)
  const shot = selectedShot(session)
  if (!shot) return { ...result, sent: Promise.resolve() }
  const sent = Promise.resolve().then(() =>
    printer.print({
      jobId: result.job.id,
      mode: result.job.mode,
      page: session.template.page,
      placement: result.job.placement,
      imageUrl: shot.imageRef,
      designUrl: session.template.blankDesignRef,
      brightness: shot.brightness,
      crop: shot.crop,
      copies: result.job.copies,
    }),
  )
  return { ...result, sent }
}
