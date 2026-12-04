/**
 * In-memory fake file system — single source of truth.
 * All explorer windows, Notepad open/save dialogs, etc. read from here.
 */
export type NodeType = 'drive' | 'folder' | 'file' | 'recycled'
export interface FsNode {
  id: string
  name: string
  type: NodeType
  parentId: string | null
  icon: string
  /** child node IDs (folders / drives only) */
  children?: string[]
  /** text content (files only) */
  content?: string
  /** display metadata */
  size?: string
  modified: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Node registry
// ─────────────────────────────────────────────────────────────────────────────
const nodes: Record<string, FsNode> = {}
function add(node: FsNode) {
  nodes[node.id] = node
  return node
}

// ── Special virtual roots ─────────────────────────────────────────────────
add({ id: 'my-computer',  name: 'My Computer',  type: 'folder', parentId: null,         icon: '/icons/my-computer.png',  children: ['drive-c', 'drive-d'], modified: '' })
add({ id: 'recycle-bin',  name: 'Recycle Bin',  type: 'folder', parentId: null,         icon: '/icons/recycle-bin.png',  children: [],                     modified: '' })
add({ id: 'desktop',      name: 'Desktop',      type: 'folder', parentId: null,         icon: '/icons/my-documents.png', children: ['my-computer', 'recycle-bin', 'my-docs'], modified: '' })

// ── Drives ────────────────────────────────────────────────────────────────
add({ id: 'drive-c', name: 'Local Disk (C:)',  type: 'drive', parentId: 'my-computer', icon: '/icons/my-computer.png', children: ['doc-settings', 'showcase-kiroween'], modified: '' })
add({ id: 'drive-d', name: 'CD Drive (D:)',    type: 'drive', parentId: 'my-computer', icon: '/icons/my-computer.png', children: [],               modified: '' })
add({ id: 'showcase-kiroween', name: 'kiroween', type: 'folder', parentId: 'drive-c', icon: '/icons/folder.png', children: ['showcase-readme', 'showcase-package', 'showcase-lockfile', 'showcase-vite-config', 'showcase-index', 'showcase-public', 'showcase-src'], modified: '03/12/2026' })
add({ id: 'showcase-public', name: 'public', type: 'folder', parentId: 'showcase-kiroween', icon: '/icons/folder.png', children: ['showcase-icons'], modified: '03/12/2026' })
add({ id: 'showcase-icons', name: 'icons', type: 'folder', parentId: 'showcase-public', icon: '/icons/folder.png', children: ['showcase-icon-clippy', 'showcase-icon-winamp', 'showcase-icon-cmd'], modified: '03/12/2026' })
add({ id: 'showcase-src', name: 'src', type: 'folder', parentId: 'showcase-kiroween', icon: '/icons/folder.png', children: ['showcase-app', 'showcase-main', 'showcase-css', 'showcase-apps', 'showcase-components', 'showcase-store', 'showcase-assets'], modified: '03/12/2026' })
add({ id: 'showcase-apps', name: 'apps', type: 'folder', parentId: 'showcase-src', icon: '/icons/folder.png', children: ['showcase-calc', 'showcase-clippy', 'showcase-cmd', 'showcase-explorer', 'showcase-ie', 'showcase-notepad', 'showcase-solitaire', 'showcase-winamp'], modified: '03/12/2026' })
add({ id: 'showcase-components', name: 'components', type: 'folder', parentId: 'showcase-src', icon: '/icons/folder.png', children: ['showcase-desktop', 'showcase-startmenu', 'showcase-taskbar'], modified: '03/12/2026' })
add({ id: 'showcase-desktop', name: 'desktop', type: 'folder', parentId: 'showcase-components', icon: '/icons/folder.png', children: ['showcase-desktop-icons'], modified: '03/12/2026' })
add({ id: 'showcase-startmenu', name: 'startmenu', type: 'folder', parentId: 'showcase-components', icon: '/icons/folder.png', children: ['showcase-start-menu'], modified: '03/12/2026' })
add({ id: 'showcase-taskbar', name: 'taskbar', type: 'folder', parentId: 'showcase-components', icon: '/icons/folder.png', children: ['showcase-taskbar-component'], modified: '03/12/2026' })
add({ id: 'showcase-store', name: 'store', type: 'folder', parentId: 'showcase-src', icon: '/icons/folder.png', children: ['showcase-filesystem', 'showcase-window-store'], modified: '03/12/2026' })
add({ id: 'showcase-assets', name: 'assets', type: 'folder', parentId: 'showcase-src', icon: '/icons/folder.png', children: ['showcase-bliss'], modified: '03/12/2026' })
add({ id: 'showcase-readme', name: 'README.md', type: 'file', parentId: 'showcase-kiroween', icon: '/icons/notepad.png', size: '1 KB', modified: '03/12/2026', content: '# kiroween\n\nA Windows XP inspired desktop recreated with React, TypeScript, and Vite.\n\nRun `npm install` and `npm run dev` to start the desktop.' })
add({ id: 'showcase-package', name: 'package.json', type: 'file', parentId: 'showcase-kiroween', icon: '/icons/notepad.png', size: '1 KB', modified: '03/12/2026', content: '{\n  "name": "kiroween",\n  "private": true,\n  "scripts": { "dev": "vite", "build": "tsc -b && vite build" },\n  "dependencies": { "react": "^19.3.1", "react-dom": "^19.3.1", "vite": "^7.3.8" }\n}' })
add({ id: 'showcase-lockfile', name: 'pnpm-lock.yaml', type: 'file', parentId: 'showcase-kiroween', icon: '/icons/notepad.png', size: '42 KB', modified: '03/12/2026', content: 'lockfileVersion: "9.0"\nsettings:\n  autoInstallPeers: true\nimporters:\n  .:\n    dependencies:\n      react: 19.3.1\n      react-dom: 19.3.1\n      vite: 7.3.8' })
add({ id: 'showcase-vite-config', name: 'vite.config.ts', type: 'file', parentId: 'showcase-kiroween', icon: '/icons/notepad.png', size: '1 KB', modified: '03/12/2026', content: "import { defineConfig } from 'vite'\nimport react from '@vitejs/plugin-react'\nimport tailwindcss from '@tailwindcss/vite'\n\nexport default defineConfig({ plugins: [react(), tailwindcss()] })" })
add({ id: 'showcase-index', name: 'index.html', type: 'file', parentId: 'showcase-kiroween', icon: '/icons/notepad.png', size: '1 KB', modified: '03/12/2026', content: '<!doctype html>\n<html lang="en">\n  <head><meta charset="UTF-8" /><title>Kiroween XP Desktop</title></head>\n  <body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>\n</html>' })
add({ id: 'showcase-icon-clippy', name: 'clippy.png', type: 'file', parentId: 'showcase-icons', icon: '/icons/clippy.png', size: '18 KB', modified: '03/12/2026' })
add({ id: 'showcase-icon-winamp', name: 'winamp.png', type: 'file', parentId: 'showcase-icons', icon: '/icons/winamp.png', size: '22 KB', modified: '03/12/2026' })
add({ id: 'showcase-icon-cmd', name: 'command-prompt.png', type: 'file', parentId: 'showcase-icons', icon: '/icons/command-prompt.png', size: '12 KB', modified: '03/12/2026' })
add({ id: 'showcase-bliss', name: 'bg.jpeg', type: 'file', parentId: 'showcase-assets', icon: '/icons/my-pictures.png', size: '420 KB', modified: '03/12/2026' })
add({ id: 'showcase-app', name: 'App.tsx', type: 'file', parentId: 'showcase-src', icon: '/icons/notepad.png', size: '2 KB', modified: '03/12/2026', content: "import Desktop from './components/desktop/Desktop'\nimport DesktopIcons from './components/desktop/DesktopIcons'\n\nexport default function App() {\n  return <Desktop><DesktopIcons /></Desktop>\n}" })
add({ id: 'showcase-main', name: 'main.tsx', type: 'file', parentId: 'showcase-src', icon: '/icons/notepad.png', size: '1 KB', modified: '03/12/2026', content: "import { StrictMode } from 'react'\nimport { createRoot } from 'react-dom/client'\nimport App from './App'\nimport './index.css'\n\ncreateRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)" })
add({ id: 'showcase-css', name: 'index.css', type: 'file', parentId: 'showcase-src', icon: '/icons/notepad.png', size: '14 KB', modified: '03/12/2026', content: '/* Windows XP desktop palette and classic window chrome */\n@import "tailwindcss";\nhtml, body, #root { width: 100%; height: 100%; margin: 0; overflow: hidden; }' })
add({ id: 'showcase-calc', name: 'CalculatorApp.tsx', type: 'file', parentId: 'showcase-apps', icon: '/icons/notepad.png', size: '8 KB', modified: '03/12/2026', content: 'export default function CalculatorApp() {\n  // Classic four-function desktop calculator\n  return <main className="calculator">Windows Calculator</main>\n}' })
add({ id: 'showcase-cmd', name: 'CommandPromptApp.tsx', type: 'file', parentId: 'showcase-apps', icon: '/icons/notepad.png', size: '12 KB', modified: '03/12/2026', content: 'export default function CommandPromptApp() {\n  // DOS-style commands over the virtual C: drive\n  return <main className="command-prompt">C:\\&gt;</main>\n}' })
add({ id: 'showcase-clippy', name: 'ClippyApp.tsx', type: 'file', parentId: 'showcase-apps', icon: '/icons/notepad.png', size: '7 KB', modified: '03/12/2026', content: 'export default function ClippyApp() {\n  return <section className="clippy">It looks like you are using a desktop.</section>\n}' })
add({ id: 'showcase-explorer', name: 'FileExplorerApp.tsx', type: 'file', parentId: 'showcase-apps', icon: '/icons/notepad.png', size: '18 KB', modified: '03/12/2026', content: 'export default function FileExplorerApp() {\n  // Explorer views the same virtual files as CMD\n  return <main className="explorer">My Computer</main>\n}' })
add({ id: 'showcase-ie', name: 'InternetExplorerApp.tsx', type: 'file', parentId: 'showcase-apps', icon: '/icons/notepad.png', size: '9 KB', modified: '03/12/2026', content: 'export default function InternetExplorerApp() {\n  return <main className="internet-explorer">Windows Internet Explorer</main>\n}' })
add({ id: 'showcase-notepad', name: 'NotepadApp.tsx', type: 'file', parentId: 'showcase-apps', icon: '/icons/notepad.png', size: '10 KB', modified: '03/12/2026', content: 'export default function NotepadApp() {\n  return <textarea aria-label="Document text" />\n}' })
add({ id: 'showcase-solitaire', name: 'SolitaireApp.tsx', type: 'file', parentId: 'showcase-apps', icon: '/icons/notepad.png', size: '10 KB', modified: '03/12/2026', content: 'export default function SolitaireApp() {\n  // Klondike rules, stock, waste, and tableau\n  return <main className="solitaire">Solitaire</main>\n}' })
add({ id: 'showcase-winamp', name: 'WinampApp.tsx', type: 'file', parentId: 'showcase-apps', icon: '/icons/notepad.png', size: '11 KB', modified: '03/12/2026', content: 'export default function WinampApp() {\n  return <main className="winamp">WINAMP 2.91</main>\n}' })
add({ id: 'showcase-desktop-icons', name: 'DesktopIcons.tsx', type: 'file', parentId: 'showcase-desktop', icon: '/icons/notepad.png', size: '8 KB', modified: '03/12/2026', content: 'export default function DesktopIcons() {\n  // Desktop shortcuts can be selected, moved, and opened\n  return <div className="desktop-icons" />\n}' })
add({ id: 'showcase-start-menu', name: 'StartMenu.tsx', type: 'file', parentId: 'showcase-startmenu', icon: '/icons/notepad.png', size: '7 KB', modified: '03/12/2026', content: 'export default function StartMenu() {\n  return <nav className="xp-start-menu">All Programs</nav>\n}' })
add({ id: 'showcase-taskbar-component', name: 'Taskbar.tsx', type: 'file', parentId: 'showcase-taskbar', icon: '/icons/notepad.png', size: '5 KB', modified: '03/12/2026', content: 'export default function Taskbar() {\n  return <footer className="xp-taskbar">Start</footer>\n}' })
add({ id: 'showcase-filesystem', name: 'fileSystem.ts', type: 'file', parentId: 'showcase-store', icon: '/icons/notepad.png', size: '6 KB', modified: '03/12/2026', content: 'export type NodeType = "drive" | "folder" | "file"\nexport interface FsNode { id: string; name: string; type: NodeType }\n// DOS-style paths and virtual files for Explorer and CMD.' })
add({ id: 'showcase-window-store', name: 'windowStore.ts', type: 'file', parentId: 'showcase-store', icon: '/icons/notepad.png', size: '5 KB', modified: '03/12/2026', content: 'export type AppId = "notepad" | "calculator" | "winamp" | "cmd"\n// Tracks open, focused, minimized, and maximized windows.' })

// ── C:\Documents and Settings ────────────────────────────────────────────
add({ id: 'doc-settings', name: 'Documents and Settings', type: 'folder', parentId: 'drive-c',      icon: '/icons/folder.png', children: ['user-folder'], modified: '01/01/2024' })
add({ id: 'user-folder',  name: 'Administrator',          type: 'folder', parentId: 'doc-settings', icon: '/icons/folder.png', children: ['my-docs', 'user-desktop'], modified: '01/01/2024' })
add({ id: 'user-desktop', name: 'Desktop',                type: 'folder', parentId: 'user-folder',  icon: '/icons/folder.png', children: [],             modified: '01/01/2024' })

// ── My Documents ─────────────────────────────────────────────────────────
add({ id: 'my-docs',     name: 'My Documents', type: 'folder', parentId: 'user-folder', icon: '/icons/my-documents.png', children: ['my-pictures', 'my-music', 'my-videos', 'file-notes', 'file-resume', 'file-budget', 'file-report'], modified: '15/03/2024' })
add({ id: 'my-pictures', name: 'My Pictures',  type: 'folder', parentId: 'my-docs',     icon: '/icons/my-pictures.png',  children: ['file-bliss', 'file-screenshot'], modified: '12/03/2024' })
add({ id: 'my-music',    name: 'My Music',     type: 'folder', parentId: 'my-docs',     icon: '/icons/my-music.png',     children: ['file-playlist', 'file-wpl'],     modified: '14/03/2024' })
add({ id: 'my-videos',   name: 'My Videos',    type: 'folder', parentId: 'my-docs',     icon: '/icons/folder.png',       children: ['file-rickroll', 'file-shuttle', 'file-billgates'], modified: '10/03/2024' })

// ── Files inside My Documents ─────────────────────────────────────────────
add({ id: 'file-notes',      name: 'notes.txt',        type: 'file', parentId: 'my-docs',     icon: '/icons/notepad.png', size: '1 KB',   modified: '15/03/2024', content: 'Hello, World!\n\nThis is a sample notes file.' })
add({ id: 'file-resume',     name: 'resume.doc',       type: 'file', parentId: 'my-docs',     icon: '/icons/notepad.png', size: '28 KB',  modified: '08/03/2024', content: 'Curriculum Vitae\n\nName: Administrator' })
add({ id: 'file-budget',     name: 'budget.xls',       type: 'file', parentId: 'my-docs',     icon: '/icons/notepad.png', size: '14 KB',  modified: '05/03/2024', content: 'Budget spreadsheet data...' })
add({ id: 'file-report',     name: 'report_final.pdf', type: 'file', parentId: 'my-docs',     icon: '/icons/notepad.png', size: '220 KB', modified: '01/03/2024', content: 'Report content...' })

// ── Files inside My Pictures ─────────────────────────────────────────────
add({ id: 'file-bliss',      name: 'bliss.jpg',      type: 'file', parentId: 'my-pictures', icon: '/icons/notepad.png', size: '1.2 MB', modified: '12/03/2024' })
add({ id: 'file-screenshot', name: 'screenshot.png', type: 'file', parentId: 'my-pictures', icon: '/icons/notepad.png', size: '340 KB', modified: '11/03/2024' })

// ── Files inside My Music ────────────────────────────────────────────────
add({ id: 'file-playlist', name: 'playlist.m3u',   type: 'file', parentId: 'my-music', icon: '/icons/notepad.png', size: '2 KB', modified: '14/03/2024' })
add({ id: 'file-wpl',      name: 'favourites.wpl', type: 'file', parentId: 'my-music', icon: '/icons/notepad.png', size: '4 KB', modified: '10/03/2024' })

// ── Video files in My Videos ─────────────────────────────────────────────
add({ id: 'file-rickroll',  name: 'Never Gonna Give You Up.mp4', type: 'file', parentId: 'my-videos', icon: '/icons/windows-media-player.svg', size: '18 MB', modified: '01/04/2024', content: '__VIDEO__:rickroll' })
add({ id: 'file-shuttle',   name: 'Space Shuttle Launch.mp4',    type: 'file', parentId: 'my-videos', icon: '/icons/windows-media-player.svg', size: '22 MB', modified: '01/04/2024', content: '__VIDEO__:shuttle' })
add({ id: 'file-billgates', name: "Hello, I'm Bill Gates.mp4",   type: 'file', parentId: 'my-videos', icon: '/icons/windows-media-player.svg', size: '15 MB', modified: '01/04/2024', content: '__VIDEO__:billgates' })

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Get a node by ID. */
export function getNode(id: string): FsNode | undefined {
  return nodes[id]
}

/** Resolve a DOS-style path from a directory in the virtual filesystem. */
export function resolvePath(path: string, fromId = 'my-docs'): FsNode | undefined {
  const raw = path.trim().replaceAll('/', '\\')
  if (!raw) return nodes[fromId]
  const drive = raw.match(/^([a-z]):(?:\\|$)/i)?.[1]?.toLowerCase()
  let current = drive ? nodes[`drive-${drive}`] : raw.startsWith('\\') ? nodes['drive-c'] : nodes[fromId]
  if (!current) return undefined
  const rest = raw.replace(/^[a-z]:(?:\\)?/i, '').replace(/^\\+/, '')
  for (const part of rest.split('\\').filter(Boolean)) {
    if (part === '.') continue
    if (part === '..') { current = current.parentId ? nodes[current.parentId] : current; continue }
    const child = current.children?.map((id) => nodes[id]).find((node) => node?.name.toLowerCase() === part.toLowerCase())
    if (!child) return undefined
    current = child
  }
  return current
}

/** Create a new file. Returns undefined if a file with that name already exists. */
export function createFile(parentId: string, name: string, content = ''): FsNode | undefined {
  const parent = nodes[parentId]
  if (!parent?.children || parent.children.some((id) => nodes[id]?.name.toLowerCase() === name.toLowerCase())) return undefined
  const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const file = add({ id, name, type: 'file', parentId, icon: '/icons/notepad.png', content, size: `${Math.max(1, Math.ceil(content.length / 1024))} KB`, modified: new Date().toLocaleDateString() })
  parent.children.push(id)
  window.dispatchEvent(new Event('filesystemchange'))
  return file
}

/** Create a new folder. Returns undefined if a folder with that name already exists. */
export function createFolder(parentId: string, name: string): FsNode | undefined {
  const parent = nodes[parentId]
  if (!parent?.children || parent.children.some((id) => nodes[id]?.name.toLowerCase() === name.toLowerCase())) return undefined
  const id = `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const folder = add({ id, name, type: 'folder', parentId, icon: '/icons/folder.png', children: [], modified: new Date().toLocaleDateString() })
  parent.children.push(id)
  window.dispatchEvent(new Event('filesystemchange'))
  return folder
}

/** Update file content (save). */
export function updateFile(id: string, content: string): void {
  const file = nodes[id]
  if (!file || file.type !== 'file') return
  file.content = content
  file.size = `${Math.max(1, Math.ceil(content.length / 1024))} KB`
  file.modified = new Date().toLocaleDateString()
  window.dispatchEvent(new Event('filesystemchange'))
}

/** Rename a node. */
export function renameNode(id: string, newName: string): void {
  const node = nodes[id]
  if (!node) return
  node.name = newName
  node.modified = new Date().toLocaleDateString()
  window.dispatchEvent(new Event('filesystemchange'))
}

/** List the direct children of a node ID. */
export function listChildren(id: string): FsNode[] {
  const node = nodes[id]
  if (!node?.children) return []
  return node.children.map((cid) => nodes[cid]).filter(Boolean) as FsNode[]
}

/** Get file content. */
export function getFileContent(id: string): string {
  return nodes[id]?.content ?? ''
}

/** Returns the video key if content is a video reference, else null */
export function getVideoKey(content: string): string | null {
  if (content.startsWith('__VIDEO__:')) return content.slice(10)
  return null
}

/** Build a display path string for a node. */
export function getDisplayPath(id: string): string {
  if (id === 'my-computer') return 'My Computer'
  if (id === 'recycle-bin') return 'Recycle Bin'
  const parts: string[] = []
  let current: FsNode | undefined = nodes[id]
  while (current && current.parentId !== null) {
    parts.unshift(current.name)
    current = nodes[current.parentId]
  }
  if (!parts.length) return nodes[id]?.name ?? id
  const top = parts[0]
  if (top === 'Local Disk (C:)') {
    const rest = parts.slice(1)
    return rest.length ? `C:\\${rest.join('\\')}` : 'C:\\'
  }
  return parts.join('\\')
}

/** Move a node to the recycle bin (soft delete). */
export function moveToRecycleBin(id: string): void {
  const node = nodes[id]
  if (!node || node.parentId === null) return
  const parent = nodes[node.parentId]
  if (parent?.children) parent.children = parent.children.filter((c) => c !== id)
  node.parentId = 'recycle-bin'
  node.type = 'recycled'
  const bin = nodes['recycle-bin']
  if (bin.children) bin.children.push(id)
  else bin.children = [id]
  window.dispatchEvent(new Event('filesystemchange'))
}

/** Restore a recycled node back to My Documents. */
export function restoreFromRecycleBin(id: string): void {
  const node = nodes[id]
  if (!node || node.type !== 'recycled') return
  const targetParentId = 'my-docs'
  const bin = nodes['recycle-bin']
  if (bin.children) bin.children = bin.children.filter((c) => c !== id)
  node.parentId = targetParentId
  node.type = node.name.includes('.') ? 'file' : 'folder'
  const parent = nodes[targetParentId]
  if (parent.children) parent.children.push(id)
  else parent.children = [id]
  window.dispatchEvent(new Event('filesystemchange'))
}

/** Empty the recycle bin (permanent delete). */
export function emptyRecycleBin(): void {
  const bin = nodes['recycle-bin']
  if (bin.children) {
    bin.children.forEach((id) => { delete nodes[id] })
    bin.children = []
  }
  window.dispatchEvent(new Event('filesystemchange'))
}
