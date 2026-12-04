import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { listChildren, getNode, createFolder } from '../store/fileSystem'
import { useNotepadStore } from '../store/notepadStore'
import { useWindowStore } from '../store/windowStore'

interface HistoryLine {
  type: 'input' | 'output' | 'error'
  text: string
}

const BOOT_MSG = [
  'Microsoft Windows XP [Version 5.1.2600]',
  '(C) Copyright 1985-2001 Microsoft Corp.',
  'Re:OS Terminal — AI-enhanced',
  '',
]

import type { AppId } from '../store/windowStore'

function runCommand(
  raw: string,
  cwd: string,
  setCwd: (p: string) => void,
  openNote: (id: string) => void,
  openWindow: (id: AppId) => void
): string[] {
  const trimmed = raw.trim()
  if (!trimmed) return []
  const parts  = trimmed.split(/\s+/)
  const cmd    = parts[0].toLowerCase()
  const args   = parts.slice(1)

  switch (cmd) {
    case 'help':
      return [
        'Available commands:',
        '  dir             — list files in current directory',
        '  cd <folder>     — change directory',
        '  cd ..           — go up one level',
        '  mkdir <name>    — create a new folder',
        '  echo <text>     — print text',
        '  type <file>     — open file in Notepad',
        '  cls             — clear screen',
        '  ver             — show version',
        '  start <app>     — open an app (notepad, calc, ie, explorer, winamp)',
        '  exit            — close terminal',
        '  help            — show this list',
      ]

    case 'ver':
      return ['Microsoft Windows XP [Version 5.1.2600] — Re:OS Build 2024']

    case 'cls':
      return ['__CLEAR__']

    case 'dir': {
      const node = getNode(cwd)
      if (!node) return ['The system cannot find the path specified.']
      const children = listChildren(cwd)
      const lines: string[] = [
        ` Directory of ${getCwdDisplay(cwd)}`,
        '',
      ]
      children.forEach((c) => {
        const isDir = c.type === 'folder' || c.type === 'drive'
        lines.push(
          `${c.modified.padEnd(12)} ${isDir ? '<DIR>' : '     '} ${isDir ? '' : (c.size ?? '').padEnd(10)} ${c.name}`
        )
      })
      lines.push('', `  ${children.filter(c => c.type === 'file').length} File(s)   ${children.filter(c => c.type === 'folder').length} Dir(s)`)
      return lines
    }

    case 'cd': {
      if (!args[0]) return [`Current directory: ${getCwdDisplay(cwd)}`]
      if (args[0] === '..') {
        const parent = getNode(cwd)?.parentId
        if (parent) { setCwd(parent); return [`${getCwdDisplay(parent)}`] }
        return ['Already at root.']
      }
      const target = listChildren(cwd).find(
        (c) => c.name.toLowerCase() === args.join(' ').toLowerCase() && (c.type === 'folder' || c.type === 'drive')
      )
      if (target) { setCwd(target.id); return [`${getCwdDisplay(target.id)}`] }
      return [`The system cannot find the path specified: ${args.join(' ')}`]
    }

    case 'mkdir': {
      if (!args[0]) return ['Usage: mkdir <folder name>']
      const name = args.join(' ')
      const result = createFolder(cwd, name)
      if (result) return [`Created folder: ${name}`]
      return [`A folder named "${name}" already exists.`]
    }

    case 'echo':
      return [args.join(' ') || '']

    case 'type': {
      if (!args[0]) return ['Usage: type <filename>']
      const name = args.join(' ')
      const file = listChildren(cwd).find((c) => c.name.toLowerCase() === name.toLowerCase() && c.type === 'file')
      if (!file) return [`File not found: ${name}`]
      openNote(file.id)
      openWindow('notepad')
      return [`Opening ${name} in Notepad...`]
    }

    case 'start': {
      const app = args[0]?.toLowerCase()
      const appMap: Record<string, AppId> = {
        notepad: 'notepad', calc: 'calculator', calculator: 'calculator',
        ie: 'internet-explorer', explorer: 'file-explorer',
        winamp: 'winamp', solitaire: 'solitaire',
        paint: 'paint', wmp: 'windows-media-player',
      }
      if (appMap[app]) { openWindow(appMap[app]); return [`Starting ${app}...`] }
      return [`'${app}' is not recognized. Try: notepad, calc, ie, explorer, winamp, paint, wmp`]
    }

    case 'exit':
      return ['__EXIT__']

    default:
      return [`'${cmd}' is not recognized as an internal or external command.`, `Type 'help' for a list of commands.`]
  }
}

function getCwdDisplay(id: string): string {
  if (id === 'my-docs')    return 'C:\\Documents and Settings\\Administrator\\My Documents'
  if (id === 'my-computer') return 'My Computer'
  if (id === 'my-pictures') return 'C:\\Documents and Settings\\Administrator\\My Documents\\My Pictures'
  if (id === 'my-music')   return 'C:\\Documents and Settings\\Administrator\\My Documents\\My Music'
  if (id === 'my-videos')  return 'C:\\Documents and Settings\\Administrator\\My Documents\\My Videos'
  const node = getNode(id)
  return node ? `C:\\...\\${node.name}` : id
}

export default function TerminalApp() {
  const [lines, setLines] = useState<HistoryLine[]>(() =>
    BOOT_MSG.map((text) => ({ type: 'output' as const, text }))
  )
  const [input, setInput] = useState('')
  const [cwd, setCwd] = useState('my-docs')
  const [cmdHistory, setCmdHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLInputElement>(null)

  const openNote   = useNotepadStore((s) => s.openFile)
  const openWindow = useWindowStore((s) => s.openWindow)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [lines])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const submit = useCallback(() => {
    const raw = input.trim()
    setInput('')
    setHistIdx(-1)

    const inputLine: HistoryLine = { type: 'input', text: `${getCwdDisplay(cwd)}> ${raw}` }
    if (!raw) { setLines((l) => [...l, inputLine]); return }

    setCmdHistory((h) => [raw, ...h.slice(0, 49)])
    const result = runCommand(raw, cwd, setCwd, openNote, openWindow)

    if (result[0] === '__CLEAR__') { setLines([]); return }
    if (result[0] === '__EXIT__')  { openWindow('notepad'); return } // close not possible, refocus notepad

    const outputLines: HistoryLine[] = result.map((text) => ({
      type: (text.includes('not recognized') || text.includes('cannot find') ? 'error' : 'output') as HistoryLine['type'],
      text,
    }))
    setLines((l) => [...l, inputLine, ...outputLines])
  }, [input, cwd, openNote, openWindow])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { submit(); return }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const idx = Math.min(histIdx + 1, cmdHistory.length - 1)
      setHistIdx(idx)
      setInput(cmdHistory[idx] ?? '')
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const idx = Math.max(histIdx - 1, -1)
      setHistIdx(idx)
      setInput(idx === -1 ? '' : cmdHistory[idx])
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      // Tab completion
      const partial = input.split(/\s/).pop() ?? ''
      if (!partial) return
      const match = listChildren(cwd).find((c) => c.name.toLowerCase().startsWith(partial.toLowerCase()))
      if (match) setInput(input.slice(0, input.lastIndexOf(partial)) + match.name)
    }
  }

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: '#0C0C0C', fontFamily: "'Lucida Console', 'Courier New', monospace", fontSize: 13, color: '#C0C0C0' }}
      onClick={() => inputRef.current?.focus()}
    >
      {/* Title bar area */}
      <div className="flex-shrink-0 px-2 py-1 text-[11px]"
        style={{ background: '#000080', color: 'white', borderBottom: '1px solid #000040' }}>
        C:\WINDOWS\system32\cmd.exe
      </div>

      {/* Output */}
      <div className="flex-1 overflow-y-auto px-2 py-1" style={{ scrollbarColor: '#444 #0C0C0C' }}>
        {lines.map((line, i) => (
          <div key={i} style={{
            color: line.type === 'input' ? '#FFFFFF'
              : line.type === 'error' ? '#FF6060'
              : '#C0C0C0',
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
          }}>
            {line.text || '\u00A0'}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input line */}
      <div className="flex items-center flex-shrink-0 px-2 py-1" style={{ borderTop: '1px solid #1A1A1A' }}>
        <span style={{ color: '#20E820', whiteSpace: 'nowrap', marginRight: 4, fontSize: 13 }}>
          {getCwdDisplay(cwd)}&gt;
        </span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 outline-none bg-transparent"
          style={{
            color: '#FFFFFF', fontFamily: "'Lucida Console', 'Courier New', monospace",
            fontSize: 13, border: 'none', caretColor: '#FFFFFF',
          }}
          spellCheck={false}
          autoComplete="off"
        />
        <motion.span
          style={{ display: 'inline-block', width: 8, height: 14, background: '#FFFFFF', marginLeft: 1 }}
          animate={{ opacity: [1, 0] }}
          transition={{ duration: 0.6, repeat: Infinity, repeatType: 'reverse' }}
        />
      </div>
    </div>
  )
}
