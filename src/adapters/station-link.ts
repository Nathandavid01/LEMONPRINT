import type { IncomingShot } from "../ports/camera"

/**
 * The Raspberry Pi in the camera box. The iPad reaches it at http://lemon.local on the
 * suitcase router. On a laptop with no station server, every check comes back false and
 * the app falls back to the phone camera and the browser print dialog.
 */
export type StationHealth = {
  station: boolean
  camera: boolean
  printer: boolean
}

export const NO_STATION: StationHealth = { station: false, camera: false, printer: false }

export async function readHealth(): Promise<StationHealth> {
  try {
    const response = await fetch("/api/health", { cache: "no-store" })
    if (!response.ok) return NO_STATION
    const body = (await response.json()) as Partial<StationHealth>
    return { station: body.station === true, camera: body.camera === true, printer: body.printer === true }
  } catch {
    return NO_STATION
  }
}

export type StationShot = IncomingShot & { id: string }

/** Each photo the Canon takes. EventSource reconnects by itself if the Wi-Fi drops. */
export function watchStationShots(onShot: (shot: StationShot) => void): () => void {
  const source = new EventSource("/api/shots/stream")
  source.addEventListener("shot", (event) => {
    try {
      const data = JSON.parse((event as MessageEvent<string>).data) as { id: string; url: string; capturedAt: number }
      onShot({ id: `canon-${data.id}`, imageRef: data.url, capturedAt: data.capturedAt, source: "canon-usb" })
    } catch {
      // A broken message is skipped. The next shot still arrives.
    }
  })
  return () => source.close()
}

export async function sendSheet(sheet: Blob, copies: number, page: { widthMm: number; heightMm: number }): Promise<void> {
  const query = new URLSearchParams({ copies: String(copies), w: String(page.widthMm), h: String(page.heightMm) })
  const response = await fetch(`/api/print?${query}`, {
    method: "POST",
    headers: { "content-type": "image/jpeg" },
    body: sheet,
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error ?? `Station answered ${response.status}.`)
  }
}
