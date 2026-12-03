import { useCallback, useRef, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useWindowStore, type WindowState } from '../../store/windowStore'

interface XPWindowProps {
  windowData: WindowState
  children: ReactNode
  taskbarHeight?: number
}

type DragMode = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw' | null

export default function XPWindow({ windowData, children, taskbarHeight = 30 }: XPWindowProps) {
  const focusWindow = useWindowStore((s) => s.focusWindow)
  const closeWindow = useWindowStore((s) => s.closeWindow)
  const minimizeWindow = useWindowStore((s) => s.minimizeWindow)
  const updatePosition = useWindowStore((s) => s.updatePosition)
  const updateSize = useWindowStore((s) => s.updateSize)

  const dragRef = useRef<{
    mode: DragMode
    startX: number
    startY: number
    origX: number
    origY: number
    origW: number
    origH: number
  } | null>(null)

  const startDrag = useCallback(
    (mode: DragMode, e: React.MouseEvent) => {
      if (windowData.isMaximized) return
      e.preventDefault()
      focusWindow(windowData.id)
      dragRef.current = {
        mode,
        startX: e.clientX,
        startY: e.clientY,
        origX: windowData.x,
        origY: windowData.y,
        origW: windowData.width,
        origH: windowData.height,
      }

      const onMove = (ev: MouseEvent) => {
        const d = dragRef.current
        if (!d) return
        const dx = ev.clientX - d.startX
        const dy = ev.clientY - d.startY

        if (d.mode === 'move') {
          const maxX = window.innerWidth - 60
          const maxY = window.innerHeight - taskbarHeight - 10
          updatePosition(
            windowData.id,
            Math.min(Math.max(d.origX + dx, -windowData.width + 80), maxX),
            Math.min(Math.max(d.origY + dy, 0), maxY - 20)
          )
          return
        }

        let { origX: nx, origY: ny, origW: nw, origH: nh } = d

        if (d.mode?.includes('e')) nw = Math.max(d.origW + dx, windowData.minWidth)
        if (d.mode?.includes('s')) nh = Math.max(d.origH + dy, windowData.minHeight)
        if (d.mode?.includes('w')) {
          nw = Math.max(d.origW - dx, windowData.minWidth)
          nx = d.origX + (d.origW - nw)
        }
        if (d.mode?.includes('n')) {
          nh = Math.max(d.origH - dy, windowData.minHeight)
          ny = d.origY + (d.origH - nh)
        }

        updatePosition(windowData.id, nx, ny)
        updateSize(windowData.id, nw, nh)
      }

      const onUp = () => {
        dragRef.current = null
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
        document.body.style.cursor = ''
      }

      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [windowData, focusWindow, updatePosition, updateSize, taskbarHeight]
  )

  if (windowData.isMinimized) return null

  const top = windowData.isMaximized ? 0 : windowData.y
  const left = windowData.isMaximized ? 0 : windowData.x
  const width = windowData.isMaximized ? '100%' : windowData.width
  const height = windowData.isMaximized
    ? `calc(100% - ${taskbarHeight}px)`
    : windowData.height

  const titleActive = (
    <div className="h-[30px] flex items-center px-2 gap-1 select-none">
      <div className="flex-1 flex items-center gap-1.5 overflow-hidden">
          <img src={windowData.icon} alt="" width={14} height={14} draggable={false} style={{ flexShrink: 0 }} />
          <span
          className="text-white font-bold text-[12px] whitespace-nowrap overflow-hidden text-ellipsis"
          style={{ textShadow: '1px 1px 1px rgba(0,0,0,0.5)' }}
        >
          {windowData.title}
        </span>
      </div>
      <div className="flex items-center gap-[2px]" onMouseDown={(e) => e.stopPropagation()}>
        <button
          className="w-[21px] h-[21px] flex items-center justify-center text-white text-[10px] font-bold rounded-[3px] transition-colors"
          style={{
            background: 'linear-gradient(180deg, #457CD4 0%, #2757B5 100%)',
            border: '1px solid #FFFFFF',
            boxShadow: 'inset 0 0 0 1px #5B9BE8, 0 1px 1px rgba(0,0,0,0.3)',
            textShadow: '1px 1px 1px rgba(0,0,0,0.6)',
          }}
          onClick={() => minimizeWindow(windowData.id)}
          title="Minimize"
        >
          _
        </button>
        <button
          className="w-[21px] h-[21px] flex items-center justify-center text-white text-[9px] font-bold rounded-[3px] transition-colors"
          style={{
            background: 'linear-gradient(180deg, #457CD4 0%, #2757B5 100%)',
            border: '1px solid #FFFFFF',
            boxShadow: 'inset 0 0 0 1px #5B9BE8, 0 1px 1px rgba(0,0,0,0.3)',
            textShadow: '1px 1px 1px rgba(0,0,0,0.6)',
          }}
          onClick={() =>
            useWindowStore.setState((s) => ({
              windows: s.windows.map((w) =>
                w.id === windowData.id ? { ...w, isMaximized: !w.isMaximized } : w
              ),
            }))
          }
          title="Maximize"
        >
          ❐
        </button>
        <button
          className="w-[21px] h-[21px] flex items-center justify-center text-white text-[10px] font-bold rounded-[3px] hover:bg-[#D65A5A] transition-colors"
          style={{
            background: 'linear-gradient(180deg, #E0685E 0%, #C7372F 100%)',
            border: '1px solid #FFFFFF',
            boxShadow: 'inset 0 0 0 1px #E8908A, 0 1px 1px rgba(0,0,0,0.3)',
            textShadow: '1px 1px 1px rgba(0,0,0,0.6)',
          }}
          onClick={() => closeWindow(windowData.id)}
          title="Close"
        >
          ✕
        </button>
      </div>
    </div>
  )

  const resizeHandle = (mode: DragMode, className: string, style?: React.CSSProperties) => (
    <div
      className={className}
      style={{ position: 'absolute', ...style }}
      onMouseDown={(e) => startDrag(mode, e)}
    />
  )

  return (
    <motion.div
      data-xp-window="true"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className="absolute flex flex-col"
      style={{
        top,
        left,
        width,
        height,
        zIndex: windowData.zIndex,
      }}
      onMouseDown={() => focusWindow(windowData.id)}
    >
      <div
        className="flex flex-col h-full"
        style={{
          background: 'var(--xp-surface)',
          border: 'var(--xp-surface) solid 3px',
          borderColor: '#0054E3',
          borderRadius: '8px 8px 0 0',
          boxShadow: windowData.isMaximized
            ? 'none'
            : '2px 2px 10px rgba(0,0,0,0.4), inset 1px 1px 0 rgba(255,255,255,0.4)',
        }}
      >
        {/* Title bar */}
        <div
          className="cursor-move"
          onMouseDown={(e) => startDrag('move', e)}
          onDoubleClick={() =>
            useWindowStore.setState((s) => ({
              windows: s.windows.map((w) =>
                w.id === windowData.id ? { ...w, isMaximized: !w.isMaximized } : w
              ),
            }))
          }
          style={{
            background:
              'linear-gradient(180deg, #0A246A 0%, #2A53C8 8%, #3B6BD4 40%, #3B6BD4 88%, #A6CAF0 96%, #A6CAF0 100%)',
            borderRadius: '5px 5px 0 0',
            padding: 0,
          }}
        >
          {titleActive}
        </div>

        {/* Content area */}
        <div className="flex-1 m-[3px] mt-0 bg-[var(--xp-surface)] rounded-b-[3px] flex flex-col overflow-hidden">
          {children}
        </div>
      </div>

      {/* Resize handles */}
      {!windowData.isMaximized && (
        <>
          {resizeHandle('n', 'top-[-3px] left-[10px] right-[10px] h-[6px] cursor-n-resize')}
          {resizeHandle('s', 'bottom-[-3px] left-[10px] right-[10px] h-[6px] cursor-s-resize')}
          {resizeHandle('e', 'right-[-3px] top-[10px] bottom-[10px] w-[6px] cursor-e-resize')}
          {resizeHandle('w', 'left-[-3px] top-[10px] bottom-[10px] w-[6px] cursor-w-resize')}
          {resizeHandle('ne', 'top-[-3px] right-[-3px] w-[10px] h-[10px] cursor-ne-resize')}
          {resizeHandle('nw', 'top-[-3px] left-[-3px] w-[10px] h-[10px] cursor-nw-resize')}
          {resizeHandle('se', 'bottom-[-3px] right-[-3px] w-[12px] h-[12px] cursor-se-resize')}
          {resizeHandle('sw', 'bottom-[-3px] left-[-3px] w-[10px] h-[10px] cursor-sw-resize')}
        </>
      )}
    </motion.div>
  )
}
