import { type ReactNode } from 'react'
import { useSystemStore } from '../../store/systemStore'
import bgImage from '../../assets/icons/bg.jpeg'

interface DesktopProps {
  children: ReactNode
}

export default function Desktop({ children }: DesktopProps) {
  const closeStartMenu = useSystemStore((s) => s.closeStartMenu)

  return (
    <div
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
      {/* Re:OS watermark — bottom right */}
      <div
        className="absolute bottom-[38px] right-[12px] text-right pointer-events-none select-none"
        style={{ zIndex: 1 }}
      >
        <p style={{ color: 'rgba(255,255,255,0.78)', fontSize: 11, lineHeight: '1.7', textShadow: '1px 1px 2px rgba(0,0,0,0.6)' }}>
          Time passes. Memories remain.
        </p>
        <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 11, lineHeight: '1.7', textShadow: '1px 1px 2px rgba(0,0,0,0.6)' }}>
          Re:OS — A resurrection of the classic desktop experience.
        </p>
        <p style={{ color: 'rgba(255,255,255,0.48)', fontSize: 10, lineHeight: '1.7', textShadow: '1px 1px 2px rgba(0,0,0,0.6)' }}>
          Built for Kiroween Hackathon 2024 · Powered by AI
        </p>
      </div>

      {children}
    </div>
  )
}
