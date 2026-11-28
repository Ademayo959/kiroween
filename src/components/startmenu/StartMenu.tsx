import { motion } from 'framer-motion'
import { useSystemStore } from '../../store/systemStore'
import { useWindowStore, type AppId } from '../../store/windowStore'
import { useEffect, useRef } from 'react'

interface MenuItem {
  id: AppId
  label: string
  iconSrc: string
  description?: string
}

const PINNED: MenuItem[] = [
  { id: 'internet-explorer', label: 'Internet Explorer', iconSrc: '/icons/internet-explorer.svg', description: 'The Internet' },
  { id: 'notepad',           label: 'Notepad',           iconSrc: '/icons/notepad.svg',           description: 'Text editor' },
]

const RECENT: MenuItem[] = [
  { id: 'file-explorer', label: 'My Documents', iconSrc: '/icons/file-explorer.svg' },
  { id: 'calculator',    label: 'Calculator',   iconSrc: '/icons/calculator.svg' },
  { id: 'clippy',        label: 'Clippy (AI)',  iconSrc: '/icons/clippy.svg' },
  { id: 'my-computer',   label: 'My Computer',  iconSrc: '/icons/my-computer.svg' },
]

const RIGHT_LINKS: { label: string; iconSrc: string; id: AppId; separator?: boolean }[] = [
  { label: 'My Documents', iconSrc: '/icons/my-documents.svg',      id: 'my-documents' },
  { label: 'My Pictures',  iconSrc: '/icons/folder.svg',            id: 'file-explorer' },
  { label: 'My Music',     iconSrc: '/icons/folder.svg',            id: 'file-explorer' },
  { label: 'My Computer',  iconSrc: '/icons/my-computer.svg',       id: 'my-computer',   separator: true },
  { label: 'Control Panel',iconSrc: '/icons/my-computer.svg',       id: 'my-computer' },
  { label: 'Notepad',      iconSrc: '/icons/notepad.svg',           id: 'notepad',       separator: true },
  { label: 'Calculator',   iconSrc: '/icons/calculator.svg',        id: 'calculator' },
  { label: 'Recycle Bin',  iconSrc: '/icons/recycle-bin.svg',       id: 'recycle-bin',   separator: true },
]

export default function StartMenu() {
  const closeStartMenu = useSystemStore((s) => s.closeStartMenu)
  const openWindow = useWindowStore((s) => s.openWindow)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        closeStartMenu()
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [closeStartMenu])

  const handleOpen = (id: AppId) => {
    openWindow(id)
    closeStartMenu()
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.12 }}
      className="absolute bottom-[30px] left-0 z-[9998]"
      style={{
        width: 460,
        borderRadius: '8px 8px 0 0',
        border: '1px solid #2457BC',
        boxShadow: '4px 0 16px rgba(0,0,0,0.5)',
        overflow: 'hidden',
      }}
    >
      {/* ── Header ── */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{
          background: 'linear-gradient(180deg, #1740B0 0%, #2457BC 60%, #2F60C8 100%)',
          borderBottom: '2px solid #0A2A8A',
          minHeight: 64,
        }}
      >
        <div
          className="w-12 h-12 rounded-sm flex items-center justify-center text-3xl flex-shrink-0"
          style={{
            background: 'linear-gradient(135deg, #E8F4FF 0%, #B8D8F8 100%)',
            border: '2px solid rgba(255,255,255,0.6)',
            boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
          }}
        >
          👤
        </div>
        <div>
          <div
            className="text-white font-bold text-[16px]"
            style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.6)' }}
          >
            User
          </div>
          <div className="text-blue-200 text-[10px]">Re:OS Professional</div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex" style={{ background: '#ECE9D8', minHeight: 380 }}>

        {/* Left column */}
        <div className="flex-1 border-r-2 border-[#C0BDB4] flex flex-col min-w-0">

          {/* Pinned apps */}
          <div className="pt-1">
            {PINNED.map((item) => (
              <LargeRow key={item.id} item={item} onOpen={handleOpen} />
            ))}
          </div>

          <Separator />

          {/* Recent / frequent */}
          <div>
            {RECENT.map((item) => (
              <SmallRow key={item.id} item={item} onOpen={handleOpen} />
            ))}
          </div>

          <div className="flex-1" />
          <Separator />

          {/* All Programs */}
          <div className="px-2 pb-2">
            <button
              className="w-full flex items-center gap-2 px-3 py-1.5 text-[12px] font-bold hover:bg-[#3160C8] hover:text-white group transition-colors rounded-sm"
            >
              <span className="text-[18px]">📂</span>
              <span className="group-hover:text-white text-black">All Programs</span>
              <span className="ml-auto text-[10px]">▶</span>
            </button>
          </div>
        </div>

        {/* Right column */}
        <div
          className="w-[180px] flex flex-col py-1 text-[12px] flex-shrink-0"
          style={{ background: '#D8D4C8' }}
        >
          {RIGHT_LINKS.map((item, i) => (
            <div key={i}>
              {item.separator && (
                <div className="mx-2 my-1 border-t border-[#A09D96]" />
              )}
              <button
                onClick={() => handleOpen(item.id)}
                className="w-full flex items-center gap-2 px-3 py-[5px] text-left hover:bg-[#3160C8] hover:text-white group transition-colors"
              >
                <img src={item.iconSrc} alt="" width={16} height={16} draggable={false} style={{ flexShrink: 0 }} />
                <span className="text-[12px] text-black group-hover:text-white truncate">
                  {item.label}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ── Footer ── */}
      <div
        className="flex items-center justify-end gap-1 px-3 py-2"
        style={{
          background: 'linear-gradient(180deg, #1740B0 0%, #2457BC 60%, #2F60C8 100%)',
          borderTop: '2px solid #0A2A8A',
        }}
      >
        <FooterBtn icon="🔒" label="Log Off" />
        <div className="w-px h-5 bg-blue-400 opacity-40 mx-1" />
        <FooterBtn icon="⏻" label="Turn Off Computer" />
      </div>
    </motion.div>
  )
}

function LargeRow({ item, onOpen }: { item: MenuItem; onOpen: (id: AppId) => void }) {
  return (
    <button
      onClick={() => onOpen(item.id)}
      className="w-full flex items-center gap-3 px-3 py-2 hover:bg-[#3160C8] group transition-colors"
    >
      <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} style={{ flexShrink: 0 }} />
      <div className="text-left min-w-0">
        <div className="text-[13px] font-bold group-hover:text-white truncate">{item.label}</div>
        {item.description && (
          <div className="text-[10px] text-[#555] group-hover:text-blue-100 truncate">
            {item.description}
          </div>
        )}
      </div>
    </button>
  )
}

function SmallRow({ item, onOpen }: { item: MenuItem; onOpen: (id: AppId) => void }) {
  return (
    <button
      onClick={() => onOpen(item.id)}
      className="w-full flex items-center gap-3 px-3 py-1.5 hover:bg-[#3160C8] group transition-colors"
    >
      <img src={item.iconSrc} alt="" width={20} height={20} draggable={false} style={{ flexShrink: 0 }} />
      <span className="text-[12px] group-hover:text-white truncate">{item.label}</span>
    </button>
  )
}

function Separator() {
  return (
    <div className="relative my-1 mx-0">
      <div className="border-t border-[#C0BDB4]" />
      <div className="border-t border-white absolute top-[1px] left-0 right-0" />
    </div>
  )
}

function FooterBtn({ icon, label }: { icon: string; label: string }) {
  return (
    <button
      className="flex items-center gap-2 px-3 py-1.5 rounded-sm text-[12px] text-white hover:bg-[rgba(255,255,255,0.2)] transition-colors"
      style={{ textShadow: '1px 1px 1px rgba(0,0,0,0.5)' }}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  )
}
