import { useEffect, useRef, useState } from 'react'
import { useWindowStore, type AppId } from '../../store/windowStore'
import { createFile } from '../../store/fileSystem'
import { useNotepadStore } from '../../store/notepadStore'

interface DesktopIcon { id: AppId; label: string; iconSrc: string; col: number; row: number }
type Point = { x: number; y: number }
const COL_W = 80, ROW_H = 76, PAD_X = 10, PAD_Y = 10
const ICONS: DesktopIcon[] = [
  { id: 'my-documents',         label: 'My Documents',       iconSrc: '/icons/my-documents.png',         col: 0, row: 0 },
  { id: 'my-computer',          label: 'My Computer',        iconSrc: '/icons/my-computer.png',          col: 0, row: 1 },
  { id: 'file-explorer',        label: 'My Files',           iconSrc: '/icons/file-explorer.png',        col: 0, row: 2 },
  { id: 'internet-explorer',    label: 'Internet Explorer',  iconSrc: '/icons/internet-explorer.png',    col: 0, row: 3 },
  { id: 'recycle-bin',          label: 'Recycle Bin',        iconSrc: '/icons/recycle-bin.png',          col: 0, row: 4 },
  { id: 'notepad',              label: 'Notepad',            iconSrc: '/icons/notepad.png',              col: 0, row: 5 },
  { id: 'calculator',           label: 'Calculator',         iconSrc: '/icons/calculator.png',           col: 0, row: 6 },
  { id: 'clippy',               label: 'Clippy (AI)',        iconSrc: '/icons/clippy.png',               col: 0, row: 7 },
  { id: 'winamp',               label: 'Winamp',             iconSrc: '/icons/winamp.png',               col: 1, row: 0 },
  { id: 'solitaire',            label: 'Solitaire',          iconSrc: '/icons/solitaire.png',            col: 1, row: 1 },
  { id: 'cmd',                  label: 'Command Prompt',     iconSrc: '/icons/command-prompt.png',       col: 1, row: 2 },
  { id: 'windows-media-player', label: 'Media Player',       iconSrc: '/icons/windows-media-player.svg', col: 1, row: 3 },
  { id: 'paint',                label: 'Paint',              iconSrc: '/icons/paint.png',                col: 1, row: 4 },
  { id: 'kiro',                 label: 'Kiro Studio',        iconSrc: '/icons/kiro.svg',                 col: 2, row: 0 },
]
const loadPositions = (): Record<string, Point> => { try { return JSON.parse(localStorage.getItem('reos-desktop-icon-positions') || '{}') } catch { return {} } }

export default function DesktopIcons() {
  const openWindow = useWindowStore((s) => s.openWindow)
  const setNotepadContent = useNotepadStore((s) => s.setContent)
  const newNotepadFile = useNotepadStore((s) => s.newFile)
  const [selected, setSelected] = useState<AppId | null>(null)
  const [positions, setPositions] = useState(loadPositions)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)

  // Recover icons dragged beyond the visible desktop after their position was saved.
  useEffect(() => {
    const bounds = root.current?.getBoundingClientRect()
    const winamp = positions.winamp
    if (!bounds || !winamp || (winamp.x < bounds.width - 80 && winamp.y < bounds.height - 90)) return
    const next = { ...positions, winamp: { x: PAD_X + COL_W, y: PAD_Y } }
    localStorage.setItem('reos-desktop-icon-positions', JSON.stringify(next))
    setPositions(next)
  // Repair once on mount; user moves are handled by move().
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const down = () => setMenu(null)
    const context = (event: Event) => {
      const detail = (event as CustomEvent<{ x: number; y: number }>).detail
      const bounds = root.current?.getBoundingClientRect()
      if (bounds) setMenu({ x: detail.x - bounds.left, y: detail.y - bounds.top })
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('desktop-context', context)
    return () => { window.removeEventListener('pointerdown', down); window.removeEventListener('desktop-context', context) }
  }, [])
  const open = (id: AppId) => { openWindow(id); setSelected(null); setMenu(null) }
  const move = (id: AppId, x: number, y: number) => setPositions((old) => {
    const bounds = root.current?.getBoundingClientRect()
    const next = { ...old, [id]: {
      x: Math.max(0, Math.min(x, (bounds?.width ?? window.innerWidth) - 80)),
      y: Math.max(0, Math.min(y, (bounds?.height ?? window.innerHeight) - 90)),
    } }
    localStorage.setItem('reos-desktop-icon-positions', JSON.stringify(next))
    return next
  })
  const createNote = () => {
    const file = createFile('my-docs', `New Text Document ${new Date().toLocaleTimeString().replaceAll(':', '-')}.txt`)
    newNotepadFile(); setNotepadContent('')
    if (file) { useNotepadStore.getState().openFile(file.id); open('notepad') }
  }
  const arrange = () => {
    const next: Record<string, Point> = {}
    ICONS.forEach((i) => { next[i.id] = { x: PAD_X + i.col * COL_W, y: PAD_Y + i.row * ROW_H } })
    localStorage.setItem('reos-desktop-icon-positions', JSON.stringify(next)); setPositions(next); setMenu(null)
  }

  return <div ref={root} className="absolute inset-0 pb-[30px] pointer-events-none" onContextMenu={(e) => {
    e.preventDefault(); const bounds = root.current!.getBoundingClientRect(); setMenu({ x: e.clientX - bounds.left, y: e.clientY - bounds.top }); setSelected(null)
  }} onPointerDown={(e) => { if (e.target === root.current) { setSelected(null); setMenu(null) } }}>
    {ICONS.map((icon) => <DesktopIconItem key={icon.id} icon={icon} position={positions[icon.id] ?? { x: PAD_X + icon.col * COL_W, y: PAD_Y + icon.row * ROW_H }} selected={selected === icon.id} onSelect={() => setSelected(icon.id)} onOpen={() => open(icon.id)} onMove={(x,y) => move(icon.id,x,y)} onContext={(x,y) => setMenu({ x, y })} />)}
    {menu && <div className="absolute z-[9999] pointer-events-auto min-w-[188px] py-1 text-[12px] text-black" style={{ left: Math.min(menu.x, Math.max(0, (root.current?.clientWidth ?? 400) - 195)), top: Math.min(menu.y, Math.max(0, (root.current?.clientHeight ?? 400) - 165)), background: '#F5F4EA', border: '1px solid #777', boxShadow: '2px 3px 7px #0008', fontFamily: 'Tahoma, sans-serif' }} onContextMenu={(e) => e.preventDefault()}>
      <div className="px-3 py-1 text-[10px] text-gray-500 border-b border-gray-300 mb-1">Desktop</div>
      <MenuItem label="Arrange Icons" onClick={arrange} />
      <MenuItem label="Refresh" onClick={() => { setSelected(null); setMenu(null) }} />
      <div className="my-1 border-t border-gray-300" />
      <MenuItem label="New Text Document" onClick={createNote} />
      <MenuItem label="Open Notepad" onClick={() => { newNotepadFile(); setNotepadContent(''); open('notepad') }} />
      <MenuItem label="Open My Documents" onClick={() => open('my-documents')} />
    </div>}
  </div>
}

function MenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  return <button className="block w-full text-left px-5 py-[5px] hover:bg-[#316AC5] hover:text-white" onPointerDown={(e) => e.stopPropagation()} onClick={onClick}>{label}</button>
}

function DesktopIconItem({ icon, position, selected, onSelect, onOpen, onMove, onContext }: { icon: DesktopIcon; position: Point; selected: boolean; onSelect: () => void; onOpen: () => void; onMove: (x:number,y:number) => void; onContext: (x:number,y:number) => void }) {
  const dragged = useRef(false)
  const origin = useRef({ pointerX: 0, pointerY: 0, x: position.x, y: position.y })
  return <div className="absolute flex flex-col items-center gap-[3px] w-[72px] p-1 pointer-events-auto cursor-pointer select-none rounded-sm transition-[background,box-shadow] duration-100 hover:bg-[#4b8ee755] hover:drop-shadow-[0_0_5px_#b9dcff]" style={{ top: position.y, left: position.x, background: selected ? 'rgba(49,96,200,0.4)' : undefined, outline: selected ? '1px dotted rgba(255,255,255,0.95)' : undefined, touchAction: 'none' }} onPointerDown={(e) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId); dragged.current = false; origin.current = { pointerX: e.clientX, pointerY: e.clientY, x: position.x, y: position.y }; onSelect()
  }} onPointerMove={(e) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - origin.current.pointerX, dy = e.clientY - origin.current.pointerY
    if (Math.abs(dx) + Math.abs(dy) > 5) dragged.current = true
    if (dragged.current) onMove(origin.current.x + dx, origin.current.y + dy)
  }} onPointerUp={() => { if (dragged.current) setTimeout(() => { dragged.current = false }, 0) }} onDoubleClick={() => { if (!dragged.current) onOpen() }} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); const bounds = e.currentTarget.parentElement!.getBoundingClientRect(); onContext(e.clientX - bounds.left, e.clientY - bounds.top) }}>
    <div className="relative" style={{ width: 32, height: 32 }}><img src={icon.iconSrc} alt={icon.label} width={32} height={32} draggable={false} className="block object-contain drop-shadow-[1px_2px_2px_#0009] transition-transform duration-100 group-hover:scale-105" style={{ imageRendering: 'crisp-edges' }} /></div>
    <span className="text-[11px] text-center leading-tight px-[2px] py-[1px] rounded-sm" style={{ color: '#fff', textShadow: '1px 1px 2px #000, -1px -1px 2px #000', wordBreak: 'break-word', maxWidth: 70 }}>{icon.label}</span>
  </div>
}
