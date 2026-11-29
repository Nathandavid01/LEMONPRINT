import { useRef } from "react"
import { brightnessFilter, cropFrame, placementOf } from "../domain/frame"
import type { EventTemplate, PhotoBox, Shot } from "../domain/types"

type Props = {
  template: EventTemplate
  offsetMm: { dx: number; dy: number }
  shot: Shot | null
  interactive: boolean
  onBoxChange?: (box: PhotoBox) => void
}

export function PagePreview({ template, offsetMm, shot, interactive, onBoxChange }: Props) {
  const pageRef = useRef<HTMLDivElement>(null)
  const placement = placementOf(template.photoBox, offsetMm)
  const page = template.page
  const frame = shot ? cropFrame(shot.crop) : null

  function toMm(clientX: number, clientY: number) {
    const rect = pageRef.current!.getBoundingClientRect()
    return {
      x: ((clientX - rect.left) / rect.width) * page.widthMm,
      y: ((clientY - rect.top) / rect.height) * page.heightMm,
    }
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!interactive || !onBoxChange) return
    const handle = (event.target as HTMLElement).dataset.handle === "resize"
    const start = toMm(event.clientX, event.clientY)
    const origin = template.photoBox
    const grabX = start.x - (origin.x + offsetMm.dx)
    const grabY = start.y - (origin.y + offsetMm.dy)
    const box = event.currentTarget
    box.setPointerCapture(event.pointerId)

    const move = (ev: PointerEvent) => {
      const point = toMm(ev.clientX, ev.clientY)
      if (handle) {
        onBoxChange({
          x: origin.x,
          y: origin.y,
          width: point.x - offsetMm.dx - origin.x,
          height: point.y - offsetMm.dy - origin.y,
        })
        return
      }
      onBoxChange({
        ...origin,
        x: point.x - offsetMm.dx - grabX,
        y: point.y - offsetMm.dy - grabY,
      })
    }
    const up = () => {
      box.removeEventListener("pointermove", move)
      box.removeEventListener("pointerup", up)
    }
    box.addEventListener("pointermove", move)
    box.addEventListener("pointerup", up)
  }

  return (
    <div
      className="page"
      ref={pageRef}
      data-testid="page"
      style={{ aspectRatio: `${page.widthMm} / ${page.heightMm}` }}
    >
      {template.blankDesignRef ? (
        <img className="design" alt="" src={template.blankDesignRef} />
      ) : (
        <div className="masthead">
          <strong>LEMON</strong>
          <em>{template.name || "Lemon Print"}</em>
          <i />
          <i />
          <i />
        </div>
      )}
      <div
        className={interactive ? "photo-box draggable" : "photo-box"}
        data-testid="photo-box"
        style={{
          left: `${(placement.x / page.widthMm) * 100}%`,
          top: `${(placement.y / page.heightMm) * 100}%`,
          width: `${(placement.width / page.widthMm) * 100}%`,
          height: `${(placement.height / page.heightMm) * 100}%`,
        }}
        onPointerDown={onPointerDown}
      >
        {shot && frame ? (
          <img
            className="shot-img"
            alt=""
            src={shot.imageRef}
            style={{
              width: `${frame.widthPct}%`,
              height: `${frame.heightPct}%`,
              left: `${frame.leftPct}%`,
              top: `${frame.topPct}%`,
              filter: brightnessFilter(shot.brightness),
            }}
          />
        ) : (
          <span className="hole">FOTO</span>
        )}
        {interactive && <button type="button" className="handle" data-handle="resize" aria-label="Resize" />}
      </div>
    </div>
  )
}
