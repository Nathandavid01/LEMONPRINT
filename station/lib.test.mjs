import { describe, expect, it } from "vitest"
import { isPhotoName, jpegSize, lpArgs, pdfFromJpeg, printerReadyFrom, printRequest, safeShotName } from "./lib.mjs"

// Smallest useful JPEG header: SOI, then a baseline frame of 3 x 2 pixels with 3 components.
const tinyJpeg = Buffer.from([
  0xff, 0xd8,
  0xff, 0xe0, 0x00, 0x04, 0x00, 0x00,
  0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x02, 0x00, 0x03, 0x03,
  1, 0x11, 0, 2, 0x11, 0, 3, 0x11, 0,
  0xff, 0xd9,
])

describe("station shots folder", () => {
  it("takes JPEGs and nothing else", () => {
    expect(isPhotoName("20261214-101500-IMG_0001.JPG")).toBe(true)
    expect(isPhotoName("IMG_0001.CR2")).toBe(false)
    expect(isPhotoName(".hidden")).toBe(false)
  })

  it("refuses a shot path that leaves the folder", () => {
    expect(safeShotName("..%2F..%2Fetc%2Fpasswd")).toBeNull()
    expect(safeShotName("a%20b.jpg")).toBeNull()
    expect(safeShotName("IMG_1.jpg")).toBe("IMG_1.jpg")
  })
})

describe("station print job", () => {
  it("reads the size from the JPEG header", () => {
    expect(jpegSize(tinyJpeg)).toEqual({ width: 3, height: 2, components: 3 })
  })

  it("wraps the sheet in a page of the exact paper size", () => {
    const pdf = pdfFromJpeg(tinyJpeg, { widthMm: 215.9, heightMm: 279.4 }).toString("latin1")
    expect(pdf.startsWith("%PDF-1.4")).toBe(true)
    expect(pdf).toContain("/MediaBox [0 0 612.00 792.00]")
    expect(pdf).toContain("/Width 3 /Height 2 /ColorSpace /DeviceRGB")
    const xref = Number(pdf.match(/startxref\n(\d+)/)[1])
    expect(pdf.slice(xref, xref + 4)).toBe("xref")
  })

  it("checks copies and page again on the station", () => {
    expect(printRequest(new URLSearchParams("copies=2&w=215.9&h=279.4"))).toEqual({
      copies: 2,
      page: { widthMm: 215.9, heightMm: 279.4 },
    })
    expect(() => printRequest(new URLSearchParams("copies=40&w=215.9&h=279.4"))).toThrow()
    expect(() => printRequest(new URLSearchParams("copies=1&w=400&h=279.4"))).toThrow()
  })

  it("prints at the true size, in black and white", () => {
    const args = lpArgs({ printer: "lemon-printer", copies: 3, page: { widthMm: 215.9, heightMm: 279.4 }, file: "/tmp/j.pdf" })
    expect(args).toContain("print-scaling=none")
    expect(args).toContain("media=Custom.215.9x279.4mm")
    expect(args.slice(0, 4)).toEqual(["-d", "lemon-printer", "-n", "3"])
  })

  it("treats a disabled queue as not ready", () => {
    expect(printerReadyFrom("printer lemon-printer is idle.  enabled since Mon", "lemon-printer")).toBe(true)
    expect(printerReadyFrom("printer lemon-printer disabled since Mon -", "lemon-printer")).toBe(false)
    expect(printerReadyFrom("", "lemon-printer")).toBe(false)
  })
})
