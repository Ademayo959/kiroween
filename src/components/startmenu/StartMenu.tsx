import { motion } from 'framer-motion'
import { useSystemStore } from '../../store/systemStore'
import { useWindowStore, type AppId } from '../../store/windowStore'
import { useEffect, useRef, useState } from 'react'

// ── Left column: pinned (large) + separator + recent (small) ──────────────
interface PinnedItem { id: AppId; label: string; sub: string; iconSrc: string }
interface RecentItem  { id: AppId; label: string; iconSrc: string }

const PINNED: PinnedItem[] = [
  { id: 'internet-explorer', label: 'Internet',        sub: 'Internet Explorer', iconSrc: '/icons/internet-explorer.png' },
  { id: 'notepad',           label: 'E-mail',          sub: 'Outlook Express',   iconSrc: '/icons/outlook-express.png'   },
]

const RECENT: RecentItem[] = [
  { id: 'file-explorer',        label: 'My Documents',    iconSrc: '/icons/my-documents.png'         },
  { id: 'my-computer',          label: 'My Computer',     iconSrc: '/icons/my-computer.png'          },
  { id: 'calculator',           label: 'Calculator',      iconSrc: '/icons/calculator.png'           },
  { id: 'clippy',               label: 'Clippy (AI)',     iconSrc: '/icons/clippy.png'               },
  { id: 'kiro',                 label: 'Kiro Studio',     iconSrc: '/icons/kiro.svg'                 },
  { id: 'cmd',                  label: 'Command Prompt',  iconSrc: '/icons/command-prompt.png'       },
  { id: 'windows-media-player', label: 'Media Player',    iconSrc: '/icons/windows-media-player.svg' },
  { id: 'paint',                label: 'Paint',           iconSrc: '/icons/paint.png'                },
  { id: 'winamp',               label: 'Winamp',          iconSrc: '/icons/winamp.png'               },
]

// ── Right column ─────────────────────────────────────────────────────────
interface RightItem {
  id: AppId
  label: string
  iconSrc: string
  arrow?: boolean    // show ► submenu arrow
  separator?: boolean // thin separator ABOVE this item
}

const RIGHT: RightItem[] = [
  { id: 'my-documents',      label: 'My Documents',                iconSrc: '/icons/my-documents.png'       },
  { id: 'my-documents',      label: 'My Recent Documents',         iconSrc: '/icons/recent-documents.png',  arrow: true },
  { id: 'file-explorer',     label: 'My Pictures',                 iconSrc: '/icons/my-pictures.png'        },
  { id: 'file-explorer',     label: 'My Music',                    iconSrc: '/icons/my-music.png'           },
  { id: 'my-computer',       label: 'My Computer',                 iconSrc: '/icons/my-computer.png'        },
  { id: 'my-computer',       label: 'Control Panel',               iconSrc: '/icons/control-panel.png',     separator: true },
  { id: 'my-computer',       label: 'Set Program Access\nand Defaults', iconSrc: '/icons/default-programs.png' },
  { id: 'my-computer',       label: 'Printers and Faxes',          iconSrc: '/icons/printers-and-faxes.png' },
  { id: 'my-computer',       label: 'Help and Support',            iconSrc: '/icons/help-and-support.png',  separator: true },
  { id: 'my-computer',       label: 'Search',                      iconSrc: '/icons/search.png'             },
  { id: 'my-computer',       label: 'Run…',                        iconSrc: '/icons/run.png'                },
]

export default function StartMenu() {
  const closeStartMenu = useSystemStore((s) => s.closeStartMenu)
  const openWindow     = useWindowStore((s) => s.openWindow)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) closeStartMenu()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [closeStartMenu])

  const handleOpen = (id: AppId) => { openWindow(id); closeStartMenu() }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.1 }}
      style={{
        position: 'absolute',
        bottom: 30,
        left: 0,
        width: 390,
        zIndex: 9998,
        borderRadius: '8px 8px 0 0',
        border: '1px solid #0a3285',
        boxShadow: '3px -3px 12px rgba(0,0,0,0.5), -1px 0 6px rgba(0,0,0,0.3)',
        overflow: 'hidden',
        fontFamily: 'Tahoma, sans-serif',
      }}
    >
      {/* ── HEADER ── */}
      <Header />

      {/* ── BODY ── */}
      <div style={{ display: 'flex', background: '#fff' }}>

        {/* LEFT COLUMN — pure white */}
        <div style={{
          flex: 1,
          background: '#ffffff',
          borderRight: '1px solid #7a9fd4',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {/* Pinned — large rows */}
          <div style={{ paddingTop: 6 }}>
            {PINNED.map((item) => (
              <PinnedRow key={item.label} item={item} onOpen={handleOpen} />
            ))}
          </div>

          {/* Separator */}
          <ColumnSeparator />

          {/* Recent — small rows */}
          <div style={{ flex: 1, paddingBottom: 4 }}>
            {RECENT.map((item) => (
              <RecentRow key={item.label} item={item} onOpen={handleOpen} />
            ))}
          </div>

          {/* All Programs row */}
          <ColumnSeparator />
          <AllPrograms />
        </div>

        {/* RIGHT COLUMN — solid XP blue */}
        <div style={{
          width: 160,
          background: 'linear-gradient(to bottom, #4580c8 0%, #3a6bbf 6%, #3568bc 94%, #3060b0 100%)',
          paddingTop: 4,
          paddingBottom: 4,
          flexShrink: 0,
        }}>
          {RIGHT.map((item, i) => (
            <RightRow key={i} item={item} onOpen={handleOpen} />
          ))}
        </div>
      </div>

      {/* ── FOOTER ── */}
      <Footer onClose={closeStartMenu} />
    </motion.div>
  )
}

// ── Header ────────────────────────────────────────────────────────────────
function Header() {
  return (
    <div style={{
      /* XP header: dark navy at top, bright band ~15%, then medium royal blue body */
      background: 'linear-gradient(to bottom, #1428a8 0%, #1c3fc8 3%, #2a5bd4 8%, #1e4ec8 15%, #1a44be 60%, #163db8 100%)',
      borderBottom: '2px solid #0a1e80',
      /* Inner top highlight */
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15)',
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '8px 10px',
      minHeight: 54,
    }}>
      {/* Avatar — chess king from holylance pack */}
      <div style={{
        width: 42,
        height: 42,
        borderRadius: 3,
        overflow: 'hidden',
        border: '2px solid rgba(255,255,255,0.7)',
        flexShrink: 0,
        background: '#8ba8c8',
      }}>
        <img
          src="/icons/my-computer.png"
          alt="User"
          width={42}
          height={42}
          style={{ objectFit: 'cover', filter: 'hue-rotate(180deg) saturate(0.4) brightness(1.4)' }}
          draggable={false}
        />
      </div>
      <span style={{
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
        fontFamily: 'Tahoma, sans-serif',
        textShadow: '1px 1px 2px rgba(0,0,0,0.5)',
      }}>
        Administrator
      </span>
    </div>
  )
}

// ── Pinned row (large icon, bold label + sub-label) ───────────────────────
function PinnedRow({ item, onOpen }: { item: PinnedItem; onOpen: (id: AppId) => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={() => onOpen(item.id)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '4px 6px',
        background: hover
          ? 'linear-gradient(to bottom, #4580d8 0%, #2d60c0 100%)'
          : 'transparent',
        border: 'none',
        outline: hover ? '1px solid #7aaae8' : '1px solid transparent',
        borderRadius: 3,
        cursor: 'default',
        textAlign: 'left',
        margin: '1px 2px',
        boxSizing: 'border-box',
      }}
    >
      <img src={item.iconSrc} alt="" width={32} height={32} draggable={false} style={{ flexShrink: 0 }} />
      <div>
        <div style={{ fontSize: 12, fontWeight: 'bold', color: hover ? '#fff' : '#000', lineHeight: 1.3 }}>
          {item.label}
        </div>
        <div style={{ fontSize: 11, color: hover ? '#c8dcff' : '#555', lineHeight: 1.2 }}>
          {item.sub}
        </div>
      </div>
    </button>
  )
}

// ── Recent row (small icon, single label) ─────────────────────────────────
function RecentRow({ item, onOpen }: { item: RecentItem; onOpen: (id: AppId) => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={() => onOpen(item.id)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '3px 6px',
        background: hover
          ? 'linear-gradient(to bottom, #4580d8 0%, #2d60c0 100%)'
          : 'transparent',
        border: 'none',
        outline: hover ? '1px solid #7aaae8' : '1px solid transparent',
        borderRadius: 3,
        cursor: 'default',
        textAlign: 'left',
        margin: '1px 2px',
        boxSizing: 'border-box',
      }}
    >
      <img src={item.iconSrc} alt="" width={24} height={24} draggable={false} style={{ flexShrink: 0 }} />
      <span style={{ fontSize: 12, color: hover ? '#fff' : '#000' }}>{item.label}</span>
    </button>
  )
}

// ── Right column row ───────────────────────────────────────────────────────
function RightRow({ item, onOpen }: { item: RightItem; onOpen: (id: AppId) => void }) {
  const [hover, setHover] = useState(false)
  return (
    <>
      {item.separator && (
        <div style={{ margin: '3px 4px', borderTop: '1px solid #2a52a8', borderBottom: '1px solid #5080d8' }} />
      )}
      <button
        onClick={() => onOpen(item.id)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 6px',
          background: hover
            ? 'linear-gradient(to bottom, #5a90e0 0%, #3870c8 100%)'
            : 'transparent',
          border: 'none',
          outline: hover ? '1px solid #90bef8' : '1px solid transparent',
          borderRadius: 3,
          cursor: 'default',
          textAlign: 'left',
          margin: '1px 2px',
          boxSizing: 'border-box',
        }}
      >
        <img src={item.iconSrc} alt="" width={20} height={20} draggable={false} style={{ flexShrink: 0 }} />
        <span style={{
          fontSize: 11,
          /* Right col is blue so text is always white, brighter on hover */
          color: hover ? '#ffffff' : '#e8f0ff',
          flex: 1,
          whiteSpace: 'pre-line',
          lineHeight: 1.25,
          textShadow: '1px 1px 1px rgba(0,0,30,0.5)',
        }}>
          {item.label}
        </span>
        {item.arrow && (
          <span style={{ fontSize: 9, color: hover ? '#fff' : '#c0d8ff', marginLeft: 2 }}>▶</span>
        )}
      </button>
    </>
  )
}

// ── All Programs ──────────────────────────────────────────────────────────
function AllPrograms() {
  const [hover, setHover] = useState(false)
  return (
    <div style={{ padding: '4px 4px 6px' }}>
      <button
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 6px',
          background: hover
            ? 'linear-gradient(to bottom, #4580d8 0%, #2d60c0 100%)'
            : 'transparent',
          border: 'none',
          outline: hover ? '1px solid #7aaae8' : '1px solid transparent',
          borderRadius: 3,
          cursor: 'default',
          boxSizing: 'border-box',
        }}
      >
        <span style={{
          fontSize: 12,
          fontWeight: 'bold',
          color: hover ? '#fff' : '#000',
          flex: 1,
          textAlign: 'left',
        }}>
          All Programs
        </span>
        <span style={{
          fontSize: 11,
          color: hover ? '#fff' : '#1a6600',
          fontWeight: 'bold',
        }}>▶</span>
      </button>
    </div>
  )
}

// ── Column separator (inset double-line) ─────────────────────────────────
function ColumnSeparator() {
  return (
    <div style={{ margin: '2px 0' }}>
      <div style={{ borderTop: '1px solid #d8d8d8' }} />
      <div style={{ borderTop: '1px solid #ffffff' }} />
    </div>
  )
}

// ── Footer ────────────────────────────────────────────────────────────────
function Footer({ onClose }: { onClose: () => void }) {
  const logOff = useSystemStore((s) => s.logOff)
  return (
    <div style={{
      background: 'linear-gradient(to bottom, #1428a8 0%, #1c3fc8 3%, #2a5bd4 8%, #1e4ec8 15%, #1a44be 60%, #163db8 100%)',
      borderTop: '2px solid #0a1e80',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 4,
      padding: '5px 8px',
    }}>
      <FooterBtn iconSrc="/icons/logout.png"   label="Log Off"           onClick={logOff} />
      <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.25)', margin: '0 4px' }} />
      <FooterBtn iconSrc="/icons/turn-off.png" label="Turn Off Computer" onClick={onClose} />
    </div>
  )
}

function FooterBtn({ iconSrc, label, onClick }: { iconSrc: string; label: string; onClick: () => void }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        padding: '3px 8px',
        background: hover ? 'rgba(255,255,255,0.2)' : 'transparent',
        border: hover ? '1px solid rgba(255,255,255,0.4)' : '1px solid transparent',
        borderRadius: 3,
        cursor: 'default',
      }}
    >
      <img src={iconSrc} alt="" width={22} height={22} draggable={false} style={{ flexShrink: 0 }} />
      <span style={{
        fontSize: 11,
        color: '#fff',
        fontFamily: 'Tahoma, sans-serif',
        textShadow: '1px 1px 1px rgba(0,0,0,0.5)',
      }}>
        {label}
      </span>
    </button>
  )
}
