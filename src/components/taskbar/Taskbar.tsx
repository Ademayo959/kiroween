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

      <div
        className="absolute bottom-0 left-0 right-0 h-[30px] flex items-stretch z-[9999]"
        style={{
          background: 'linear-gradient(180deg, #245EDC 0%, #3B82C4 9%, #4A8FE0 18%, #3B82C4 92%, #2B68C8 100%)',
          borderTop: '1px solid #1A4FBC',
        }}
      >
        {/* Start button */}
        <StartButton />

        {/* Divider */}
        <div
          className="w-[2px] my-[2px]"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.5), rgba(0,0,0,0.15))',
          }}
        />

        {/* Task buttons */}
        <div className="flex-1 flex items-center gap-[3px] px-1 overflow-hidden">
          {windows.map((w) => {
            const isFocused = w.zIndex === highestZ && !w.isMinimized
            return (
              <button
                key={w.id}
                onClick={() => handleTaskClick(w.id, w.isMinimized, isFocused)}
                className="h-[24px] min-w-[120px] max-w-[160px] flex items-center gap-1.5 px-2 rounded-[3px] text-[11px] transition-colors"
                style={{
                  background: isFocused
                    ? 'linear-gradient(180deg, #1E52B8 0%, #3B82C4 100%)'
                    : 'linear-gradient(180deg, #3B82C4 0%, #4A8FE0 60%, #3B82C4 100%)',
                  border: `1px solid ${isFocused ? '#0E3A8C' : 'rgba(255,255,255,0.3)'}`,
                  boxShadow: isFocused
                    ? 'inset 1px 1px 3px rgba(0,0,0,0.4)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.3)',
                  color: isFocused ? '#FFFFFF' : '#E8F0FF',
                }}
              >
                <img src={w.icon} alt="" width={14} height={14} draggable={false} style={{ flexShrink: 0 }} />
                <span className="truncate">{w.title}</span>
              </button>
            )
          })}
        </div>

        {/* System tray */}
        <div
          className="flex items-center gap-1.5 px-2 h-full"
          style={{
            background: 'linear-gradient(180deg, #0D9BFB 0%, #16A5F5 10%, #0B95F0 90%, #0878C8 100%)',
            borderLeft: '1px solid #1470C8',
            boxShadow: 'inset 1px 0 0 rgba(255,255,255,0.4)',
            borderRadius: '0 0 0 0',
          }}
        >
          <span className="text-[12px]" title="Network">📶</span>
          <span className="text-[12px]" title="Volume">🔊</span>
          <span
            className="text-[11px] text-white px-1"
            style={{ textShadow: '1px 1px 1px rgba(0,0,0,0.4)' }}
          >
            {formatTime(time)}
          </span>
        </div>
      </div>
    </>
  )
}
