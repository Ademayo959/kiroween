import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useSystemStore } from '../../store/systemStore'
import { useWindowStore } from '../../store/windowStore'
import StartMenu from '../startmenu/StartMenu'
import StartButton from './StartButton'

export default function Taskbar() {
  const { windows, focusWindow, restoreWindow, minimizeWindow } = useWindowStore()
  const startMenuOpen = useSystemStore((s) => s.startMenuOpen)
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const formatTime = (d: Date) => {
    let h = d.getHours()
    const m = d.getMinutes().toString().padStart(2, '0')
    const ampm = h >= 12 ? 'PM' : 'AM'
    h = h % 12 || 12
    return `${h}:${m} ${ampm}`
  }

  const handleTaskClick = (id: string, isMinimized: boolean, isFocused: boolean) => {
    if (isMinimized) {
      restoreWindow(id)
    } else if (isFocused) {
      minimizeWindow(id)
    } else {
      focusWindow(id)
    }
  }

  const highestZ = Math.max(...windows.map((w) => w.zIndex), 0)

  return (
    <>
      <AnimatePresence>{startMenuOpen && <StartMenu />}</AnimatePresence>

      {/* ── Taskbar shell ── */}
      <div
        className="absolute bottom-0 left-0 right-0 flex items-stretch"
        style={{
          height: 30,
          background: 'var(--taskbar)',
          zIndex: 9999,
          /* 1px lighter highlight on very top edge */
          borderTop: '1px solid #5a9be8',
        }}
      >
        {/* Start button — flush left, no gap */}
        <StartButton />

        {/* Thin separator after start button */}
        <div
          style={{
            width: 2,
            margin: '3px 3px',
            background: 'linear-gradient(to bottom, rgba(255,255,255,0.3), rgba(0,0,0,0.2))',
            flexShrink: 0,
          }}
        />

        {/* ── Task buttons ── */}
        <div className="flex items-center gap-[3px] px-1 overflow-hidden" style={{ flex: 1 }}>
          {windows.map((w) => {
            const isFocused = w.zIndex === highestZ && !w.isMinimized
            return (
              <button
                key={w.id}
                onClick={() => handleTaskClick(w.id, w.isMinimized, isFocused)}
                style={{
                  height: 24,
                  minWidth: 120,
                  maxWidth: 160,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '0 8px',
                  borderRadius: 3,
                  fontFamily: 'Tahoma, sans-serif',
                  fontSize: 11,
                  color: isFocused ? '#ffffff' : '#e8f0ff',
                  background: isFocused
                    ? 'linear-gradient(to bottom, #1e52b8 0%, #2a62c8 100%)'
                    : 'linear-gradient(to bottom, #3578df 0%, #4a8fe0 60%, #3578df 100%)',
                  border: isFocused
                    ? '1px solid #0e3a8c'
                    : '1px solid rgba(255,255,255,0.28)',
                  boxShadow: isFocused
                    ? 'inset 1px 1px 3px rgba(0,0,0,0.4)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.3)',
                  cursor: 'default',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <img
                  src={w.icon}
                  alt=""
                  width={14}
                  height={14}
                  draggable={false}
                  style={{ flexShrink: 0 }}
                />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {w.title}
                </span>
              </button>
            )
          })}
        </div>

        {/* ── System tray ── */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '0 8px',
            height: '100%',
            flexShrink: 0,
            background: 'var(--tray)',
            /* Left border: 1px dark + 1px inner highlight */
            borderLeft: '1px solid #1042af',
            boxShadow: 'inset 1px 0 0 rgba(255,255,255,0.35)',
          }}
        >
          <span style={{ fontSize: 12 }} title="Network">📶</span>
          <span style={{ fontSize: 12 }} title="Volume">🔊</span>
          <span
            style={{
              fontFamily: 'Tahoma, sans-serif',
              fontSize: 11,
              color: '#ffffff',
              padding: '0 4px',
              whiteSpace: 'nowrap',
              textShadow: '1px 1px 1px rgba(0,0,0,0.4)',
            }}
          >
            {formatTime(time)}
          </span>
        </div>
      </div>
    </>
  )
}
