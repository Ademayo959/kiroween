import type { ParsedAction } from './gemini'
import { APP_IDS, useWindowStore, type AppId } from '../store/windowStore'
import { useNotepadStore } from '../store/notepadStore'
import { usePaintStore, type Shape } from '../store/paintStore'
import { useMediaStore, VIDEO_MAP } from '../store/mediaStore'
import { animalShapes } from './paintPresets'
import { createFile, createFolder, getDisplayPath, listChildren, resolvePath } from '../store/fileSystem'

const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d)
const isAppId = (v: string): v is AppId => (APP_IDS as string[]).includes(v)

/** Strip characters Windows does not allow in file names. */
const cleanName = (v: string): string => v.replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 60)

const ROOT_ALIASES: Record<string, string> = {
  'my documents': 'my-docs',
  documents: 'my-docs',
  'my pictures': 'my-pictures',
  pictures: 'my-pictures',
  'my music': 'my-music',
  music: 'my-music',
  'my videos': 'my-videos',
  videos: 'my-videos',
  desktop: 'user-desktop',
}

/** Turn a friendly or DOS-style path into a folder id, creating any missing folders on the way. */
function resolveFolder(path: string): string {
  const raw = path.trim()
  if (!raw) return 'my-docs'

  if (/^[a-z]:/i.test(raw)) {
    const node = resolvePath(raw.replace(/\//g, '\\'))
    return node && (node.type === 'folder' || node.type === 'drive') ? node.id : 'my-docs'
  }

  const parts = raw.replace(/\\/g, '/').split('/').map((p) => p.trim()).filter(Boolean)
  const rootId = ROOT_ALIASES[parts[0]?.toLowerCase() ?? '']
  let current = rootId ?? 'my-docs'
  for (const part of rootId ? parts.slice(1) : parts) {
    const name = cleanName(part)
    if (!name) continue
    const existing = listChildren(current).find((c) => c.type === 'folder' && c.name.toLowerCase() === name.toLowerCase())
    if (existing) { current = existing.id; continue }
    const made = createFolder(current, name)
    if (!made) break
    current = made.id
  }
  return current
}

/** First free name in a folder: "todo.txt", then "todo (2).txt", and so on. */
function freeName(folderId: string, name: string): string {
  const taken = new Set(listChildren(folderId).map((c) => c.name.toLowerCase()))
  if (!taken.has(name.toLowerCase())) return name
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  for (let i = 2; i < 100; i++) {
    const candidate = `${stem} (${i})${ext}`
    if (!taken.has(candidate.toLowerCase())) return candidate
  }
  return `${stem} (${Date.now()})${ext}`
}

/**
 * Carry out the actions Clippy asked for. Returns one short note per thing that happened or failed,
 * so the chat can report what really occurred.
 */
export function runActions(actions: ParsedAction[]): string[] {
  const notes: string[] = []
  const windows = useWindowStore.getState()
  let touchedFiles = false

  for (const a of actions) {
    switch (a.type) {
      case 'open': {
        const id = str(a.appId)
        if (isAppId(id)) windows.openWindow(id)
        else notes.push(`I don't have a program called "${id}".`)
        break
      }

      case 'notepad-set':
        windows.openWindow('notepad')
        useNotepadStore.getState().setContent(str(a.content))
        break
      case 'notepad-append':
        windows.openWindow('notepad')
        useNotepadStore.getState().appendContent(str(a.content))
        break
      case 'notepad-clear':
        useNotepadStore.getState().clearContent()
        break

      case 'paint-draw': {
        const subject = str(a.subject)
        const ready = subject ? animalShapes(subject, str(a.color)) : null
        const custom = (Array.isArray(a.shapes) ? a.shapes : [])
          .filter((s): s is Shape => !!s && typeof s === 'object' && typeof (s as Shape).type === 'string')
        if (subject && !ready && custom.length === 0) { notes.push(`I can't draw a "${subject}" from memory yet.`); break }
        const shapes = [...(ready ?? []), ...custom].slice(0, 300)
        if (shapes.length === 0) { notes.push('I could not work out what to draw.'); break }
        windows.openWindow('paint')
        usePaintStore.getState().enqueue(shapes)
        break
      }

      case 'fs-create-folder': {
        const name = cleanName(str(a.name))
        if (!name) { notes.push('I need a name to create a folder.'); break }
        const parentId = resolveFolder(str(a.path))
        const existing = listChildren(parentId).find((c) => c.type === 'folder' && c.name.toLowerCase() === name.toLowerCase())
        if (existing) { notes.push(`The folder "${name}" already exists in ${getDisplayPath(parentId)}.`); break }
        if (createFolder(parentId, name)) {
          notes.push(`Created folder "${name}" in ${getDisplayPath(parentId)}.`)
          touchedFiles = true
        } else {
          notes.push(`I couldn't create the folder "${name}".`)
        }
        break
      }

      case 'fs-create-file': {
        let name = cleanName(str(a.name, 'New Text Document.txt'))
        if (!name) name = 'New Text Document.txt'
        if (!name.includes('.')) name += '.txt'
        const parentId = resolveFolder(str(a.path))
        const finalName = freeName(parentId, name)
        if (createFile(parentId, finalName, str(a.content).slice(0, 100_000))) {
          notes.push(`Created file "${finalName}" in ${getDisplayPath(parentId)}.`)
          touchedFiles = true
        } else {
          notes.push(`I couldn't create the file "${finalName}".`)
        }
        break
      }

      case 'play-video': {
        const key = str(a.video)
        const video = VIDEO_MAP[key]
        if (!video) { notes.push(`I don't have a video called "${key}".`); break }
        useMediaStore.getState().playVideo(key, video.title)
        windows.openWindow('windows-media-player')
        break
      }

      default:
        break
    }
  }

  if (touchedFiles) windows.openWindow('my-documents')
  return notes
}
