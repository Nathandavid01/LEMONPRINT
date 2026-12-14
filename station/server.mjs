// Lemon Print station server. Runs on the Raspberry Pi in the camera box.
//
// - Serves the built app, so the iPad opens http://lemon.local
// - Keeps gphoto2 tethered to the Canon over USB. Each shot lands in the shots folder.
// - Tells the iPad about each new shot over Server-Sent Events.
// - Prints the sheet the iPad sends, straight to the HP through CUPS. No print dialog.
//
// No internet and no npm packages at run time. Settings come from the environment:
//   PORT (80), PRINTER (lemon-printer), DATA_DIR (~/lemon-data), CAMERA (on)

import { spawn, execFile } from "node:child_process"
import { createReadStream, existsSync, mkdirSync, statSync, watch, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { homedir } from "node:os"
import { extname, join, normalize, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { isPhotoName, lpArgs, pdfFromJpeg, printerReadyFrom, printRequest, safeShotName } from "./lib.mjs"

const here = fileURLToPath(new URL(".", import.meta.url))
const PORT = Number(process.env.PORT ?? 80)
const PRINTER = process.env.PRINTER ?? "lemon-printer"
const DATA_DIR = resolve(process.env.DATA_DIR ?? join(homedir(), "lemon-data"))
const SHOTS_DIR = join(DATA_DIR, "shots")
const JOBS_DIR = join(DATA_DIR, "jobs")
const APP_DIR = resolve(here, "..", "dist")
const CAMERA_ON = process.env.CAMERA !== "off"
const MAX_SHEET_BYTES = 40 * 1024 * 1024

mkdirSync(SHOTS_DIR, { recursive: true })
mkdirSync(JOBS_DIR, { recursive: true })

const log = (...args) => console.log(new Date().toISOString(), ...args)

// ---------- camera ----------

let cameraLinked = false
let cameraProcess = null

function startCamera() {
  if (!CAMERA_ON) return
  // Card first, so every shot also stays on the camera's SD card as a backup.
  execFile("gphoto2", ["--set-config", "capturetarget=1"], () => {
    const child = spawn(
      "gphoto2",
      ["--capture-tethered", "--keep", "--filename", join(SHOTS_DIR, "%Y%m%d-%H%M%S-%f.%C")],
      { stdio: ["ignore", "pipe", "pipe"] },
    )
    cameraProcess = child
    // gphoto2 stays running while the camera is attached. A quick exit means no camera.
    const linkedTimer = setTimeout(() => {
      cameraLinked = true
      log("camera linked")
    }, 3000)
    child.stdout.on("data", (chunk) => {
      const text = String(chunk).trim()
      if (text) log("gphoto2:", text)
    })
    child.stderr.on("data", (chunk) => {
      const text = String(chunk).trim()
      if (text) log("gphoto2 error:", text)
    })
    child.on("exit", () => {
      clearTimeout(linkedTimer)
      if (cameraLinked) log("camera lost")
      cameraLinked = false
      cameraProcess = null
      setTimeout(startCamera, 3000)
    })
    child.on("error", (error) => log("gphoto2 not available:", error.message))
  })
}

// ---------- new shots ----------

const listeners = new Set()
const announced = new Set()

function announce(name) {
  if (announced.has(name)) return
  announced.add(name)
  const data = JSON.stringify({ id: name, url: `/shots/${encodeURIComponent(name)}`, capturedAt: Date.now() })
  for (const res of listeners) res.write(`event: shot\ndata: ${data}\n\n`)
  log("shot", name)
}

/** Waits until the file stops growing, so the iPad never gets half a photo. */
function whenSettled(path, done, last = -1, tries = 0) {
  if (tries > 40) return
  setTimeout(() => {
    if (!existsSync(path)) return
    const size = statSync(path).size
    if (size > 0 && size === last) done()
    else whenSettled(path, done, size, tries + 1)
  }, 250)
}

// Any JPEG dropped in the folder counts as a shot: gphoto2, or a file copied in for testing.
watch(SHOTS_DIR, (_event, name) => {
  if (!name || !isPhotoName(name) || announced.has(name)) return
  whenSettled(join(SHOTS_DIR, name), () => announce(name))
})

// ---------- printer ----------

function printerReady() {
  return new Promise((done) => {
    execFile("lpstat", ["-p", PRINTER], (error, stdout) => {
      done(!error && printerReadyFrom(String(stdout), PRINTER))
    })
  })
}

function sendToPrinter(file, copies, page) {
  return new Promise((done, fail) => {
    execFile("lp", lpArgs({ printer: PRINTER, copies, page, file }), (error, stdout, stderr) => {
      if (error) fail(new Error(String(stderr || error.message).trim()))
      else done(String(stdout).trim())
    })
  })
}

// ---------- http ----------

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
}

function sendFile(res, path, cache) {
  res.writeHead(200, {
    "content-type": TYPES[extname(path).toLowerCase()] ?? "application/octet-stream",
    "cache-control": cache,
  })
  createReadStream(path).pipe(res)
}

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" })
  res.end(JSON.stringify(body))
}

function readBody(req, limit) {
  return new Promise((done, fail) => {
    const chunks = []
    let size = 0
    req.on("data", (chunk) => {
      size += chunk.length
      if (size > limit) {
        fail(new Error("Sheet is too large."))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on("end", () => done(Buffer.concat(chunks)))
    req.on("error", fail)
  })
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://station")
  try {
    if (req.method === "GET" && url.pathname === "/api/health") {
      sendJson(res, 200, { station: true, camera: cameraLinked, printer: await printerReady() })
      return
    }

    if (req.method === "GET" && url.pathname === "/api/shots/stream") {
      res.writeHead(200, {
        "content-type": "text/event-stream",
        "cache-control": "no-store",
        connection: "keep-alive",
      })
      res.write("retry: 2000\n\n")
      listeners.add(res)
      const ping = setInterval(() => res.write(": ping\n\n"), 15000)
      req.on("close", () => {
        clearInterval(ping)
        listeners.delete(res)
      })
      return
    }

    if (req.method === "POST" && url.pathname === "/api/print") {
      const { copies, page } = printRequest(url.searchParams)
      const jpeg = await readBody(req, MAX_SHEET_BYTES)
      const file = join(JOBS_DIR, `job-${Date.now()}.pdf`)
      writeFileSync(file, pdfFromJpeg(jpeg, page))
      const request = await sendToPrinter(file, copies, page)
      log("print", copies, "copies", request)
      sendJson(res, 200, { ok: true, request })
      return
    }

    if (req.method === "GET" && url.pathname.startsWith("/shots/")) {
      const name = safeShotName(url.pathname.slice("/shots/".length))
      const path = name ? join(SHOTS_DIR, name) : null
      if (!path || !existsSync(path)) {
        sendJson(res, 404, { error: "No such shot." })
        return
      }
      sendFile(res, path, "private, max-age=86400")
      return
    }

    if (req.method === "GET") {
      const wanted = normalize(join(APP_DIR, decodeURIComponent(url.pathname)))
      const inside = wanted.startsWith(APP_DIR)
      if (inside && existsSync(wanted) && statSync(wanted).isFile()) {
        const hashed = url.pathname.startsWith("/assets/")
        sendFile(res, wanted, hashed ? "public, max-age=31536000, immutable" : "no-cache")
        return
      }
      const index = join(APP_DIR, "index.html")
      if (existsSync(index)) {
        sendFile(res, index, "no-cache")
        return
      }
      sendJson(res, 503, { error: "App is not built. Run npm run build." })
      return
    }

    sendJson(res, 404, { error: "Not found." })
  } catch (error) {
    log("error", error.message)
    sendJson(res, 400, { error: error.message })
  }
})

server.listen(PORT, () => {
  log(`Lemon Print station on port ${PORT}. Printer ${PRINTER}. Shots in ${SHOTS_DIR}.`)
  startCamera()
})

const stop = () => {
  cameraProcess?.kill()
  process.exit(0)
}
process.on("SIGTERM", stop)
process.on("SIGINT", stop)
