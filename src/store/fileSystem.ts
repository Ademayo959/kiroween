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
add({ id: 'drive-c', name: 'Local Disk (C:)',  type: 'drive', parentId: 'my-computer', icon: '/icons/my-computer.png', children: ['doc-settings'], modified: '' })
add({ id: 'drive-d', name: 'CD Drive (D:)',    type: 'drive', parentId: 'my-computer', icon: '/icons/my-computer.png', children: [],               modified: '' })

// ── C:\Documents and Settings ────────────────────────────────────────────
add({ id: 'doc-settings', name: 'Documents and Settings', type: 'folder', parentId: 'drive-c',    icon: '/icons/folder.png', children: ['user-folder'], modified: '01/01/2024' })
add({ id: 'user-folder',  name: 'Administrator',          type: 'folder', parentId: 'doc-settings', icon: '/icons/folder.png', children: ['my-docs', 'user-desktop'], modified: '01/01/2024' })
add({ id: 'user-desktop', name: 'Desktop',                type: 'folder', parentId: 'user-folder',  icon: '/icons/folder.png', children: [],             modified: '01/01/2024' })

// ── My Documents ─────────────────────────────────────────────────────────
add({ id: 'my-docs',     name: 'My Documents', type: 'folder', parentId: 'user-folder', icon: '/icons/my-documents.png', children: ['my-pictures', 'my-music', 'my-videos', 'file-notes', 'file-resume', 'file-budget', 'file-report'], modified: '15/03/2024' })
add({ id: 'my-pictures', name: 'My Pictures',  type: 'folder', parentId: 'my-docs',     icon: '/icons/my-pictures.png',  children: ['file-bliss', 'file-screenshot'], modified: '12/03/2024' })
add({ id: 'my-music',    name: 'My Music',     type: 'folder', parentId: 'my-docs',     icon: '/icons/my-music.png',     children: ['file-playlist', 'file-wpl'],     modified: '14/03/2024' })
add({ id: 'my-videos',   name: 'My Videos',    type: 'folder', parentId: 'my-docs',     icon: '/icons/folder.png',       children: ['file-rickroll', 'file-shuttle', 'file-billgates'],  modified: '10/03/2024' })

// ── Files inside My Documents ─────────────────────────────────────────────
add({ id: 'file-notes',      name: 'notes.txt',          type: 'file', parentId: 'my-docs',     icon: '/icons/notepad.png', size: '1 KB',   modified: '15/03/2024', content: 'Hello, World!\n\nThis is a sample notes file.' })
add({ id: 'file-resume',     name: 'resume.doc',         type: 'file', parentId: 'my-docs',     icon: '/icons/notepad.png', size: '28 KB',  modified: '08/03/2024', content: 'Curriculum Vitae\n\nName: Administrator' })
add({ id: 'file-budget',     name: 'budget.xls',         type: 'file', parentId: 'my-docs',     icon: '/icons/notepad.png', size: '14 KB',  modified: '05/03/2024', content: 'Budget spreadsheet data...' })
add({ id: 'file-report',     name: 'report_final.pdf',   type: 'file', parentId: 'my-docs',     icon: '/icons/notepad.png', size: '220 KB', modified: '01/03/2024', content: 'Report content...' })

// ── Files inside My Pictures ─────────────────────────────────────────────
add({ id: 'file-bliss',      name: 'bliss.jpg',          type: 'file', parentId: 'my-pictures', icon: '/icons/notepad.png', size: '1.2 MB', modified: '12/03/2024' })
add({ id: 'file-screenshot', name: 'screenshot.png',     type: 'file', parentId: 'my-pictures', icon: '/icons/notepad.png', size: '340 KB', modified: '11/03/2024' })

// ── Files inside My Music ────────────────────────────────────────────────
add({ id: 'file-playlist',   name: 'playlist.m3u',       type: 'file', parentId: 'my-music',    icon: '/icons/notepad.png', size: '2 KB',   modified: '14/03/2024' })
add({ id: 'file-wpl',        name: 'favourites.wpl',     type: 'file', parentId: 'my-music',    icon: '/icons/notepad.png', size: '4 KB',   modified: '10/03/2024' })
// ── Video files ──────────────────────────────────────────────────────────
add({ id: 'file-rickroll',   name: 'Never Gonna Give You Up.mp4', type: 'file', parentId: 'my-videos', icon: '/icons/windows-media-player.svg', size: '18 MB', modified: '01/04/2024', content: '__VIDEO__:rickroll' })
add({ id: 'file-shuttle',    name: 'Space Shuttle Launch.mp4',    type: 'file', parentId: 'my-videos', icon: '/icons/windows-media-player.svg', size: '22 MB', modified: '01/04/2024', content: '__VIDEO__:shuttle' })
add({ id: 'file-billgates',  name: "Hello, I'm Bill Gates.mp4",   type: 'file', parentId: 'my-videos', icon: '/icons/windows-media-player.svg', size: '15 MB', modified: '01/04/2024', content: '__VIDEO__:billgates' })

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Get a node by ID. Returns undefined if not found. */
export function getNode(id: string): FsNode | undefined {
  return nodes[id]
}

/** List the direct children of a node ID. */
export function listChildren(id: string): FsNode[] {
  const node = nodes[id]
  if (!node?.children) return []
  return node.children.map((cid) => nodes[cid]).filter(Boolean) as FsNode[]
}

/** Build a display path string for a node (e.g. "C:\Documents and Settings\Administrator\My Documents"). */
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

  // Drive gets "C:\" prefix treatment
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

  // Remove from parent's children
  const parent = nodes[node.parentId]
  if (parent?.children) {
    parent.children = parent.children.filter((c) => c !== id)
  }

  // Reparent to recycle-bin, mark type
  node.parentId = 'recycle-bin'
  node.type = 'recycled'

  const bin = nodes['recycle-bin']
  if (bin.children) bin.children.push(id)
  else bin.children = [id]
}

/** Restore a recycled node back to its original parent. */
export function restoreFromRecycleBin(id: string): void {
  const node = nodes[id]
  if (!node || node.type !== 'recycled') return

  // We stored parentId as 'recycle-bin'; we need the original — not tracked yet.
  // For now, restore to My Documents as a safe fallback.
  const targetParentId = 'my-docs'
  const bin = nodes['recycle-bin']
  if (bin.children) bin.children = bin.children.filter((c) => c !== id)

  node.parentId = targetParentId
  node.type = node.name.includes('.') ? 'file' : 'folder'

  const parent = nodes[targetParentId]
  if (parent.children) parent.children.push(id)
  else parent.children = [id]
}

/** Empty the recycle bin (permanent delete). */
export function emptyRecycleBin(): void {
  const bin = nodes['recycle-bin']
  if (bin.children) {
    bin.children.forEach((id) => { delete nodes[id] })
    bin.children = []
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Mutations — file/folder creation, rename, move
// ─────────────────────────────────────────────────────────────────────────────

let nodeCounter = 1000

/** Create a new folder inside parentId. Returns the new node. */
export function createFolder(parentId: string, name: string): FsNode {
  const id = `folder-${++nodeCounter}`
  const now = new Date().toLocaleDateString('en-GB')
  const node: FsNode = {
    id, name, type: 'folder', parentId,
    icon: '/icons/folder.png', children: [], modified: now,
  }
  nodes[id] = node
  const parent = nodes[parentId]
  if (parent) { parent.children = [...(parent.children ?? []), id] }
  return node
}

/** Create a new text file inside parentId. Returns the new node. */
export function createFile(parentId: string, name: string, content = ''): FsNode {
  const id = `file-${++nodeCounter}`
  const now = new Date().toLocaleDateString('en-GB')
  const node: FsNode = {
    id, name, type: 'file', parentId,
    icon: '/icons/notepad.png', content, size: `${content.length} B`, modified: now,
  }
  nodes[id] = node
  const parent = nodes[parentId]
  if (parent) { parent.children = [...(parent.children ?? []), id] }
  return node
}

/** Rename a node. */
export function renameNode(id: string, newName: string): void {
  const node = nodes[id]
  if (!node) return
  node.name = newName
  node.modified = new Date().toLocaleDateString('en-GB')
}

/** Move a node to a new parent folder. */
export function moveNode(id: string, newParentId: string): void {
  const node = nodes[id]
  if (!node || node.parentId === newParentId) return
  // Remove from old parent
  if (node.parentId) {
    const old = nodes[node.parentId]
    if (old?.children) old.children = old.children.filter((c) => c !== id)
  }
  // Add to new parent
  node.parentId = newParentId
  const newParent = nodes[newParentId]
  if (newParent) { newParent.children = [...(newParent.children ?? []), id] }
  node.modified = new Date().toLocaleDateString('en-GB')
}

/** Get file content. */
export function getFileContent(id: string): string {
  return nodes[id]?.content ?? ''
}

/** Save file content. */
export function saveFileContent(id: string, content: string): void {
  const node = nodes[id]
  if (!node) return
  node.content = content
  node.size = `${content.length} B`
  node.modified = new Date().toLocaleDateString('en-GB')
}
