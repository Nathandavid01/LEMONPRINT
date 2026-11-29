import { createShot } from "../domain/session"
import type { Shot } from "../domain/types"

function svg(body: string): string {
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">${body}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(doc)}`
}

const pictures = [
  svg(`<rect width="600" height="800" fill="#c8beb0"/>
    <circle cx="300" cy="280" r="120" fill="#6e655c"/>
    <rect x="160" y="430" width="280" height="280" rx="120" fill="#3c3732"/>`),
  svg(`<rect width="600" height="800" fill="#d5c7a4"/>
    <circle cx="210" cy="300" r="90" fill="#5c5348"/>
    <circle cx="390" cy="320" r="90" fill="#2e2a26"/>
    <rect x="80" y="470" width="440" height="240" fill="#8a7d68"/>`),
  svg(`<rect width="600" height="800" fill="#b9c0c4"/>
    <rect x="70" y="220" width="160" height="420" fill="#4d565c"/>
    <rect x="250" y="140" width="140" height="500" fill="#2c3338"/>
    <rect x="410" y="300" width="130" height="340" fill="#6a7378"/>
    <circle cx="150" cy="640" r="36" fill="#1b1714"/>`),
]

export function practiceShots(now: number): Shot[] {
  return pictures.map((imageRef, index) =>
    createShot({
      id: `practice-${now}-${index}`,
      capturedAt: now - (pictures.length - 1 - index) * 1000,
      imageRef,
      source: "sample",
    }),
  )
}
