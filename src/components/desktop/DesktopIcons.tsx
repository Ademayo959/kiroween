import { useState } from 'react'
import { useWindowStore, type AppId } from '../../store/windowStore'

interface DesktopIcon {
  id: AppId
  label: string
  iconSrc: string
  shortcut?: boolean
  col: number
  row: number
}

const COL_W = 80
const ROW_H = 76
const PAD_X = 10
const PAD_Y = 10

const ICONS: DesktopIcon[] = [
  { id: 'my-documents',      label: 'My Documents',      iconSrc: '/icons/my-documents.png',      col: 0, row: 0 },
  { id: 'my-computer',       label: 'My Computer',       iconSrc: '/icons/my-computer.png',       col: 0, row: 1 },
  { id: 'file-explorer',     label: 'My Files',          iconSrc: '/icons/file-explorer.png',     col: 0, row: 2 },
  { id: 'internet-explorer', label: 'Internet Explorer', iconSrc: '/icons/internet-explorer.png', col: 0, row: 3 },
  { id: 'recycle-bin',       label: 'Recycle Bin',       iconSrc: '/icons/recycle-bin.png',       col: 0, row: 4 },
  { id: 'notepad',           label: 'Notepad',           iconSrc: '/icons/notepad.png',           col: 0, row: 5 },
  { id: 'calculator',        label: 'Calculator',        iconSrc: '/icons/calculator.png',        col: 0, row: 6 },
  { id: 'clippy',            label: 'Clippy (AI)',       iconSrc: '/icons/clippy.svg',            col: 0, row: 7 },
  { id: 'winamp',            label: 'Winamp',            iconSrc: '/icons/winamp.svg',            col: 1, row: 0 },
  { id: 'solitaire',         label: 'Solitaire',         iconSrc: '/icons/solitaire.svg',         col: 1, row: 1 },
]

export default function DesktopIcons() {
  const openWindow = useWindowStore((s) => s.openWindow)
  const [selectedId, setSelectedId] = useState<AppId | null>(null)

  return (
    <div className="absolute inset-0 pb-[30px] pointer-events-none">
      {ICONS.map((icon) => (
        <DesktopIconItem
          key={icon.id}
          icon={icon}
          isSelected={selectedId === icon.id}
          onClick={() => setSelectedId(icon.id)}
          onDoubleClick={() => { openWindow(icon.id); setSelectedId(null) }}
        />
      ))}
    </div>
  )
}

function DesktopIconItem({
  icon,
  isSelected,
  onClick,
  onDoubleClick,
}: {
  icon: DesktopIcon
  isSelected: boolean
  onClick: () => void
  onDoubleClick: () => void
}) {
  const x = PAD_X + icon.col * COL_W
  const y = PAD_Y + icon.row * ROW_H

  return (
    <div
      className="absolute flex flex-col items-center gap-[3px] w-[72px] p-1 pointer-events-auto cursor-pointer select-none"
      style={{
        top: y,
        left: x,
        background: isSelected ? 'rgba(49,96,200,0.35)' : 'transparent',
        outline: isSelected ? '1px dotted rgba(255,255,255,0.9)' : 'none',
        borderRadius: 2,
      }}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
    >
      {/* Icon + optional shortcut arrow overlay */}
      <div className="relative" style={{ width: 28, height: 28 }}>
        <img
          src={icon.iconSrc}
          alt={icon.label}
          width={28}
          height={28}
          draggable={false}
          style={{
            filter: isSelected
              ? 'brightness(0.75) saturate(0.8) sepia(0.3)'
              : 'drop-shadow(1px 2px 3px rgba(0,0,0,0.6))',
            imageRendering: 'crisp-edges',
            display: 'block',
          }}
        />
        {icon.shortcut && (
          <img
            src="/icons/shortcut-arrow.svg"
            alt=""
            aria-hidden="true"
            width={12}
            height={12}
            draggable={false}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              imageRendering: 'crisp-edges',
              pointerEvents: 'none',
            }}
          />
        )}
      </div>

      <span
        className="text-[11px] text-center leading-tight"
        style={{
          color: '#FFFFFF',
          textShadow: '1px 1px 2px rgba(0,0,0,0.95), -1px -1px 2px rgba(0,0,0,0.95)',
          background: isSelected ? 'rgba(49,96,200,0.7)' : 'transparent',
          padding: isSelected ? '1px 3px' : '0',
          borderRadius: 2,
          wordBreak: 'break-word',
          maxWidth: 70,
        }}
      >
        {icon.label}
      </span>
    </div>
  )
}
