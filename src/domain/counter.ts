import type { OperatorSession, PrintJob } from "./types"

export type CounterSummary = {
  billableUnits: number
  reprintCopies: number
  testSheets: number
  guestJobs: number
}

/**
 * Billable units are guest copies that are not reprints.
 * Test sheets and reprints stay on the list and are marked, and they are not billed.
 * Whether Lemon later bills reprints is still an open question.
 */
export function summarize(jobs: PrintJob[]): CounterSummary {
  let billableUnits = 0
  let reprintCopies = 0
  let testSheets = 0
  let guestJobs = 0
  for (const job of jobs) {
    if (job.kind === "test") {
      testSheets += job.copies
      continue
    }
    guestJobs += 1
    if (job.reprint) reprintCopies += job.copies
    else billableUnits += job.copies
  }
  return { billableUnits, reprintCopies, testSheets, guestJobs }
}

export function exportList(session: Pick<OperatorSession, "template" | "jobs">): string {
  const summary = summarize(session.jobs)
  const lines = [
    `event_id: ${session.template.id}`,
    `event_name: ${session.template.name}`,
    `billable_units: ${summary.billableUnits}`,
    `reprint_copies: ${summary.reprintCopies}`,
    `test_sheets: ${summary.testSheets}`,
    "# billable_units exclude reprints and test sheets",
    "created_at\tkind\tshot_id\tcopies\tmode\treprint\tprinter_id",
  ]
  const jobs = [...session.jobs].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
  for (const job of jobs) {
    lines.push(
      [
        new Date(job.createdAt).toISOString(),
        job.kind,
        job.shotId,
        String(job.copies),
        job.mode,
        job.reprint ? "yes" : "no",
        job.printerId,
      ].join("\t"),
    )
  }
  return lines.join("\n")
}
