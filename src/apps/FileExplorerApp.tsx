import { useState, useCallback, useEffect } from 'react'
import {
  getNode, listChildren, getDisplayPath, createFile, createFolder,
  emptyRecycleBin, restoreFromRecycleBin, moveToRecycleBin, renameNode,
  getFileContent, getVideoKey,
  type FsNode,
} from '../store/fileSystem'
import { useWindowStore } from '../store/windowStore'
import { useNotepadStore } from '../store/notepadStore'
import { useMediaStore } from '../store/mediaStore'

export interface FileExplorerAppProps { root?: string }

type LocationType = 'my-computer' | 'recycle-bin' | 'folder'
function getLocationType(id: string): LocationType {
  if (id === 'my-computer') return 'my-computer'
  if (id === 'recycle-bin') return 'recycle-bin'
  return 'folder'
}

interface TaskItem  { label: string; icon: string; action?: string }
interface TaskGroup { title: string; tasks: TaskItem[] }

const TASK_CONFIG: Record<LocationType, TaskGroup[]> = {
  folder: [
    { title: 'File and Folder Tasks', tasks: [
      { label: 'Make a new folder',        icon: '/icons/toolbar-new-folder.png', action: 'new-folder' },
      { label: 'Create a text document',   icon: '/icons/notepad.png',           action: 'new-text' },
      { label: 'Publish to the Web',       icon: '/icons/internet-explorer.png' },
      { label: 'Share this folder',        icon: '/icons/my-network.png' },
    ]},
    { title: 'Other Places', tasks: [
      { label: 'My Computer',      icon: '/icons/my-computer.png',  action: 'nav:my-computer' },
      { label: 'My Documents',     icon: '/icons/my-documents.png', action: 'nav:my-docs' },
      { label: 'Shared Documents', icon: '/icons/folder.png' },
      { label: 'My Network Places',icon: '/icons/my-network.png' },
    ]},
  ],
  'my-computer': [
    { title: 'System Tasks', tasks: [
      { label: 'View system information', icon: '/icons/my-computer.png' },
      { label: 'Add or remove programs',  icon: '/icons/control-panel.png' },
      { label: 'Change a setting',        icon: '/icons/control-panel.png' },
    ]},
    { title: 'Other Places', tasks: [
      { label: 'My Network Places', icon: '/icons/my-network.png' },
      { label: 'My Documents',      icon: '/icons/my-documents.png', action: 'nav:my-docs' },
      { label: 'Control Panel',     icon: '/icons/control-panel.png' },
    ]},
  ],
  'recycle-bin': [
    { title: 'Recycle Bin Tasks', tasks: [
      { label: 'Empty the Recycle Bin', icon: '/icons/recycle-bin.png',  action: 'empty-bin' },
      { label: 'Restore all items',     icon: '/icons/toolbar-back.png', action: 'restore-all' },
    ]},
    { title: 'Other Places', tasks: [
      { label: 'My Computer',  icon: '/icons/my-computer.png',  action: 'nav:my-computer' },
      { label: 'My Documents', icon: '/icons/my-documents.png', action: 'nav:my-docs' },
    ]},
  ],
}

export default function FileExplorerApp({ root = 'my-docs' }: FileExplorerAppProps) {
  const openWindow = useWindowStore((s) => s.openWindow)
  const openNote   = useNotepadStore((s) => s.openFile)
  const playVideo  = useMediaStore((s) => s.playVideo)

  const [, refresh]  = useState(0)
  const [history, setHistory] = useState<string[]>([root])
  const [histIdx, setHistIdx] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [view, setView] = useState<'icons' | 'list' | 'details'>('icons')
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; nodeId: string | null } | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameVal, setRenameVal] = useState('')

  useEffect(() => {
    const update = () => refresh((v) => v + 1)
    window.addEventListener('filesystemchange', update)
    return () => window.removeEventListener('filesystemchange', update)
  })

  const currentId   = history[histIdx]
  const currentNode = getNode(currentId)
  const locType     = getLocationType(currentId)
  const children    = listChildren(currentId)
  const displayPath = getDisplayPath(currentId)

  const navigate = useCallback((id: string) => {
    setHistory(prev => [...prev.slice(0, histIdx + 1), id])
    setHistIdx(i => i + 1)
    setSelected(null)
    setCtxMenu(null)
  }, [histIdx])

  const goBack    = () => { if (histIdx > 0) { setHistIdx(i => i - 1); setSelected(null) } }
  const goForward = () => { if (histIdx < history.length - 1) { setHistIdx(i => i + 1); setSelected(null) } }
  const goUp      = () => { const p = getNode(currentId)?.parentId; if (p) navigate(p) }

  const canBack    = histIdx > 0
  const canForward = histIdx < history.length - 1
  const canUp      = !!getNode(currentId)?.parentId

  const handleDoubleClick = (node: FsNode) => {
    if (node.type === 'folder' || node.type === 'drive') {
      navigate(node.id)
    } else if (node.type === 'file') {
      const content = getFileContent(node.id)
      const videoKey = getVideoKey(content)
      if (videoKey) {
        playVideo(videoKey, node.name)
        openWindow('windows-media-player')
      } else {
        openNote(node.id)
        openWindow('notepad')
      }
    }
  }

  const handleTask = (action?: string) => {
    if (!action) return
    if (action === 'new-folder') {
      const name = window.prompt('Name the new folder:', 'New Folder')
      if (name?.trim()) {
        const folder = createFolder(currentId, name.trim())
        if (!folder) window.alert('An item with that name already exists here.')
      }
      return
    }
    if (action === 'new-text') {
      const name = window.prompt('Name the new text document:', 'New Text Document.txt')
      if (name?.trim()) {
        const fname = name.trim().toLowerCase().endsWith('.txt') ? name.trim() : `${name.trim()}.txt`
        const file = createFile(currentId, fname)
        if (file) { openNote(file.id); openWindow('notepad') }
        else window.alert('A file with that name already exists here.')
      }
      return
    }
    if (action === 'empty-bin')   { emptyRecycleBin(); setSelected(null) }
    if (action === 'restore-all' && selected) { restoreFromRecycleBin(selected); setSelected(null) }
    if (action.startsWith('nav:')) navigate(action.slice(4))
    setCtxMenu(null)
  }

  const handleContextMenu = (e: React.MouseEvent, nodeId: string | null) => {
    e.preventDefault(); e.stopPropagation()
    setCtxMenu({ x: e.clientX, y: e.clientY, nodeId })
  }

  const commitRename = () => {
    if (renaming && renameVal.trim()) renameNode(renaming, renameVal.trim())
    setRenaming(null)
  }

  const handleDelete = (id: string) => {
    moveToRecycleBin(id); setSelected(null); setCtxMenu(null)
  }

  const selectedNode = selected ? (getNode(selected) ?? null) : null

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', height: '100%', fontSize: 11, fontFamily: 'Tahoma, sans-serif', background: '#ECE9D8', userSelect: 'none' }}
      onClick={() => setCtxMenu(null)}
      onContextMenu={(e) => handleContextMenu(e, null)}
    >
      <MenuBar />
      <Toolbar canBack={canBack} canForward={canForward} canUp={canUp}
        onBack={goBack} onForward={goForward} onUp={goUp} view={view} onViewChange={setView} />
      <AddressBar icon={currentNode?.icon} path={displayPath} />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <LeftPane locType={locType} taskGroups={TASK_CONFIG[locType]} selectedNode={selectedNode} onTask={handleTask} />
        <div style={{ flex: 1, background: '#fff', overflow: 'auto', position: 'relative' }}
          onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: null }) }}>
          {locType === 'my-computer'
            ? <MyComputerView nodes={children} selected={selected} onSelect={setSelected} onDoubleClick={handleDoubleClick} />
            : <FileView items={children} view={view} selected={selected} onSelect={setSelected}
                onDoubleClick={handleDoubleClick} onContextMenu={handleContextMenu}
                renaming={renaming} renameVal={renameVal}
                onRenameChange={setRenameVal} onRenameCommit={commitRename} />
          }
        </div>
      </div>

      <div style={{ height: 18, display: 'flex', alignItems: 'center', padding: '0 8px', borderTop: '1px solid #C0BDB4', background: '#ECE9D8', fontSize: 11, color: '#444', flexShrink: 0 }}>
        {selected ? '1 object(s) selected' : `${children.length} object(s)`}
      </div>

      {/* Context menu */}
      {ctxMenu && (
        <div onClick={(e) => e.stopPropagation()}
          style={{ position: 'fixed', left: ctxMenu.x, top: ctxMenu.y, zIndex: 99999, background: '#F5F4EA', border: '1px solid #808080', boxShadow: '2px 2px 6px rgba(0,0,0,0.3)', minWidth: 160 }}>
          {ctxMenu.nodeId ? (
            <>
              <CtxItem label="Open" onClick={() => { const n = getNode(ctxMenu.nodeId!); if (n) handleDoubleClick(n); setCtxMenu(null) }} />
              <CtxItem label="Rename" onClick={() => { setRenaming(ctxMenu.nodeId); setRenameVal(getNode(ctxMenu.nodeId!)?.name ?? ''); setCtxMenu(null) }} />
              <div style={{ borderTop: '1px solid #C0BDB4', margin: '2px 0' }} />
              <CtxItem label="Delete" onClick={() => handleDelete(ctxMenu.nodeId!)} danger />
            </>
          ) : (
            <>
              <CtxItem label="New Folder"        onClick={() => handleTask('new-folder')} />
              <CtxItem label="New Text Document" onClick={() => handleTask('new-text')} />
              <div style={{ borderTop: '1px solid #C0BDB4', margin: '2px 0' }} />
              <CtxItem label="Refresh" onClick={() => { refresh((v) => v + 1); setCtxMenu(null) }} />
            </>
          )}
        </div>
      )}
    </div>
  )
}

function CtxItem({ label, onClick, danger = false }: { label: string; onClick: () => void; danger?: boolean }) {
  const [hover, setHover] = useState(false)
  return (
    <button onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ display: 'block', width: '100%', textAlign: 'left', padding: '3px 20px', fontSize: 11, border: 'none', cursor: 'default', background: hover ? '#316AC5' : 'transparent', color: hover ? '#fff' : danger ? '#C00000' : '#000' }}>
      {label}
    </button>
  )
}

function MenuBar() {
  return (
    <div style={{ height: 20, display: 'flex', alignItems: 'center', padding: '0 4px', borderBottom: '1px solid #C0BDB4', background: '#ECE9D8', flexShrink: 0 }}>
      {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map(m => (
        <button key={m} style={{ padding: '0 6px', fontSize: 11, background: 'transparent', border: 'none', cursor: 'default', height: '100%' }}
          onMouseEnter={e => { e.currentTarget.style.background = '#316AC5'; e.currentTarget.style.color = '#fff' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#000' }}>
          {m}
        </button>
      ))}
    </div>
  )
}

function Toolbar({ canBack, canForward, canUp, onBack, onForward, onUp, view, onViewChange }: {
  canBack: boolean; canForward: boolean; canUp: boolean
  onBack(): void; onForward(): void; onUp(): void
  view: string; onViewChange(v: 'icons' | 'list' | 'details'): void
}) {
  return (
    <div style={{ height: 36, display: 'flex', alignItems: 'center', padding: '0 4px', gap: 2, flexShrink: 0, borderBottom: '1px solid #C0BDB4', background: 'linear-gradient(to bottom, #f0efe6 0%, #e0ddd0 100%)' }}>
      <NavBtn icon="/icons/toolbar-back.png"    label="Back"    disabled={!canBack}    onClick={onBack}    hasArrow />
      <NavBtn icon="/icons/toolbar-forward.png" label="Forward" disabled={!canForward} onClick={onForward} hasArrow />
      <ToolSep />
      <NavBtn icon="/icons/toolbar-up.png"      label="Up"      disabled={!canUp}      onClick={onUp} />
      <ToolSep />
      <NavBtn icon="/icons/search.png"          label="Search"  onClick={() => {}} />
      <NavBtn icon="/icons/toolbar-folder.png"  label="Folders" onClick={() => {}} />
      <ToolSep />
      <button onClick={() => { const o: Array<'icons'|'list'|'details'> = ['icons','list','details']; onViewChange(o[(o.indexOf(view as 'icons'|'list'|'details')+1)%3]) }}
        style={{ display: 'flex', alignItems: 'center', gap: 3, padding: '0 6px', height: 26, fontSize: 11, background: 'transparent', border: '1px solid transparent', borderRadius: 3, cursor: 'default' }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = '#a0a0a0'; e.currentTarget.style.background = '#d4d0c8' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = 'transparent' }}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="1" y="1" width="6" height="6" rx="1" fill="#316AC5"/><rect x="9" y="1" width="6" height="6" rx="1" fill="#316AC5"/><rect x="1" y="9" width="6" height="6" rx="1" fill="#316AC5"/><rect x="9" y="9" width="6" height="6" rx="1" fill="#316AC5"/></svg>
        <span>Views</span>
      </button>
    </div>
  )
}

function NavBtn({ icon, label, disabled = false, onClick, hasArrow = false }: { icon: string; label: string; disabled?: boolean; onClick(): void; hasArrow?: boolean }) {
  const [hover, setHover] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'stretch' }}>
      <button disabled={disabled} onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '0 7px', height: 26, fontSize: 11, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.4 : 1, background: hover && !disabled ? 'linear-gradient(to bottom, #e8e8e8, #d0ccc4)' : 'transparent', border: hover && !disabled ? '1px solid #a0a0a0' : '1px solid transparent', borderRadius: hasArrow ? '3px 0 0 3px' : 3 }}>
        <img src={icon} alt="" width={20} height={20} draggable={false} />
        <span>{label}</span>
      </button>
      {hasArrow && <button disabled={disabled} style={{ padding: '0 3px', fontSize: 9, height: 26, cursor: disabled?'default':'pointer', opacity: disabled?0.4:1, background: 'transparent', border: '1px solid transparent', borderLeft: '1px solid #c0c0c0', borderRadius: '0 3px 3px 0' }}>▾</button>}
    </div>
  )
}

function ToolSep() {
  return <div style={{ width: 1, height: 24, background: '#c0bdb4', margin: '0 2px', flexShrink: 0 }} />
}

function AddressBar({ icon, path }: { icon?: string; path: string }) {
  return (
    <div style={{ height: 24, display: 'flex', alignItems: 'center', padding: '0 4px', gap: 4, flexShrink: 0, borderBottom: '1px solid #C0BDB4', background: '#ECE9D8' }}>
      <span style={{ fontSize: 11, color: '#444', whiteSpace: 'nowrap' }}>Address</span>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 4, height: 18, padding: '0 4px', background: '#FFFFD6', border: '1px solid #808080', overflow: 'hidden' }}>
        {icon && <img src={icon} alt="" width={14} height={14} draggable={false} style={{ flexShrink: 0 }} />}
        <span style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{path}</span>
      </div>
      <button style={{ height: 18, padding: '0 3px', fontSize: 9, background: 'linear-gradient(to bottom, #fff, #d4d0c8)', border: '1px solid #808080', borderLeft: 'none', cursor: 'default' }}>▾</button>
      <button style={{ height: 22, padding: '0 6px', display: 'flex', alignItems: 'center', gap: 3, background: 'linear-gradient(to bottom, #5cb85c, #3d8b3d)', border: '1px solid #2d6b2d', borderRadius: 2, cursor: 'default', color: '#fff', fontSize: 11, fontWeight: 'bold' }}>
        <span style={{ fontSize: 13 }}>→</span><span>Go</span>
      </button>
    </div>
  )
}

function LeftPane({ locType: _l, taskGroups, selectedNode, onTask }: { locType: LocationType; taskGroups: TaskGroup[]; selectedNode: FsNode | null; onTask(action?: string): void }) {
  return (
    <div style={{ width: 180, flexShrink: 0, overflowY: 'auto', borderRight: '1px solid #C0BDB4', background: 'linear-gradient(to bottom, #c8d8f0 0%, #b8ccec 100%)', padding: '8px 6px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {taskGroups.map(g => <TaskPanel key={g.title} group={g} onTask={onTask} />)}
      <DetailsPanel node={selectedNode} />
    </div>
  )
}

function TaskPanel({ group, onTask }: { group: TaskGroup; onTask(action?: string): void }) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <div style={{ background: '#d6e4f7', border: '1px solid #7a9fd4', borderRadius: 4, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', background: 'linear-gradient(to right, #2255c0 0%, #3a6fcc 60%, #5090d8 100%)' }}>
        <span style={{ color: '#fff', fontWeight: 'bold', fontSize: 11, textShadow: '1px 1px 1px rgba(0,0,0,0.4)' }}>{group.title}</span>
        <button onClick={() => setCollapsed(c => !c)} style={{ width: 16, height: 16, border: '1px solid rgba(255,255,255,0.5)', borderRadius: 2, background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'default' }}>
          {collapsed ? '∨' : '∧'}
        </button>
      </div>
      {!collapsed && <div style={{ padding: '6px 0' }}>{group.tasks.map(t => <TaskLink key={t.label} task={t} onTask={onTask} />)}</div>}
    </div>
  )
}

function TaskLink({ task, onTask }: { task: TaskItem; onTask(action?: string): void }) {
  const [hover, setHover] = useState(false)
  return (
    <button onClick={() => onTask(task.action)} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ width: '100%', display: 'flex', alignItems: 'flex-start', gap: 6, padding: '2px 8px', background: 'transparent', border: 'none', cursor: 'default', textAlign: 'left' }}>
      <img src={task.icon} alt="" width={16} height={16} draggable={false} style={{ flexShrink: 0, marginTop: 1 }} />
      <span style={{ fontSize: 11, color: hover ? '#0a246a' : '#0000cc', textDecoration: hover ? 'underline' : 'none', lineHeight: 1.3 }}>{task.label}</span>
    </button>
  )
}

function DetailsPanel({ node }: { node: FsNode | null }) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <div style={{ background: '#d6e4f7', border: '1px solid #7a9fd4', borderRadius: 4, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', background: 'linear-gradient(to right, #2255c0 0%, #3a6fcc 60%, #5090d8 100%)' }}>
        <span style={{ color: '#fff', fontWeight: 'bold', fontSize: 11, textShadow: '1px 1px 1px rgba(0,0,0,0.4)' }}>Details</span>
        <button onClick={() => setCollapsed(c => !c)} style={{ width: 16, height: 16, border: '1px solid rgba(255,255,255,0.5)', borderRadius: 2, background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'default' }}>
          {collapsed ? '∨' : '∧'}
        </button>
      </div>
      {!collapsed && (
        <div style={{ padding: '8px', minHeight: 40 }}>
          {node ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <img src={node.icon} alt="" width={32} height={32} draggable={false} />
              <span style={{ fontWeight: 'bold', fontSize: 11, wordBreak: 'break-word' }}>{node.name}</span>
              <span style={{ fontSize: 10, color: '#444' }}>{node.type === 'folder' ? 'File Folder' : node.type === 'drive' ? 'Local Disk' : (node.name.split('.').pop()?.toUpperCase() ?? '') + ' File'}</span>
              {node.size && <span style={{ fontSize: 10, color: '#444' }}>{node.size}</span>}
              {node.modified && <span style={{ fontSize: 10, color: '#444' }}>{node.modified}</span>}
            </div>
          ) : <span style={{ fontSize: 11, color: '#666' }}>Select an item to see its details.</span>}
        </div>
      )}
    </div>
  )
}

function MyComputerView({ nodes, selected, onSelect, onDoubleClick }: { nodes: FsNode[]; selected: string | null; onSelect(id: string): void; onDoubleClick(n: FsNode): void }) {
  const hard     = nodes.filter(n => n.type === 'drive' && !n.name.startsWith('CD'))
  const removable = nodes.filter(n => n.type === 'drive' && n.name.startsWith('CD'))
  return (
    <div style={{ padding: 12 }}>
      <SectionHeading title="Hard Disk Drives" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {hard.map(n => <FileIcon key={n.id} node={n} selected={selected} onSelect={onSelect} onDoubleClick={onDoubleClick} size={48} />)}
      </div>
      <SectionHeading title="Devices with Removable Storage" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {removable.map(n => <FileIcon key={n.id} node={n} selected={selected} onSelect={onSelect} onDoubleClick={onDoubleClick} size={48} />)}
      </div>
    </div>
  )
}

function SectionHeading({ title }: { title: string }) {
  return <div style={{ fontSize: 11, fontWeight: 'bold', color: '#333', borderBottom: '1px solid #C0BDB4', marginBottom: 6, paddingBottom: 2 }}>{title}</div>
}

function FileView({ items, view, selected, onSelect, onDoubleClick, onContextMenu, renaming, renameVal, onRenameChange, onRenameCommit }: {
  items: FsNode[]; view: 'icons' | 'list' | 'details'; selected: string | null
  onSelect(id: string): void; onDoubleClick(n: FsNode): void
  onContextMenu(e: React.MouseEvent, id: string): void
  renaming: string | null; renameVal: string
  onRenameChange(v: string): void; onRenameCommit(): void
}) {
  if (items.length === 0) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#888', fontSize: 11 }}>This folder is empty.</div>

  if (view === 'details') return (
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
      <thead><tr style={{ background: '#ECE9D8', borderBottom: '1px solid #C0BDB4' }}>
        {['Name','Size','Type','Date Modified'].map(h => <th key={h} style={{ textAlign: 'left', padding: '2px 8px', fontWeight: 'bold', borderRight: '1px solid #C0BDB4', cursor: 'default' }}>{h}</th>)}
      </tr></thead>
      <tbody>
        {items.map(item => (
          <tr key={item.id} style={{ background: selected === item.id ? '#316AC5' : 'transparent', color: selected === item.id ? '#fff' : '#000', cursor: 'default' }}
            onClick={() => onSelect(item.id)} onDoubleClick={() => onDoubleClick(item)} onContextMenu={(e) => onContextMenu(e, item.id)}>
            <td style={{ padding: '2px 8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <img src={item.icon} alt="" width={16} height={16} draggable={false} />
                {renaming === item.id
                  ? <input autoFocus value={renameVal} onChange={e => onRenameChange(e.target.value)} onBlur={onRenameCommit} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') onRenameCommit() }} onClick={e => e.stopPropagation()} style={{ fontSize: 11, border: '1px solid #3160C8', outline: 'none', padding: '0 2px', width: 120 }} />
                  : <span>{item.name}</span>}
              </div>
            </td>
            <td style={{ padding: '2px 8px', whiteSpace: 'nowrap' }}>{item.size ?? ''}</td>
            <td style={{ padding: '2px 8px', whiteSpace: 'nowrap' }}>{item.type === 'folder' ? 'File Folder' : item.type === 'drive' ? 'Local Disk' : item.type === 'recycled' ? 'Recycled' : (item.name.split('.').pop()?.toUpperCase() ?? '') + ' File'}</td>
            <td style={{ padding: '2px 8px', whiteSpace: 'nowrap' }}>{item.modified}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )

  if (view === 'list') return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 2, padding: 4 }}>
      {items.map(item => (
        <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 6px', cursor: 'default', background: selected === item.id ? '#316AC5' : 'transparent', color: selected === item.id ? '#fff' : '#000', borderRadius: 2 }}
          onClick={() => onSelect(item.id)} onDoubleClick={() => onDoubleClick(item)} onContextMenu={(e) => onContextMenu(e, item.id)}>
          <img src={item.icon} alt="" width={16} height={16} draggable={false} style={{ flexShrink: 0 }} />
          <span style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</span>
        </div>
      ))}
    </div>
  )

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', gap: 4, padding: 8 }}>
      {items.map(item => <FileIcon key={item.id} node={item} selected={selected} onSelect={onSelect} onDoubleClick={onDoubleClick} onContextMenu={onContextMenu} size={48} renaming={renaming} renameVal={renameVal} onRenameChange={onRenameChange} onRenameCommit={onRenameCommit} />)}
    </div>
  )
}

function FileIcon({ node, selected, onSelect, onDoubleClick, onContextMenu, size, renaming, renameVal, onRenameChange, onRenameCommit }: {
  node: FsNode; selected: string | null; onSelect(id: string): void; onDoubleClick(n: FsNode): void
  onContextMenu?: (e: React.MouseEvent, id: string) => void; size: number
  renaming?: string | null; renameVal?: string; onRenameChange?: (v: string) => void; onRenameCommit?: () => void
}) {
  const isSel = selected === node.id
  return (
    <div onClick={() => onSelect(node.id)} onDoubleClick={() => onDoubleClick(node)} onContextMenu={(e) => onContextMenu?.(e, node.id)}
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: size + 24, padding: 4, cursor: 'default', borderRadius: 2, background: isSel ? '#316AC5' : 'transparent', color: isSel ? '#fff' : '#000', border: isSel ? '1px dotted rgba(255,255,255,0.8)' : '1px solid transparent' }}>
      <img src={node.icon} alt="" width={size} height={size} draggable={false} style={{ filter: isSel ? 'brightness(1.2)' : undefined }} />
      {renaming === node.id
        ? <input autoFocus value={renameVal ?? node.name} onChange={e => onRenameChange?.(e.target.value)} onBlur={onRenameCommit} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') onRenameCommit?.() }} onClick={e => e.stopPropagation()} style={{ fontSize: 11, border: '1px solid #3160C8', outline: 'none', padding: '0 2px', textAlign: 'center', width: size + 16, marginTop: 2 }} />
        : <span style={{ fontSize: 11, textAlign: 'center', marginTop: 2, maxWidth: size + 20, wordBreak: 'break-word', lineHeight: 1.2 }}>{node.name}</span>}
      {!isSel && <span style={{ fontSize: 10, color: '#666', textAlign: 'center', lineHeight: 1.2 }}>{node.type === 'folder' ? 'File Folder' : node.type === 'drive' ? 'Local Disk' : (node.name.split('.').pop()?.toUpperCase() ?? '') + ' File'}{node.size ? ` · ${node.size}` : ''}</span>}
    </div>
  )
}
