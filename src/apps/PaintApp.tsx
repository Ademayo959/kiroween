import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { CANVAS_H, CANVAS_W, usePaintStore, type Shape } from '../store/paintStore'
import { drawShape } from '../lib/paintDraw'
import { ToolGlyph, type ToolName } from './paintIcons'

// The classic 28-colour palette, two rows of fourteen
const PALETTE = [
  '#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#808040', '#004040', '#0080FF', '#004080', '#4000FF', '#804000',
  '#FFFFFF', '#C0C0C0', '#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FFFF80', '#00FF80', '#80FFFF', '#8080FF', '#FF0080', '#FF8040',
]

const TOOL_LABELS: Record<ToolName, string> = {
  pencil: 'Pencil',
  brush: 'Brush',
  eraser: 'Eraser',
  fill: 'Fill With Color',
  line: 'Line',
  rect: 'Rectangle',
  ellipse: 'Ellipse',
  text: 'Text',
}

const TOOLS: ToolName[] = ['pencil', 'brush', 'eraser', 'fill', 'line', 'rect', 'ellipse', 'text']
const SIZES = [1, 2, 4, 8]

const raised: CSSProperties = {
  background: '#ECE9D8',
  borderTop: '1px solid #FFFFFF', borderLeft: '1px solid #FFFFFF',
  borderRight: '1px solid #404040', borderBottom: '1px solid #404040',
  boxShadow: 'inset -1px -1px 0 #808080',
}
const pressed: CSSProperties = {
  background: '#F4F2EA',
  borderTop: '1px solid #404040', borderLeft: '1px solid #404040',
  borderRight: '1px solid #FFFFFF', borderBottom: '1px solid #FFFFFF',
  boxShadow: 'inset 1px 1px 0 #808080',
}
const sunken: CSSProperties = {
  borderTop: '1px solid #808080', borderLeft: '1px solid #808080',
  borderRight: '1px solid #FFFFFF', borderBottom: '1px solid #FFFFFF',
  boxShadow: 'inset 1px 1px 0 #404040',
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Fill the connected region of identical pixels around (x, y). */
function floodFill(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string) {
  const { width: w, height: h } = ctx.canvas
  if (x < 0 || y < 0 || x >= w || y >= h) return
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const [r, g, b] = hexToRgb(hex)
  const start = (y * w + x) * 4
  const tr = d[start], tg = d[start + 1], tb = d[start + 2]
  if (tr === r && tg === g && tb === b) return
  const stack: number[] = [x, y]
  while (stack.length) {
    const cy = stack.pop() as number
    const cx = stack.pop() as number
    const i = (cy * w + cx) * 4
    if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb) continue
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255
    if (cx > 0) stack.push(cx - 1, cy)
    if (cx < w - 1) stack.push(cx + 1, cy)
    if (cy > 0) stack.push(cx, cy - 1)
    if (cy < h - 1) stack.push(cx, cy + 1)
  }
  ctx.putImageData(img, 0, 0)
}

export default function PaintApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tool, setTool] = useState<ToolName>('pencil')
  const [color, setColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#FFFFFF')
  const [size, setSize] = useState(1)
  const [coords, setCoords] = useState('')
  const [textPos, setTextPos] = useState<{ x: number; y: number } | null>(null)
  const [textValue, setTextValue] = useState('')
  const [pending, setPending] = useState(0)

  // Mouse-gesture state lives in refs so drawing never triggers a re-render
  const drawing = useRef(false)
  const startPos = useRef({ x: 0, y: 0 })
  const snapshot = useRef<ImageData | null>(null)
  const strokeColor = useRef('#000000')

  // Shapes waiting to be drawn (from Clippy), drawn one at a time so you can watch
  const jobs = useRef<Shape[]>([])
  const queueLength = usePaintStore((s) => s.queue.length)
  const initialised = useRef(false)

  const ctx2d = () => canvasRef.current?.getContext('2d') ?? null

  // Start with a white page (once, even when React re-runs effects in development)
  useEffect(() => {
    if (initialised.current) return
    const ctx = ctx2d()
    if (!ctx) return
    initialised.current = true
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  }, [])

  // Move newly queued shapes into the local job list
  useEffect(() => {
    if (queueLength > 0) jobs.current.push(...usePaintStore.getState().drain())
  }, [queueLength])

  // Draw one queued shape per tick
  useEffect(() => {
    let last = 0
    const id = window.setInterval(() => {
      const ctx = ctx2d()
      const next = jobs.current.length > 0 ? jobs.current.shift() : undefined
      if (ctx && next) drawShape(ctx, next)
      if (jobs.current.length !== last) { last = jobs.current.length; setPending(last) }
    }, 45)
    return () => window.clearInterval(id)
  }, [])

  // Finish a stroke even if the mouse button is released outside the canvas
  useEffect(() => {
    const up = () => { drawing.current = false; snapshot.current = null }
    window.addEventListener('mouseup', up)
    return () => window.removeEventListener('mouseup', up)
  }, [])

  const pos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const lineWidthFor = (t: ToolName) => (t === 'pencil' ? 1 : t === 'brush' ? size * 2 : t === 'eraser' ? size * 4 + 2 : size)

  const onDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const ctx = ctx2d()
    if (!ctx) return
    const p = pos(e)
    const paint = e.button === 2 ? bgColor : color
    if (tool === 'text') { setTextPos(p); setTextValue(''); return }
    if (tool === 'fill') { floodFill(ctx, Math.floor(p.x), Math.floor(p.y), paint); return }

    drawing.current = true
    startPos.current = p
    strokeColor.current = tool === 'eraser' ? bgColor : paint
    if (tool === 'line' || tool === 'rect' || tool === 'ellipse') snapshot.current = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H)

    ctx.strokeStyle = strokeColor.current
    ctx.lineWidth = lineWidthFor(tool)
    ctx.lineCap = tool === 'eraser' ? 'square' : 'round'
    ctx.lineJoin = 'round'
    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(p.x + 0.01, p.y)
      ctx.stroke()
    }
  }

  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const p = pos(e)
    setCoords(`${Math.round(p.x)}, ${Math.round(p.y)}`)
    if (!drawing.current) return
    const ctx = ctx2d()
    if (!ctx) return

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.lineTo(p.x, p.y)
      ctx.stroke()
      return
    }

    if (snapshot.current) ctx.putImageData(snapshot.current, 0, 0)
    ctx.strokeStyle = strokeColor.current
    ctx.lineWidth = size
    ctx.beginPath()
    const s = startPos.current
    if (tool === 'line') { ctx.moveTo(s.x, s.y); ctx.lineTo(p.x, p.y) }
    if (tool === 'rect') ctx.rect(s.x, s.y, p.x - s.x, p.y - s.y)
    if (tool === 'ellipse') ctx.ellipse((s.x + p.x) / 2, (s.y + p.y) / 2, Math.abs(p.x - s.x) / 2, Math.abs(p.y - s.y) / 2, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  const commitText = useCallback(() => {
    const ctx = ctx2d()
    if (ctx && textPos && textValue.trim()) {
      ctx.fillStyle = color
      ctx.font = `${10 + size * 4}px Tahoma, sans-serif`
      ctx.textBaseline = 'top'
      ctx.fillText(textValue, textPos.x, textPos.y)
    }
    setTextPos(null)
    setTextValue('')
  }, [textPos, textValue, color, size])

  return (
    <div className="flex flex-col h-full" style={{ background: '#ECE9D8', fontFamily: 'Tahoma, sans-serif', fontSize: 11 }}>

      {/* Menu bar */}
      <div className="flex items-center h-[20px] px-1 flex-shrink-0" style={{ borderBottom: '1px solid #C0BDB4' }}>
        {['File', 'Edit', 'View', 'Image', 'Colors', 'Help'].map((m) => (
          <button key={m} className="h-[20px] hover:bg-[#316AC5] hover:text-white" style={{ padding: '0 8px', cursor: 'default' }}>{m}</button>
        ))}
      </div>

      <div className="flex flex-1 min-h-0">

        {/* Toolbox */}
        <div className="flex flex-col flex-shrink-0 p-[3px] gap-[6px]" style={{ width: 62, borderRight: '1px solid #C0BDB4' }}>
          <div className="grid grid-cols-2" style={{ width: 52 }}>
            {TOOLS.map((t) => (
              <button
                key={t}
                title={TOOL_LABELS[t]}
                onClick={() => setTool(t)}
                className="flex items-center justify-center"
                style={{ width: 26, height: 26, cursor: 'default', ...(tool === t ? pressed : raised) }}
              >
                <ToolGlyph name={t} />
              </button>
            ))}
          </div>

          {/* Tool options: line thickness */}
          <div className="flex flex-col items-stretch justify-center gap-[5px] py-[5px]" style={{ width: 52, background: '#ECE9D8', ...sunken }}>
            {SIZES.map((sz) => (
              <button
                key={sz}
                title={`Size ${sz}`}
                onClick={() => setSize(sz)}
                className="flex items-center justify-center mx-[3px]"
                style={{ height: 8, cursor: 'default', background: size === sz ? '#316AC5' : 'transparent' }}
              >
                <div style={{ width: 36, height: sz, background: size === sz ? '#FFFFFF' : '#000000' }} />
              </button>
            ))}
          </div>
        </div>

        {/* Workspace */}
        <div className="flex-1 min-w-0 overflow-auto p-[6px]" style={{ background: '#808080', ...sunken }}>
          <div className="relative inline-block" style={{ boxShadow: '1px 1px 0 #404040' }}>
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              style={{ display: 'block', background: '#FFFFFF', cursor: tool === 'fill' ? 'cell' : 'crosshair' }}
              onMouseDown={onDown}
              onMouseMove={onMove}
              onMouseLeave={() => setCoords('')}
              onContextMenu={(e) => e.preventDefault()}
            />
            {textPos && (
              <input
                autoFocus
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                onBlur={commitText}
                onKeyDown={(e) => { if (e.key === 'Enter') commitText(); if (e.key === 'Escape') { setTextPos(null); setTextValue('') } }}
                style={{
                  position: 'absolute', left: textPos.x, top: textPos.y,
                  font: `${10 + size * 4}px Tahoma, sans-serif`, color,
                  background: 'transparent', border: '1px dashed #316AC5', outline: 'none', padding: 0, minWidth: 60,
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Colour box */}
      <div className="flex items-center gap-2 px-[3px] py-[3px] flex-shrink-0" style={{ borderTop: '1px solid #FFFFFF' }}>
        <div className="relative flex-shrink-0" style={{ width: 34, height: 32, ...sunken }}>
          <div style={{ position: 'absolute', right: 3, bottom: 3, width: 16, height: 16, background: bgColor, border: '1px solid #404040' }} />
          <div style={{ position: 'absolute', left: 3, top: 3, width: 16, height: 16, background: color, border: '1px solid #404040', boxShadow: '1px 1px 0 #FFFFFF' }} />
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(14, 16px)', gridAutoRows: 16 }}>
          {PALETTE.map((c) => (
            <button
              key={c}
              title={c}
              onClick={() => setColor(c)}
              onContextMenu={(e) => { e.preventDefault(); setBgColor(c) }}
              style={{ width: 16, height: 16, background: c, cursor: 'default', ...sunken }}
            />
          ))}
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center flex-shrink-0 h-[20px]" style={{ borderTop: '1px solid #C0BDB4', color: '#222' }}>
        <div className="flex-1 px-2 truncate">
          {pending > 0 ? `Clippy is drawing... (${pending} left)` : 'For Help, click Help Topics on the Help Menu.'}
        </div>
        <div className="px-2" style={{ width: 90, borderLeft: '1px solid #A8A69E' }}>{coords}</div>
        <div className="px-2" style={{ width: 90, borderLeft: '1px solid #A8A69E' }}>{CANVAS_W} x {CANVAS_H}</div>
      </div>
    </div>
  )
}
