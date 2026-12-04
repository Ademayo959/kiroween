import { CANVAS_H, CANVAS_W, type Shape } from '../store/paintStore'

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const colour = (v: unknown, d: string): string => (typeof v === 'string' && v.length > 0 && v.length < 40 ? v : d)

function points(v: unknown): [number, number][] {
  if (!Array.isArray(v)) return []
  const out: [number, number][] = []
  for (const p of v.slice(0, 500)) {
    if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) out.push([p[0], p[1]])
  }
  return out
}

/** Stroke or fill the current path according to the shape's `color`, `fill`, `outline` and `width`. */
function paint(ctx: CanvasRenderingContext2D, s: Shape, build: () => void) {
  const main = colour(s.color, '#000000')
  ctx.lineWidth = Math.min(40, Math.max(0.5, num(s.width, 2)))
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  build()
  if (s.fill === true) {
    ctx.fillStyle = main
    ctx.fill()
    if (typeof s.outline === 'string') {
      ctx.strokeStyle = colour(s.outline, '#000000')
      ctx.stroke()
    }
  } else {
    ctx.strokeStyle = main
    ctx.stroke()
  }
}

/** Draw one shape onto the Paint canvas. Unknown or malformed shapes are ignored. */
export function drawShape(ctx: CanvasRenderingContext2D, s: Shape): void {
  switch (s.type) {
    case 'clear':
      ctx.fillStyle = colour(s.color, '#FFFFFF')
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      return
    case 'line':
      paint(ctx, s, () => { ctx.moveTo(num(s.x1), num(s.y1)); ctx.lineTo(num(s.x2), num(s.y2)) })
      return
    case 'rect':
      paint(ctx, s, () => ctx.rect(num(s.x), num(s.y), num(s.w), num(s.h)))
      return
    case 'ellipse':
    case 'circle': {
      const r = num(s.r, 20)
      paint(ctx, s, () => ctx.ellipse(num(s.cx), num(s.cy), Math.abs(num(s.rx, r)), Math.abs(num(s.ry, r)), 0, 0, Math.PI * 2))
      return
    }
    case 'polygon': {
      const pts = points(s.points)
      if (pts.length < 3) return
      paint(ctx, s, () => { ctx.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath() })
      return
    }
    case 'polyline': {
      const pts = points(s.points)
      if (pts.length < 2) return
      paint(ctx, { ...s, fill: false }, () => { ctx.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y)) })
      return
    }
    case 'curve':
      paint(ctx, { ...s, fill: false }, () => {
        ctx.moveTo(num(s.x1), num(s.y1))
        ctx.quadraticCurveTo(num(s.cx), num(s.cy), num(s.x2), num(s.y2))
      })
      return
    case 'text': {
      if (typeof s.text !== 'string') return
      ctx.fillStyle = colour(s.color, '#000000')
      ctx.font = `${Math.min(120, Math.max(6, num(s.size, 16)))}px Tahoma, sans-serif`
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(s.text.slice(0, 200), num(s.x), num(s.y))
      return
    }
    default:
      return
  }
}
