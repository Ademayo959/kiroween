import { useRef, useState, useEffect, useCallback } from 'react'
import { usePaintStore } from '../store/paintStore'

const COLORS = [
  '#000000','#808080','#C0C0C0','#FFFFFF',
  '#800000','#FF0000','#FF8040','#FFFF00',
  '#008000','#00FF00','#008080','#00FFFF',
  '#000080','#0000FF','#8000FF','#FF00FF',
  '#804000','#FF8000','#FFFF80','#80FF80',
]

type Tool = 'pencil' | 'brush' | 'eraser' | 'fill' | 'line' | 'rect' | 'circle' | 'text'

function ToolBtn({ tool, current, onClick, children }: { tool: Tool; current: Tool; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      title={tool}
      className="w-8 h-8 flex items-center justify-center text-[14px] transition-all"
      style={{
        background: current === tool ? '#316AC5' : 'linear-gradient(180deg, #FFFFFF, #D4D0C8)',
        border: `1px solid ${current === tool ? '#1040A0' : '#808080'}`,
        borderRadius: 2,
        color: current === tool ? '#FFFFFF' : '#000000',
        boxShadow: current === tool
          ? 'inset 1px 1px 3px rgba(0,0,0,0.3)'
          : 'inset 0 1px 0 rgba(255,255,255,0.8)',
      }}
    >{children}</button>
  )
}

export default function PaintApp() {
  const canvasRef   = useRef<HTMLCanvasElement>(null)
  const [tool,      setTool]      = useState<Tool>('pencil')
  const [color,     setColor]     = useState('#000000')
  const [bgColor,   setBgColor]   = useState('#FFFFFF')
  const [size,      setSize]      = useState(2)
  const [drawing,   setDrawing]   = useState(false)
  const [startPos,  setStartPos]  = useState({ x: 0, y: 0 })
  const [snapshot,  setSnapshot]  = useState<ImageData | null>(null)
  const [textInput, setTextInput] = useState('')
  const [textPos,   setTextPos]   = useState<{ x: number; y: number } | null>(null)

  const pendingCommand = usePaintStore((s) => s.pendingCommand)
  const clearCommand   = usePaintStore((s) => s.clearCommand)

  // Execute Clippy draw commands
  useEffect(() => {
    if (!pendingCommand) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const cmd = pendingCommand
    clearCommand()

    ctx.strokeStyle = cmd.color ?? '#000000'
    ctx.fillStyle   = cmd.color ?? '#000000'
    ctx.lineWidth   = cmd.size ?? 2

    if (cmd.type === 'clear') {
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.fillStyle = cmd.color ?? '#000000'
      return
    }
    if (cmd.type === 'line' && cmd.x !== undefined) {
      ctx.beginPath()
      ctx.moveTo(cmd.x, cmd.y ?? 0)
      ctx.lineTo(cmd.x2 ?? cmd.x, cmd.y2 ?? cmd.y ?? 0)
      ctx.stroke()
    }
    if (cmd.type === 'rect' && cmd.x !== undefined) {
      const w = (cmd.x2 ?? cmd.x) - cmd.x
      const h = (cmd.y2 ?? (cmd.y ?? 0)) - (cmd.y ?? 0)
      if (cmd.fill) ctx.fillRect(cmd.x, cmd.y ?? 0, w, h)
      else ctx.strokeRect(cmd.x, cmd.y ?? 0, w, h)
    }
    if (cmd.type === 'circle' && cmd.x !== undefined) {
      const r = cmd.x2 ?? 40
      ctx.beginPath()
      ctx.arc(cmd.x, cmd.y ?? 0, r, 0, Math.PI * 2)
      if (cmd.fill) ctx.fill(); else ctx.stroke()
    }
    if (cmd.type === 'text' && cmd.text && cmd.x !== undefined) {
      ctx.font = `${(cmd.size ?? 2) * 8}px Tahoma, sans-serif`
      ctx.fillText(cmd.text, cmd.x, cmd.y ?? 20)
    }
  }, [pendingCommand, clearCommand])

  // Init canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [])

  const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const startDraw = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const pos = getPos(e)

    if (tool === 'text') {
      setTextPos(pos)
      return
    }

    setDrawing(true)
    setStartPos(pos)

    if (['line', 'rect', 'circle'].includes(tool)) {
      setSnapshot(ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height))
    }

    if (tool === 'fill') {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      return
    }

    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
    ctx.strokeStyle = tool === 'eraser' ? bgColor : color
    ctx.lineWidth   = tool === 'eraser' ? size * 6 : size
    ctx.lineCap     = 'round'
    ctx.lineJoin    = 'round'
  }, [tool, color, bgColor, size])

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const pos = getPos(e)

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.lineTo(pos.x, pos.y)
      ctx.stroke()
      return
    }

    // Shape preview — restore snapshot then draw
    if (snapshot) ctx.putImageData(snapshot, 0, 0)
    ctx.strokeStyle = color
    ctx.fillStyle   = color
    ctx.lineWidth   = size

    if (tool === 'line') {
      ctx.beginPath()
      ctx.moveTo(startPos.x, startPos.y)
      ctx.lineTo(pos.x, pos.y)
      ctx.stroke()
    }
    if (tool === 'rect') {
      ctx.strokeRect(startPos.x, startPos.y, pos.x - startPos.x, pos.y - startPos.y)
    }
    if (tool === 'circle') {
      const rx = Math.abs(pos.x - startPos.x) / 2
      const ry = Math.abs(pos.y - startPos.y) / 2
      ctx.beginPath()
      ctx.ellipse(startPos.x + (pos.x - startPos.x) / 2, startPos.y + (pos.y - startPos.y) / 2, rx, ry, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }, [drawing, tool, color, size, startPos, snapshot])

  const endDraw = useCallback(() => {
    setDrawing(false)
    setSnapshot(null)
  }, [])

  const commitText = () => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx || !textPos || !textInput.trim()) { setTextPos(null); setTextInput(''); return }
    ctx.font = `${size * 8}px Tahoma, sans-serif`
    ctx.fillStyle = color
    ctx.fillText(textInput, textPos.x, textPos.y)
    setTextPos(null)
    setTextInput('')
  }

  return (
    <div className="flex flex-col h-full" style={{ background: '#ECE9D8', fontFamily: 'Tahoma, sans-serif' }}>

      {/* Menu bar */}
      <div className="flex items-center h-[20px] px-1 gap-4 flex-shrink-0 border-b border-[#C0BDB4]"
        style={{ background: '#ECE9D8' }}>
        {['File', 'Edit', 'View', 'Image', 'Colors', 'Help'].map((m) => (
          <button key={m} className="px-1 h-[20px] text-[11px] hover:bg-[#3160C8] hover:text-white">{m}</button>
        ))}
      </div>

      <div className="flex flex-1 overflow-hidden">

        {/* Toolbox */}
        <div className="flex-shrink-0 p-1 flex flex-col gap-1 border-r border-[#C0BDB4]"
          style={{ background: '#ECE9D8', width: 44 }}>
          <div className="grid grid-cols-2 gap-[2px]">
            <ToolBtn tool="pencil"  current={tool} onClick={() => setTool('pencil')}>✏️</ToolBtn>
            <ToolBtn tool="brush"   current={tool} onClick={() => setTool('brush')}>🖌️</ToolBtn>
            <ToolBtn tool="eraser"  current={tool} onClick={() => setTool('eraser')}>⬜</ToolBtn>
            <ToolBtn tool="fill"    current={tool} onClick={() => setTool('fill')}>🪣</ToolBtn>
            <ToolBtn tool="line"    current={tool} onClick={() => setTool('line')}>/</ToolBtn>
            <ToolBtn tool="rect"    current={tool} onClick={() => setTool('rect')}>▭</ToolBtn>
            <ToolBtn tool="circle"  current={tool} onClick={() => setTool('circle')}>○</ToolBtn>
            <ToolBtn tool="text"    current={tool} onClick={() => setTool('text')}>A</ToolBtn>
          </div>

          {/* Size */}
          <div className="mt-2">
            {[1, 2, 4, 8].map((s) => (
              <button key={s} onClick={() => setSize(s)}
                className="w-full flex items-center justify-center mb-[2px]"
                style={{
                  height: s * 2 + 8, background: size === s ? '#316AC5' : 'linear-gradient(180deg, #FFFFFF, #D4D0C8)',
                  border: `1px solid ${size === s ? '#1040A0' : '#808080'}`, borderRadius: 1,
                }}>
                <div style={{ width: s * 2, height: s * 2, background: size === s ? '#FFFFFF' : '#000000', borderRadius: '50%' }} />
              </button>
            ))}
          </div>

          {/* Active colours */}
          <div className="mt-2 relative" style={{ width: 36, height: 32 }}>
            <div style={{ position: 'absolute', bottom: 0, right: 0, width: 20, height: 20, background: bgColor, border: '1px solid #808080' }} />
            <div style={{ position: 'absolute', top: 0, left: 0, width: 20, height: 20, background: color, border: '2px solid #000' }} />
          </div>
        </div>

        {/* Canvas area */}
        <div className="flex-1 overflow-auto" style={{ background: '#808080', padding: 8 }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <canvas
              ref={canvasRef}
              width={560}
              height={380}
              style={{ display: 'block', cursor: tool === 'eraser' ? 'cell' : tool === 'text' ? 'text' : 'crosshair' }}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
            />
            {/* Text input overlay */}
            {textPos && (
              <input
                autoFocus
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onBlur={commitText}
                onKeyDown={(e) => { if (e.key === 'Enter') commitText() }}
                style={{
                  position: 'absolute', left: textPos.x, top: textPos.y - size * 8,
                  font: `${size * 8}px Tahoma, sans-serif`, color,
                  background: 'transparent', border: '1px dashed #316AC5',
                  outline: 'none', padding: 0, minWidth: 40,
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Colour palette */}
      <div className="flex-shrink-0 flex items-center gap-[2px] px-2 py-1 border-t border-[#C0BDB4]"
        style={{ background: '#ECE9D8' }}>
        {/* White/black swatches */}
        <div className="flex flex-col gap-[2px] mr-2">
          <div style={{ width: 12, height: 12, background: color, border: '1px solid #000', cursor: 'default' }} />
          <div style={{ width: 12, height: 12, background: bgColor, border: '1px solid #000', cursor: 'default' }} />
        </div>
        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            onContextMenu={(e) => { e.preventDefault(); setBgColor(c) }}
            title={c}
            style={{ width: 16, height: 16, background: c, border: '1px solid #808080', cursor: 'default', flexShrink: 0 }}
          />
        ))}
        <span className="ml-2 text-[10px] text-[#555]">Left=fg  Right=bg</span>
      </div>

      {/* Status bar */}
      <div className="flex items-center px-2 h-[18px] border-t border-[#C0BDB4] flex-shrink-0 text-[10px] text-[#555]"
        style={{ background: '#ECE9D8' }}>
        Tool: {tool} · Size: {size} · Clippy can draw here too!
      </div>
    </div>
  )
}
