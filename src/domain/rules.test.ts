import { describe, expect, it } from "vitest"
import { exportList, summarize } from "./counter"
import { brightnessFilter, coverSource, cropFrame, fitPhotoBox, placementOf, toneLevel } from "./frame"
import {
  addShot,
  changeBrightness,
  changeZoom,
  createSession,
  createShot,
  discardShot,
  EventModeLocked,
  goToVenue,
  newEvent,
  nudgeOffset,
  OFFSET_LIMIT_MM,
  printSelected,
  PrintBlocked,
  renameEvent,
  returnToSetup,
  selectShot,
  setCopies,
  setDesign,
  setLanguage,
  A4_PAGE,
  LEGAL_PAGE,
  LETTER_PAGE,
  setMode,
  setPage,
  setPhotoBox,
  setReady,
  startEvent,
  STRIP_LIMIT,
} from "./session"

function shot(id: string, at = 1) {
  return createShot({ id, capturedAt: at, imageRef: id, source: "phone" })
}

function withShots(ids: string[]) {
  return ids.reduce((session, id, index) => addShot(session, shot(id, index + 1)), createSession())
}

function readyVenue() {
  let session = goToVenue(withShots(["a"]))
  session = setReady(session, "camera", true)
  session = setReady(session, "printer", true)
  session = setReady(session, "paper", true)
  return session
}

describe("event template and alignment", () => {
  it("places the photo at the box plus the printer nudge", () => {
    let session = setPhotoBox(createSession(), { x: 10, y: 20, width: 100, height: 80 })
    session = nudgeOffset(session, "right")
    session = nudgeOffset(session, "down")
    expect(placementOf(session.template.photoBox, session.offsetMm)).toEqual({
      x: 11,
      y: 21,
      width: 100,
      height: 80,
    })
  })

  it("keeps the photo box on the page", () => {
    const session = setPhotoBox(createSession(), { x: 900, y: -20, width: 5, height: 400 })
    const box = session.template.photoBox
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(session.template.page.widthMm)
    expect(box.y + box.height).toBeLessThanOrEqual(session.template.page.heightMm)
    expect(box.width).toBeGreaterThanOrEqual(20)
  })

  it("stops the nudge at the offset limit", () => {
    let session = createSession()
    for (let i = 0; i < OFFSET_LIMIT_MM + 5; i += 1) session = nudgeOffset(session, "left")
    expect(session.offsetMm.dx).toBe(-OFFSET_LIMIT_MM)
  })

  it("fits a box the caller already clamped", () => {
    const page = createSession().template.page
    const box = fitPhotoBox({ x: 0, y: 0, width: page.widthMm, height: page.heightMm }, page)
    expect(box).toEqual({ x: 0, y: 0, width: page.widthMm, height: page.heightMm })
  })

  it("starts on US Letter and can switch to a size the printer can feed", () => {
    expect(createSession().template.page).toEqual(LETTER_PAGE)
    const legal = setPage(createSession(), LEGAL_PAGE)
    expect(legal.template.page).toEqual(LEGAL_PAGE)
    const custom = setPage(legal, { widthMm: 210.04, heightMm: 296.96 })
    expect(custom.template.page).toEqual(A4_PAGE)
  })

  it("fits the photo hole onto a smaller page and clears the paper check", () => {
    let session = setReady(createSession(), "paper", true)
    session = setPage(session, LEGAL_PAGE)
    session = setReady(session, "paper", true)
    session = setPhotoBox(session, { x: 12, y: 300, width: 190, height: 40 })
    session = setPage(session, LETTER_PAGE)
    const box = session.template.photoBox
    expect(session.template.page).toEqual(LETTER_PAGE)
    expect(box.y + box.height).toBeLessThanOrEqual(LETTER_PAGE.heightMm + 0.01)
    expect(box.x + box.width).toBeLessThanOrEqual(LETTER_PAGE.widthMm + 0.01)
    expect(session.paperReady).toBe(false)
  })

  it("leaves the paper check alone when the page does not change", () => {
    let session = setReady(createSession(), "paper", true)
    session = setPage(session, { widthMm: 215.9, heightMm: 279.4 })
    expect(session.paperReady).toBe(true)
  })

  it("refuses a page the station printer cannot feed", () => {
    const session = createSession()
    expect(() => setPage(session, { widthMm: 279.4, heightMm: 431.8 })).toThrow(PrintBlocked)
    expect(session.template.page).toEqual(LETTER_PAGE)
  })
})

describe("auto black and white and quick fixes", () => {
  it("always previews in black and white", () => {
    expect(brightnessFilter(0)).toContain("grayscale(1)")
    expect(brightnessFilter(5)).toContain("grayscale(1)")
    expect(brightnessFilter(-5)).toContain("grayscale(1)")
  })

  it("brightens and darkens only the chosen shot, inside the stop range", () => {
    let session = withShots(["a", "b"])
    session = selectShot(session, "a")
    for (let i = 0; i < 8; i += 1) session = changeBrightness(session, 1)
    const chosen = session.shots.find((item) => item.id === "a")
    const other = session.shots.find((item) => item.id === "b")
    expect(chosen?.brightness).toBe(5)
    expect(other?.brightness).toBe(0)
    expect(chosen?.treatment).toBe("bw")
  })

  it("crops inside the frame and can open back to the full photo", () => {
    let session = withShots(["a"])
    session = changeZoom(session, true)
    const cropped = session.shots[0].crop
    expect(cropped.width).toBeLessThan(1)
    expect(cropped.x).toBeGreaterThan(0)
    expect(cropFrame(cropped).leftPct).toBeLessThan(0)
    for (let i = 0; i < 8; i += 1) session = changeZoom(session, false)
    expect(session.shots[0].crop).toEqual({ x: 0, y: 0, width: 1, height: 1 })
  })
})

describe("operator picks, copies, and the counter", () => {
  it("puts the newest shot in the frame and keeps the strip short", () => {
    let session = createSession()
    for (let i = 0; i < STRIP_LIMIT + 3; i += 1) session = addShot(session, shot(`s${i}`, i))
    expect(session.shots).toHaveLength(STRIP_LIMIT)
    expect(session.selectedShotId).toBe(`s${STRIP_LIMIT + 2}`)
    expect(session.shots[0].id).toBe(session.selectedShotId)
  })

  it("runs the guest loop as pick, optional adjust, then print", () => {
    let session = startEvent(readyVenue())
    session = selectShot(session, "a")
    session = changeBrightness(session, 1)
    session = setCopies(session, 3)
    const printed = printSelected(session, 1_000)
    expect(printed.job.kind).toBe("guest")
    expect(printed.job.reprint).toBe(false)
    expect(summarize(printed.session.jobs).billableUnits).toBe(3)
  })

  it("marks a second print of the same photo as a reprint and does not bill it", () => {
    let session = startEvent(readyVenue())
    session = setCopies(session, 2)
    session = printSelected(session, 1).session
    session = setCopies(session, 4)
    const again = printSelected(session, 2)
    expect(again.job.reprint).toBe(true)
    const summary = summarize(again.session.jobs)
    expect(summary.billableUnits).toBe(2)
    expect(summary.reprintCopies).toBe(4)
  })

  it("does not treat a setup test sheet as the guest's first print", () => {
    let session = withShots(["a"])
    session = printSelected(session, 1).session
    session = goToVenue(session)
    session = setReady(session, "camera", true)
    session = setReady(session, "printer", true)
    session = setReady(session, "paper", true)
    session = startEvent(session)
    const guest = printSelected(session, 2)
    expect(guest.job.kind).toBe("guest")
    expect(guest.job.reprint).toBe(false)
    const summary = summarize(guest.session.jobs)
    expect(summary.testSheets).toBe(1)
    expect(summary.billableUnits).toBe(1)
  })

  it("clamps copies to the operator range", () => {
    const session = setCopies(createSession(), 99)
    expect(session.copies).toBe(20)
    expect(setCopies(session, 0).copies).toBe(1)
  })

  it("exports a simple list with reprints marked", () => {
    let session = startEvent(readyVenue())
    session = printSelected(session, 5_000).session
    session = printSelected(session, 6_000).session
    const list = exportList(session)
    expect(list).toContain("billable_units: 1")
    expect(list).toContain("reprint_copies: 1")
    expect(list).toContain("\tyes\t")
    expect(list).toContain("event_name: Nuevo evento")
  })

  it("refuses to print with an empty strip", () => {
    expect(() => printSelected(createSession(), 1)).toThrow(PrintBlocked)
  })
})

describe("two print modes", () => {
  it("records the mode on the job and clears the paper check when the mode changes", () => {
    let session = setReady(createSession(), "paper", true)
    session = setMode(session, "full-page")
    expect(session.mode).toBe("full-page")
    expect(session.paperReady).toBe(false)
    session = addShot(session, shot("a"))
    const job = printSelected(session, 1).job
    expect(job.mode).toBe("full-page")
    expect(job.kind).toBe("test")
  })
})

describe("station checks and event-mode lock", () => {
  it("refuses to start the event until camera, printer, and paper are ready", () => {
    expect(() => startEvent(goToVenue(createSession()))).toThrow(PrintBlocked)
    expect(() => startEvent(withShots(["a"]))).toThrow(/station checks/)
    expect(startEvent(readyVenue()).phase).toBe("event")
  })

  it("blocks station settings during the event and still allows the three taps", () => {
    const live = startEvent(readyVenue())
    expect(() => renameEvent(live, "Gala")).toThrow(EventModeLocked)
    expect(() => setPhotoBox(live, { x: 1, y: 1, width: 40, height: 40 })).toThrow(EventModeLocked)
    expect(() => nudgeOffset(live, "up")).toThrow(EventModeLocked)
    expect(() => setMode(live, "full-page")).toThrow(EventModeLocked)
    expect(() => setPage(live, A4_PAGE)).toThrow(EventModeLocked)
    expect(() => setLanguage(live, "en")).toThrow(EventModeLocked)
    expect(() => setReady(live, "camera", false)).toThrow(EventModeLocked)
    expect(() => setDesign(live, "design.png")).toThrow(EventModeLocked)
    expect(() => newEvent(live, 1)).toThrow(EventModeLocked)
    expect(() => goToVenue(live)).toThrow(EventModeLocked)

    const adjusted = setCopies(changeBrightness(selectShot(live, "a"), -1), 2)
    expect(printSelected(adjusted, 9).job.copies).toBe(2)
  })

  it("keeps the counter when the operator leaves event mode", () => {
    let session = startEvent(readyVenue())
    session = printSelected(session, 1).session
    session = returnToSetup(session)
    expect(session.phase).toBe("setup")
    expect(summarize(session.jobs).billableUnits).toBe(1)
  })

  it("starts a new event from the same template and resets the counter", () => {
    let session = setDesign(withShots(["a"]), "blank.png")
    session = renameEvent(session, "Gala")
    session = setPage(session, A4_PAGE)
    session = printSelected(session, 1).session
    const next = newEvent(session, 50)
    expect(next.template.id).toBe("event-50")
    expect(next.template.name).toBe("Gala")
    expect(next.template.blankDesignRef).toBe("blank.png")
    expect(next.template.page).toEqual(A4_PAGE)
    expect(next.jobs).toEqual([])
    expect(next.shots).toEqual([])
    expect(next.phase).toBe("setup")
  })
})

describe("approve or retake", () => {
  it("drops a turned-down photo and selects the newest one left", () => {
    let session = startEvent(readyVenue())
    session = addShot(session, shot("b", 2))
    session = addShot(session, shot("c", 3))
    session = discardShot(session, "c")
    expect(session.shots.map((item) => item.id)).toEqual(["b", "a"])
    expect(session.selectedShotId).toBe("b")
  })

  it("keeps the selection when another photo is turned down", () => {
    let session = withShots(["a", "b"])
    session = selectShot(session, "b")
    session = discardShot(session, "a")
    expect(session.selectedShotId).toBe("b")
  })

  it("leaves nothing selected after the last photo is turned down", () => {
    const session = discardShot(withShots(["a"]), "a")
    expect(session.shots).toEqual([])
    expect(session.selectedShotId).toBeNull()
  })

  it("keeps printed copies on the counter after a retake", () => {
    let session = startEvent(readyVenue())
    session = printSelected(session, 1).session
    session = discardShot(session, "a")
    expect(summarize(session.jobs).billableUnits).toBe(1)
  })

  it("refuses a photo that is not on the strip", () => {
    expect(() => discardShot(withShots(["a"]), "z")).toThrow(PrintBlocked)
  })
})

describe("station print sheet", () => {
  it("covers a wide box from a tall photo without stretching", () => {
    const source = coverSource({ width: 4000, height: 6000 }, { width: 200, height: 100 }, { x: 0, y: 0, width: 1, height: 1 })
    expect(source.sw / source.sh).toBeCloseTo(2)
    expect(source.sw).toBe(4000)
    expect(source.sy).toBe(2000)
  })

  it("cuts the crop window inside the covered area", () => {
    const source = coverSource({ width: 6000, height: 4000 }, { width: 150, height: 100 }, { x: 0.25, y: 0.25, width: 0.5, height: 0.5 })
    expect(source).toEqual({ sx: 1500, sy: 1000, sw: 3000, sh: 2000 })
  })

  it("matches the preview filter at the ends of the scale", () => {
    expect(toneLevel(0, 0, 0, 0)).toBe(0)
    expect(toneLevel(255, 255, 255, 0)).toBe(255)
    expect(toneLevel(128, 128, 128, 0)).toBe(128)
    expect(toneLevel(128, 128, 128, 5)).toBeGreaterThan(toneLevel(128, 128, 128, 0))
    expect(toneLevel(128, 128, 128, -5)).toBeLessThan(toneLevel(128, 128, 128, 0))
  })
})
