import { type ReactNode, useEffect, useRef } from 'react'
import { useSystemStore } from '../../store/systemStore'
import bgImage from '../../assets/icons/bg.jpeg'

interface DesktopProps {
  children: ReactNode
}

export default function Desktop({ children }: DesktopProps) {
  const closeStartMenu = useSystemStore((s) => s.closeStartMenu)
  const desktopRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const showMenu = (event: MouseEvent) => {
      if (!desktopRef.current?.contains(event.target as Node)) return
      if ((event.target as HTMLElement).closest('[data-xp-window]')) return
      event.preventDefault()
      window.dispatchEvent(new CustomEvent('desktop-context', { detail: { x: event.clientX, y: event.clientY } }))
    }
    window.addEventListener('contextmenu', showMenu)
    return () => window.removeEventListener('contextmenu', showMenu)
  }, [])

  return (
    <div
      ref={desktopRef}
      className="absolute inset-0 overflow-hidden"
      style={{
        backgroundImage: `url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeStartMenu()
      }}
    >
      {/* Keep the desktop branding quiet so it does not compete with the icons. */}
      <div
        className="absolute bottom-[38px] right-[12px] max-w-[min(38vw,320px)] overflow-hidden text-ellipsis whitespace-nowrap text-right pointer-events-none select-none max-[600px]:hidden"
        data-desktop-branding="true"
        style={{
          zIndex: 1,
          color: 'rgba(255,255,255,0.78)',
          fontSize: 10,
          lineHeight: 1.4,
          textShadow: '1px 1px 2px rgba(0,0,0,0.7)',
        }}
      >
        Time passes. Memories remain.
      </div>

      {children}
    </div>
  )
}
