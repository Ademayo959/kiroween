import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { generateText } from '../lib/gemini'
import { createFile, createFolder, getDisplayPath, listChildren, updateFile } from '../store/fileSystem'

// ─────────────────────────────────────────────────────────────────────────────
// Kiro Studio — Kiro imagined as a desktop program from 2001.
// Menus, flat toolbar, project tree with [+] boxes, tabbed documents, an Output
// window, a status bar and a Next/Back wizard.
// ─────────────────────────────────────────────────────────────────────────────

type DocName = 'requirements.md' | 'design.md' | 'tasks.md'
const DOC_NAMES: DocName[] = ['requirements.md', 'design.md', 'tasks.md']

interface KiroFile { key: string; name: string; dir: string[]; content: string }
interface Spec { id: string; title: string; keys: string[] }
interface LogLine { time: string; text: string }
interface Wizard { step: 1 | 2 | 3; description: string; name: string; running: boolean; progress: number; error: string; done: boolean; savedTo: string }

const FONT = 'Tahoma, sans-serif'
const MONO = "'Lucida Console', 'Courier New', monospace"

// ── Sample workspace ─────────────────────────────────────────────────────────

const SAMPLE_REQUIREMENTS = `# Requirements Document

## Introduction
Re:OS recreates the Windows XP desktop in a web browser and adds modern AI to its classic programs.

### Requirement 1
**User Story:** As a user, I want to open familiar programs in draggable windows, so that the desktop feels like the original.

#### Acceptance Criteria
1. WHEN the user double-clicks a desktop icon THEN the system SHALL open the program in a window.
2. WHEN the user drags a title bar THEN the system SHALL move the window.
3. WHEN the user clicks Minimize THEN the system SHALL send the window to the taskbar.

### Requirement 2
**User Story:** As a user, I want an assistant that can use the programs for me, so that I can ask for things in plain English.

#### Acceptance Criteria
1. WHEN the user asks Clippy to draw something THEN the system SHALL open Paint and draw it.
2. WHEN the user asks Clippy to create a folder THEN the system SHALL create it in File Explorer.
`

const SAMPLE_DESIGN = `# Design Document

## Overview
A window manager hosts independent programs. Programs share state through small stores.

## Architecture
  Desktop -> Window Manager -> Program (Notepad, Paint, ...)
                  |
              Shared stores (files, notepad, paint, media)

## Components and Interfaces
- XPWindow: title bar, drag, resize, minimize, maximize
- ClippyApp: chat plus an action runner
- FileExplorerApp: browses the virtual file system

## Data Models
FsNode { id, name, type, parentId, content }
`

const SAMPLE_TASKS = `# Implementation Plan

- [x] 1. Build the window manager
  - [x] 1.1 Dragging and resizing
  - [x] 1.2 Minimize, maximize and close
- [x] 2. Add Notepad and File Explorer
- [ ] 3. Let Clippy draw in Paint
  - [ ] 3.1 Define the shape format
  - [ ] 3.2 Draw shapes one at a time
- [ ] 4. Let Clippy create folders and files
`

const STEERING_PRODUCT = `# Product

Re:OS is a web desktop that looks and feels like Windows XP.
Every program should behave like its original, with AI added where it helps.
`

const STEERING_TECH = `# Tech

- React, TypeScript, Vite
- Zustand for shared state
- Gemini API for AI features
`

const HOOK_SAVE = `{
  "name": "Lint on Save",
  "trigger": "PostFileSave",
  "matcher": "\\\\.(ts|tsx)$",
  "action": { "type": "command", "command": "npm run lint" }
}
`

function fileEntry(key: string, name: string, dir: string[], content: string): KiroFile {
  return { key, name, dir, content }
}

const SAMPLE_KEYS = {
  req: 'spec:sample:requirements.md',
  design: 'spec:sample:design.md',
  tasks: 'spec:sample:tasks.md',
  product: 'steer:product.md',
  tech: 'steer:tech.md',
  hook: 'hook:lint-on-save.kiro.hook',
}

const INITIAL_FILES: Record<string, KiroFile> = Object.fromEntries(
  [
    fileEntry(SAMPLE_KEYS.req, 'requirements.md', ['Kiro Projects', 'resurrect-the-desktop'], SAMPLE_REQUIREMENTS),
    fileEntry(SAMPLE_KEYS.design, 'design.md', ['Kiro Projects', 'resurrect-the-desktop'], SAMPLE_DESIGN),
    fileEntry(SAMPLE_KEYS.tasks, 'tasks.md', ['Kiro Projects', 'resurrect-the-desktop'], SAMPLE_TASKS),
    fileEntry(SAMPLE_KEYS.product, 'product.md', ['Kiro Projects', '.kiro', 'steering'], STEERING_PRODUCT),
    fileEntry(SAMPLE_KEYS.tech, 'tech.md', ['Kiro Projects', '.kiro', 'steering'], STEERING_TECH),
    fileEntry(SAMPLE_KEYS.hook, 'lint-on-save.kiro.hook', ['Kiro Projects', '.kiro', 'hooks'], HOOK_SAVE),
  ].map((f) => [f.key, f]),
)

const STEERING_KEYS = [SAMPLE_KEYS.product, SAMPLE_KEYS.tech]
const HOOK_KEYS = [SAMPLE_KEYS.hook]

// ── Saving to the Re:OS file system ──────────────────────────────────────────

function ensureFolder(parentId: string, name: string): string | undefined {
  const found = listChildren(parentId).find((c) => c.type === 'folder' && c.name.toLowerCase() === name.toLowerCase())
  return found?.id ?? createFolder(parentId, name)?.id
}

/** Write a file under My Documents following its `dir` path. Returns the folder's display path. */
function saveToDisk(file: KiroFile): string | null {
  let folder: string | undefined = 'my-docs'
  for (const part of file.dir) {
    folder = ensureFolder(folder, part)
    if (!folder) return null
  }
  const existing = listChildren(folder).find((c) => c.type === 'file' && c.name.toLowerCase() === file.name.toLowerCase())
  if (existing) updateFile(existing.id, file.content)
  else createFile(folder, file.name, file.content)
  return getDisplayPath(folder)
}

const slug = (text: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'new-spec'

const stripFence = (text: string): string => text.trim().replace(/^```(?:markdown|md)?\s*\n/i, '').replace(/\n```\s*$/, '')

// ── Generation prompts ───────────────────────────────────────────────────────

const KIRO_SYSTEM = 'You are Kiro, a spec-driven development assistant. Reply with clear, concise Markdown only: no preamble, no closing remarks, and do not wrap the whole document in a code fence.'

function promptFor(doc: DocName, idea: string, done: Partial<Record<DocName, string>>): string {
  if (doc === 'requirements.md') {
    return `Write requirements.md for this feature idea. Use a "# Requirements Document" title, a short "## Introduction", then 4 to 6 sections titled "### Requirement N". Each section has a line "**User Story:** As a <role>, I want <feature>, so that <benefit>" and a "#### Acceptance Criteria" heading followed by a numbered list written as "WHEN <event> THEN the system SHALL <behaviour>". Keep it under 450 words.\n\nFeature idea:\n${idea}`
  }
  if (doc === 'design.md') {
    return `Using the requirements below, write design.md with these sections: "# Design Document", "## Overview", "## Architecture" (a short description and a simple text diagram), "## Components and Interfaces", "## Data Models", "## Error Handling", "## Testing Strategy". Keep it under 450 words.\n\nRequirements:\n${done['requirements.md'] ?? ''}`
  }
  return `Using the requirements and design below, write tasks.md: a "# Implementation Plan" title followed by a checklist of coding tasks. Format every top-level task exactly as "- [ ] 1. Task title" and every sub-task as "  - [ ] 1.1 Sub-task title" (two-space indent). End each task with a line like "_Requirements: 1.1_". Write 8 to 12 top-level tasks.\n\nRequirements:\n${done['requirements.md'] ?? ''}\n\nDesign:\n${done['design.md'] ?? ''}`
}

// ── Small UI pieces ──────────────────────────────────────────────────────────

const raisedBtn: CSSProperties = {
  minWidth: 75, height: 23, padding: '0 10px', fontSize: 11, fontFamily: FONT, cursor: 'default',
  border: '1px solid #003C74', borderRadius: 3, color: '#000',
  background: 'linear-gradient(#FFFFFF, #ECEBE5 86%, #D6D0C5)',
}

function XPButton({ children, onClick, disabled, primary }: { children: ReactNode; onClick?: () => void; disabled?: boolean; primary?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...raisedBtn,
        ...(primary && !disabled ? { boxShadow: 'inset 0 0 0 2px #98B8EA' } : {}),
        ...(disabled ? { color: '#A0A0A0', borderColor: '#C9C7BA', background: '#F4F3EE' } : {}),
      }}
    >
      {children}
    </button>
  )
}

function Progress({ value }: { value: number }) {
  const total = 30
  const filled = Math.round(Math.min(1, Math.max(0, value)) * total)
  return (
    <div style={{ height: 18, padding: 2, display: 'flex', gap: 2, background: '#FFFFFF', border: '1px solid #686868', borderRadius: 3 }}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} style={{ flex: 1, background: i < filled ? 'linear-gradient(#A9EBA9, #2FB52F 50%, #A9EBA9)' : 'transparent' }} />
      ))}
    </div>
  )
}

function Dialog({ title, width, onClose, children }: { title: string; width: number; onClose?: () => void; children: ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center z-40" style={{ background: 'rgba(0,0,0,0.35)' }}>
      <div style={{ width, background: '#ECE9D8', border: '3px solid #0054E3', borderTop: 'none', borderRadius: '8px 8px 0 0', boxShadow: '3px 4px 10px rgba(0,0,0,0.5)' }}>
        <div className="flex items-center px-2" style={{ height: 26, borderRadius: '5px 5px 0 0', background: 'linear-gradient(180deg, #0A246A 0%, #2A53C8 8%, #3B6BD4 40%, #3B6BD4 88%, #A6CAF0 100%)' }}>
          <img src="/icons/kiro.svg" width={14} height={14} alt="" />
          <span className="ml-1 flex-1 text-[12px] font-bold" style={{ color: '#fff', textShadow: '1px 1px 1px rgba(0,0,0,0.5)' }}>{title}</span>
          {onClose && (
            <button onClick={onClose} aria-label="Close" className="flex items-center justify-center" style={{ width: 21, height: 21, borderRadius: 3, border: '1px solid #fff', background: 'linear-gradient(180deg, #E0685E, #C7372F)' }}>
              <svg width="9" height="9" viewBox="0 0 9 9"><path d="M1 1 L8 8 M8 1 L1 8" stroke="#fff" strokeWidth="1.8" /></svg>
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  )
}

function TreeRow({ level, label, icon, expandable, expanded, selected, onToggle, onSelect, onOpen }: {
  level: number; label: string; icon: string; expandable?: boolean; expanded?: boolean; selected?: boolean
  onToggle?: () => void; onSelect: () => void; onOpen?: () => void
}) {
  return (
    <div
      onClick={onSelect}
      onDoubleClick={onOpen ?? onToggle}
      className="flex items-center gap-1 whitespace-nowrap"
      style={{ paddingLeft: 4 + level * 16, height: 18, cursor: 'default' }}
    >
      <span
        onClick={(e) => { e.stopPropagation(); onToggle?.() }}
        className="flex items-center justify-center flex-shrink-0"
        style={{ width: 9, height: 9, fontSize: 9, lineHeight: '7px', visibility: expandable ? 'visible' : 'hidden', background: '#fff', border: '1px solid #808080', color: '#000' }}
      >
        {expanded ? '-' : '+'}
      </span>
      <img src={icon} width={16} height={16} alt="" draggable={false} />
      <span className="px-[2px]" style={{ background: selected ? '#316AC5' : 'transparent', color: selected ? '#fff' : '#000', outline: selected ? '1px dotted #fff' : 'none' }}>{label}</span>
    </div>
  )
}

function TaskChecklist({ content, onChange }: { content: string; onChange: (next: string) => void }) {
  const lines = content.split('\n')
  return (
    <div className="p-3 text-[12px]" style={{ fontFamily: FONT }}>
      {lines.map((line, i) => {
        const m = line.match(/^(\s*)- \[( |x|X)\]\s+(.*)$/)
        if (!m) {
          if (line.startsWith('#')) return <div key={i} className="font-bold text-[14px] mb-2">{line.replace(/^#+\s*/, '')}</div>
          return <div key={i} style={{ whiteSpace: 'pre-wrap', color: '#444', minHeight: 6 }}>{line}</div>
        }
        const checked = m[2] !== ' '
        return (
          <label key={i} className="flex items-start gap-2 py-[2px]" style={{ paddingLeft: Math.floor(m[1].length / 2) * 18 }}>
            <input
              type="checkbox"
              checked={checked}
              onChange={() => { const next = [...lines]; next[i] = `${m[1]}- [${checked ? ' ' : 'x'}] ${m[3]}`; onChange(next.join('\n')) }}
            />
            <span style={{ textDecoration: checked ? 'line-through' : 'none', color: checked ? '#808080' : '#000' }}>{m[3]}</span>
          </label>
        )
      })}
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────

export default function KiroApp() {
  const [booting, setBooting] = useState(true)
  const [files, setFiles] = useState<Record<string, KiroFile>>(INITIAL_FILES)
  const [specs, setSpecs] = useState<Spec[]>([{ id: 'sample', title: 'resurrect-the-desktop', keys: [SAMPLE_KEYS.req, SAMPLE_KEYS.design, SAMPLE_KEYS.tasks] }])
  const [tabs, setTabs] = useState<string[]>([SAMPLE_KEYS.req])
  const [active, setActive] = useState(SAMPLE_KEYS.req)
  const [selected, setSelected] = useState(SAMPLE_KEYS.req)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ ws: true, specs: true, 'spec:sample': true, steering: false, hooks: false })
  const [taskView, setTaskView] = useState(true)
  const [showExplorer, setShowExplorer] = useState(true)
  const [showOutput, setShowOutput] = useState(true)
  const [log, setLog] = useState<LogLine[]>([{ time: new Date().toLocaleTimeString(), text: 'Kiro Studio 1.0 is ready.' }])
  const [status, setStatus] = useState('Ready')
  const [menu, setMenu] = useState<string | null>(null)
  const [about, setAbout] = useState(false)
  const [wizard, setWizard] = useState<Wizard | null>(null)
  const cancelRef = useRef(false)
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = window.setTimeout(() => setBooting(false), 1800)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [log])

  const say = (text: string) => setLog((l) => [...l.slice(-199), { time: new Date().toLocaleTimeString(), text }])
  const toggle = (key: string) => setExpanded((e) => ({ ...e, [key]: !e[key] }))

  const openFile = (key: string) => {
    setTabs((t) => (t.includes(key) ? t : [...t, key]))
    setActive(key)
    setSelected(key)
  }

  const closeTab = (key: string) => {
    const remaining = tabs.filter((t) => t !== key)
    setTabs(remaining)
    if (active === key) setActive(remaining[remaining.length - 1] ?? '')
  }

  const setContent = (key: string, content: string) => setFiles((f) => (f[key] ? { ...f, [key]: { ...f[key], content } } : f))

  const saveOne = (file: KiroFile) => {
    const where = saveToDisk(file)
    say(where ? `Saved ${file.name} to ${where}.` : `Could not save ${file.name}.`)
    setStatus(where ? 'Saved' : 'Save failed')
  }

  const saveActive = () => { const f = files[active]; if (f) saveOne(f) }
  const saveAll = () => { Object.values(files).forEach(saveOne) }

  // ── New Spec wizard ────────────────────────────────────────────────────────

  const openWizard = () => setWizard({ step: 1, description: '', name: '', running: false, progress: 0, error: '', done: false, savedTo: '' })

  const generate = async (description: string, title: string) => {
    cancelRef.current = false
    const specId = `${Date.now()}`
    const dir = ['Kiro Projects', title]
    const keys = DOC_NAMES.map((n) => `spec:${specId}:${n}`)
    const placeholder = '(Kiro is still working on this document...)'

    setFiles((prev) => {
      const next = { ...prev }
      DOC_NAMES.forEach((n, i) => { next[keys[i]] = fileEntry(keys[i], n, dir, placeholder) })
      return next
    })
    setSpecs((prev) => [...prev, { id: specId, title, keys }])
    setExpanded((e) => ({ ...e, specs: true, [`spec:${specId}`]: true }))
    openFile(keys[0])
    say(`Creating spec "${title}"...`)

    const done: Partial<Record<DocName, string>> = {}
    try {
      for (let i = 0; i < DOC_NAMES.length; i++) {
        if (cancelRef.current) throw new Error('Cancelled.')
        const name = DOC_NAMES[i]
        setStatus(`Generating ${name}...`)
        say(`Generating ${name}...`)
        setWizard((w) => (w ? { ...w, progress: (i + 0.5) / DOC_NAMES.length } : w))
        const text = stripFence(await generateText(KIRO_SYSTEM, promptFor(name, description, done)))
        done[name] = text
        setFiles((prev) => ({ ...prev, [keys[i]]: { ...prev[keys[i]], content: text } }))
        say(`${name} generated.`)
      }
      let savedTo = ''
      DOC_NAMES.forEach((n, i) => { savedTo = saveToDisk(fileEntry(keys[i], n, dir, done[n] ?? '')) ?? savedTo })
      say(`Saved to ${savedTo}.`)
      setStatus('Ready')
      setWizard((w) => (w ? { ...w, running: false, done: true, progress: 1, savedTo } : w))
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      say(`Error: ${message}`)
      setStatus('Error')
      const finished = Object.keys(done).length
      if (finished === 0) {
        setSpecs((prev) => prev.filter((s) => s.id !== specId))
        setFiles((prev) => { const next = { ...prev }; keys.forEach((k) => delete next[k]); return next })
        setTabs((t) => t.filter((k) => !keys.includes(k)))
        setActive((a) => (keys.includes(a) ? SAMPLE_KEYS.req : a))
      } else {
        setFiles((prev) => {
          const next = { ...prev }
          DOC_NAMES.forEach((n, i) => { if (!done[n]) next[keys[i]] = { ...next[keys[i]], content: `(Not generated: ${message})` } })
          return next
        })
      }
      setWizard((w) => (w ? { ...w, running: false, error: message } : w))
    }
  }

  const wizardNext = () => {
    if (!wizard) return
    if (wizard.step === 1) {
      setWizard({ ...wizard, step: 2, name: wizard.name || slug(wizard.description) })
    } else if (wizard.step === 2) {
      const title = slug(wizard.name)
      setWizard({ ...wizard, step: 3, name: title, running: true, progress: 0, error: '', done: false })
      void generate(wizard.description.trim(), title)
    }
  }

  const wizardBack = () => { if (wizard && wizard.step > 1 && !wizard.running) setWizard({ ...wizard, step: (wizard.step - 1) as 1 | 2, error: '' }) }
  const wizardCancel = () => { cancelRef.current = true; setWizard(null) }

  // ── Menus ──────────────────────────────────────────────────────────────────

  const menus: Record<string, { label: string; run: () => void }[]> = {
    File: [
      { label: 'New Spec Wizard...', run: openWizard },
      { label: 'Save', run: saveActive },
      { label: 'Save All', run: saveAll },
    ],
    View: [
      { label: `${showExplorer ? '\u2713 ' : '    '}Project Explorer`, run: () => setShowExplorer((v) => !v) },
      { label: `${showOutput ? '\u2713 ' : '    '}Output Window`, run: () => setShowOutput((v) => !v) },
      { label: `${taskView ? '\u2713 ' : '    '}Task Checklist`, run: () => setTaskView((v) => !v) },
    ],
    Spec: [{ label: 'New Spec Wizard...', run: openWizard }],
    Help: [{ label: 'About Kiro Studio', run: () => setAbout(true) }],
  }

  // ── Render helpers ─────────────────────────────────────────────────────────

  const visibleTabs = tabs.filter((k) => files[k])
  const file = files[active]
  const showChecklist = file?.name === 'tasks.md' && taskView

  const fileRows = (keys: string[], level: number) =>
    keys.filter((k) => files[k]).map((k) => (
      <TreeRow key={k} level={level} label={files[k].name} icon="/icons/notepad.png" selected={selected === k} onSelect={() => setSelected(k)} onOpen={() => openFile(k)} />
    ))

  const toolBtn = (label: string, onClick: () => void, icon: ReactNode) => (
    <button onClick={onClick} className="flex items-center gap-1 px-2 text-[11px] hover:bg-[#DCE8F7]" style={{ height: 24, border: '1px solid transparent', cursor: 'default' }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#316AC5' }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'transparent' }}>
      {icon}{label}
    </button>
  )

  const floppy = (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M1.5 1.5 H12.5 L14.5 3.5 V14.5 H1.5 Z" fill="#2F4F9F" stroke="#14204F" />
      <rect x="4" y="1.5" width="7" height="4.5" fill="#E8EDF8" stroke="#14204F" strokeWidth="0.6" />
      <rect x="9" y="2.3" width="1.4" height="2.8" fill="#14204F" />
      <rect x="3.5" y="9" width="9" height="5" fill="#F4F4F4" stroke="#14204F" strokeWidth="0.6" />
    </svg>
  )

  return (
    <div className="relative flex flex-col h-full select-none" style={{ background: '#ECE9D8', fontFamily: FONT, fontSize: 11 }} onClick={() => setMenu(null)}>

      {/* Menu bar */}
      <div className="flex items-center flex-shrink-0 px-1" style={{ height: 22, borderBottom: '1px solid #C0BDB4' }} onClick={(e) => e.stopPropagation()}>
        {Object.keys(menus).map((m) => (
          <div key={m} className="relative h-full">
            <button
              onClick={() => setMenu(menu === m ? null : m)}
              onMouseEnter={() => { if (menu) setMenu(m) }}
              className={`px-2 h-full ${menu === m ? 'bg-[#316AC5] text-white' : 'hover:bg-[#D8D5CA]'}`}
              style={{ cursor: 'default' }}
            >{m}</button>
            {menu === m && (
              <div className="absolute left-0 top-full min-w-[170px] py-1 z-30" style={{ background: '#F4F2EA', border: '1px solid #777', boxShadow: '2px 2px 4px rgba(0,0,0,0.35)' }}>
                {menus[m].map((item) => (
                  <button key={item.label} onClick={() => { setMenu(null); item.run() }} className="block w-full text-left px-4 py-[3px] whitespace-pre hover:bg-[#316AC5] hover:text-white" style={{ cursor: 'default' }}>
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-1 px-1 flex-shrink-0" style={{ height: 30, background: 'linear-gradient(#F8F7F1, #E1DED2)', borderBottom: '1px solid #A8A69E' }}>
        {toolBtn('New Spec', openWizard, <img src="/icons/toolbar-new-folder.png" width={16} height={16} alt="" />)}
        {toolBtn('Save', saveActive, floppy)}
        {toolBtn('Save All', saveAll, floppy)}
        <div style={{ width: 1, height: 20, background: '#A8A69E', margin: '0 4px' }} />
        {toolBtn('Output', () => setShowOutput((v) => !v), <img src="/icons/notepad.png" width={16} height={16} alt="" />)}
        <div className="flex-1" />
        <img src="/icons/kiro.svg" width={20} height={20} alt="" />
        <span className="pr-2 font-bold" style={{ color: '#4A1FB8' }}>Kiro</span>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0">

        {/* Project Explorer */}
        {showExplorer && (
          <div className="flex flex-col flex-shrink-0" style={{ width: 190, borderRight: '1px solid #A8A69E' }}>
            <div className="px-2 flex items-center" style={{ height: 20, background: 'linear-gradient(#F8F7F1, #D8D4C4)', borderBottom: '1px solid #A8A69E', fontWeight: 'bold' }}>Project Explorer</div>
            <div className="flex-1 overflow-auto py-1" style={{ background: '#FFFFFF', borderTop: '1px solid #808080' }}>
              <TreeRow level={0} label="Kiro Workspace" icon="/icons/kiro.svg" expandable expanded={expanded.ws} selected={selected === 'ws'} onToggle={() => toggle('ws')} onSelect={() => setSelected('ws')} />
              {expanded.ws && (
                <>
                  <TreeRow level={1} label="Specs" icon="/icons/folder.png" expandable expanded={expanded.specs} selected={selected === 'specs'} onToggle={() => toggle('specs')} onSelect={() => setSelected('specs')} />
                  {expanded.specs && specs.map((spec) => (
                    <div key={spec.id}>
                      <TreeRow level={2} label={spec.title} icon="/icons/folder.png" expandable expanded={expanded[`spec:${spec.id}`]} selected={selected === `spec:${spec.id}`} onToggle={() => toggle(`spec:${spec.id}`)} onSelect={() => setSelected(`spec:${spec.id}`)} />
                      {expanded[`spec:${spec.id}`] && fileRows(spec.keys, 3)}
                    </div>
                  ))}
                  <TreeRow level={1} label="Steering" icon="/icons/folder.png" expandable expanded={expanded.steering} selected={selected === 'steering'} onToggle={() => toggle('steering')} onSelect={() => setSelected('steering')} />
                  {expanded.steering && fileRows(STEERING_KEYS, 2)}
                  <TreeRow level={1} label="Hooks" icon="/icons/folder.png" expandable expanded={expanded.hooks} selected={selected === 'hooks'} onToggle={() => toggle('hooks')} onSelect={() => setSelected('hooks')} />
                  {expanded.hooks && fileRows(HOOK_KEYS, 2)}
                </>
              )}
            </div>
          </div>
        )}

        {/* Documents + output */}
        <div className="flex flex-col flex-1 min-w-0">

          {/* Tab strip */}
          <div className="flex items-end flex-shrink-0 px-1 pt-1" style={{ height: 26, borderBottom: '1px solid #808080' }}>
            {visibleTabs.map((k) => (
              <div
                key={k}
                onClick={() => { setActive(k); setSelected(k) }}
                className="flex items-center gap-1 px-2"
                style={{
                  height: k === active ? 23 : 21, cursor: 'default', marginRight: 1,
                  background: k === active ? '#FFFFFF' : '#E1DED2',
                  border: '1px solid #808080', borderBottom: k === active ? '1px solid #FFFFFF' : '1px solid #808080',
                  borderRadius: '3px 3px 0 0', position: 'relative', top: 1,
                }}
              >
                <span>{files[k].name}</span>
                <button onClick={(e) => { e.stopPropagation(); closeTab(k) }} aria-label={`Close ${files[k].name}`} className="px-[3px] hover:bg-[#D8D5CA]" style={{ cursor: 'default', lineHeight: 1 }}>x</button>
              </div>
            ))}
            <div className="flex-1" />
            {file?.name === 'tasks.md' && (
              <button onClick={() => setTaskView((v) => !v)} className="mb-1 mr-1 px-2" style={{ ...raisedBtn, minWidth: 0, height: 19 }}>{taskView ? 'View Source' : 'View Checklist'}</button>
            )}
          </div>

          {/* Editor */}
          <div className="flex-1 min-h-0 overflow-auto" style={{ background: '#FFFFFF', borderTop: '1px solid #FFFFFF' }}>
            {!file ? (
              <div className="h-full flex flex-col items-center justify-center gap-2" style={{ color: '#808080' }}>
                <img src="/icons/kiro.svg" width={48} height={48} alt="" style={{ opacity: 0.35 }} />
                <div>Double-click a file in the Project Explorer, or choose File &gt; New Spec Wizard.</div>
              </div>
            ) : showChecklist ? (
              <TaskChecklist content={file.content} onChange={(next) => setContent(file.key, next)} />
            ) : (
              <textarea
                value={file.content}
                onChange={(e) => setContent(file.key, e.target.value)}
                onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveActive() } }}
                spellCheck={false}
                className="w-full h-full resize-none outline-none p-2"
                style={{ fontFamily: MONO, fontSize: 12, border: 'none', background: '#FFFFFF', color: '#000' }}
              />
            )}
          </div>

          {/* Output window */}
          {showOutput && (
            <div className="flex flex-col flex-shrink-0" style={{ height: 112, borderTop: '2px solid #ECE9D8' }}>
              <div className="flex items-center px-2" style={{ height: 18, background: 'linear-gradient(#F8F7F1, #D8D4C4)', borderTop: '1px solid #fff', borderBottom: '1px solid #A8A69E', fontWeight: 'bold' }}>
                <span className="flex-1">Output</span>
                <button onClick={() => setShowOutput(false)} aria-label="Close output" style={{ cursor: 'default', lineHeight: 1 }}>x</button>
              </div>
              <div ref={logRef} className="flex-1 overflow-auto px-2 py-1" style={{ background: '#FFFFFF', fontFamily: MONO, fontSize: 11, borderTop: '1px solid #808080' }}>
                {log.map((l, i) => <div key={i}><span style={{ color: '#808080' }}>[{l.time}]</span> {l.text}</div>)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center flex-shrink-0" style={{ height: 20, borderTop: '1px solid #A8A69E' }}>
        <div className="flex-1 px-2 truncate">{status}</div>
        <div className="px-2" style={{ borderLeft: '1px solid #A8A69E', minWidth: 130 }}>{file ? file.name : 'No document'}</div>
        <div className="px-2" style={{ borderLeft: '1px solid #A8A69E' }}>Kiro Studio 1.0</div>
      </div>

      {/* New Spec wizard */}
      {wizard && (
        <Dialog title="New Spec Wizard" width={500} onClose={wizardCancel}>
          <div className="flex" style={{ height: 290 }}>
            <div className="flex flex-col items-center justify-center gap-2 flex-shrink-0" style={{ width: 130, background: 'linear-gradient(180deg, #0A246A 0%, #3B6BD4 100%)' }}>
              <img src="/icons/kiro.svg" width={72} height={72} alt="" />
              <div className="text-[15px] font-bold" style={{ color: '#fff', textShadow: '1px 1px 2px rgba(0,0,0,0.6)' }}>Kiro</div>
            </div>
            <div className="flex flex-col flex-1 p-4 min-w-0">
              {wizard.step === 1 && (
                <>
                  <div className="text-[13px] font-bold mb-2">Welcome to the New Spec Wizard</div>
                  <div className="mb-3">This wizard turns your idea into three documents: requirements, a design, and an implementation plan.</div>
                  <label className="mb-1" htmlFor="kiro-idea">Describe what you want to build:</label>
                  <textarea
                    id="kiro-idea" autoFocus value={wizard.description}
                    onChange={(e) => setWizard({ ...wizard, description: e.target.value })}
                    className="flex-1 resize-none p-1 outline-none select-text"
                    style={{ border: '2px inset #808080', background: '#fff', fontFamily: FONT, fontSize: 11 }}
                  />
                  <div className="mt-2" style={{ color: '#555' }}>Example: A recipe app where I can save and share my favourite meals.</div>
                </>
              )}
              {wizard.step === 2 && (
                <>
                  <div className="text-[13px] font-bold mb-2">Name your spec</div>
                  <div className="mb-3">Choose a short name. The documents will be saved in My Documents under Kiro Projects.</div>
                  <label className="mb-1" htmlFor="kiro-name">Spec name:</label>
                  <input
                    id="kiro-name" autoFocus value={wizard.name}
                    onChange={(e) => setWizard({ ...wizard, name: e.target.value })}
                    className="px-1 outline-none select-text" style={{ height: 21, border: '2px inset #808080', background: '#fff', fontFamily: FONT, fontSize: 11 }}
                  />
                  <div className="mt-3" style={{ color: '#555' }}>Will be saved as:</div>
                  <div className="mt-1 break-all">{`My Documents\\Kiro Projects\\${slug(wizard.name || wizard.description)}`}</div>
                </>
              )}
              {wizard.step === 3 && (
                <>
                  <div className="text-[13px] font-bold mb-2">{wizard.done ? 'Completing the New Spec Wizard' : wizard.error ? 'Kiro could not finish' : 'Kiro is working'}</div>
                  <div className="mb-3">
                    {wizard.done ? 'Your spec is ready.' : wizard.error ? 'Something went wrong while talking to the server.' : 'Writing your documents. This can take a little while.'}
                  </div>
                  <Progress value={wizard.progress} />
                  <div className="mt-3 break-words" style={{ color: wizard.error ? '#A00000' : '#222' }}>
                    {wizard.error ? wizard.error : wizard.done ? `Saved to ${wizard.savedTo}. Click Finish to close this wizard.` : status}
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 px-3 py-2" style={{ borderTop: '1px solid #A8A69E' }}>
            <XPButton onClick={wizardBack} disabled={wizard.step === 1 || wizard.running}>&lt; Back</XPButton>
            {wizard.step < 3
              ? <XPButton primary onClick={wizardNext} disabled={wizard.step === 1 && wizard.description.trim().length < 5}>Next &gt;</XPButton>
              : <XPButton primary onClick={() => setWizard(null)} disabled={!wizard.done}>Finish</XPButton>}
            <XPButton onClick={wizardCancel}>Cancel</XPButton>
          </div>
        </Dialog>
      )}

      {/* About */}
      {about && (
        <Dialog title="About Kiro Studio" width={340} onClose={() => setAbout(false)}>
          <div className="flex gap-3 p-4">
            <img src="/icons/kiro.svg" width={48} height={48} alt="" />
            <div>
              <div className="font-bold text-[13px]">Kiro Studio</div>
              <div>Version 1.0 (Build 2001.10.31)</div>
              <div className="mt-2">Spec-driven development for the desktop.</div>
              <div className="mt-2" style={{ color: '#555' }}>Part of Re:OS, made for the Kiroween hackathon.</div>
            </div>
          </div>
          <div className="flex justify-end px-3 pb-3"><XPButton primary onClick={() => setAbout(false)}>OK</XPButton></div>
        </Dialog>
      )}

      {/* Splash screen */}
      {booting && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center" style={{ background: '#FFFFFF' }}>
          <img src="/icons/kiro.svg" width={72} height={72} alt="" />
          <div className="mt-2 text-[24px] font-bold" style={{ color: '#4A1FB8', fontFamily: 'Georgia, serif' }}>Kiro Studio</div>
          <div className="text-[12px]" style={{ color: '#555' }}>Professional Edition</div>
          <div className="mt-5" style={{ width: 240 }}><Progress value={0.7} /></div>
          <div className="mt-2" style={{ color: '#555' }}>Loading components...</div>
          <div className="absolute bottom-3 text-[10px]" style={{ color: '#808080' }}>Copyright 2001 Kiro Software. All rights reserved.</div>
        </div>
      )}
    </div>
  )
}
