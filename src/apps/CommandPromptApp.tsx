import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createFile, createFolder, getDisplayPath, getNode, listChildren, resolvePath, type FsNode } from '../store/fileSystem'
import { useWindowStore } from '../store/windowStore'
import { useNotepadStore } from '../store/notepadStore'

type Line = { text: string; kind?: 'command' | 'error' | 'normal' }
const quotePath = (value: string) => value.trim().replace(/^"|"$/g, '')
const GIT_DEMO_KEY = 'reos-cmd-git-showcase'
type DemoCommit = { hash: string; message: string; files: string[] }
type DemoGitState = { staged: string[]; commits: DemoCommit[]; pushedHash?: string }
const loadDemoGit = (): DemoGitState => {
  try { return JSON.parse(localStorage.getItem(GIT_DEMO_KEY) || '{"staged":[],"commits":[]}') }
  catch { return { staged: [], commits: [] } }
}
const saveDemoGit = (state: DemoGitState) => localStorage.setItem(GIT_DEMO_KEY, JSON.stringify(state))
const filesBelow = (id: string): FsNode[] => listChildren(id).flatMap((node) => node.children ? filesBelow(node.id) : node.type === 'file' ? [node] : [])

export default function CommandPromptApp() {
  const [cwd, setCwd] = useState('my-docs')
  const [lines, setLines] = useState<Line[]>([{ text: 'Microsoft Windows XP [Version 5.1.2600]', kind: 'normal' }, { text: '(C) Copyright 1985-2001 Microsoft Corp.', kind: 'normal' }, { text: '' }])
  const [value, setValue] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [revision, setRevision] = useState(0)
  const outputRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const openWindow = useWindowStore((s) => s.openWindow)
  const openNote = useNotepadStore((s) => s.openFile)
  const current = getNode(cwd)

  useEffect(() => {
    const refresh = () => setRevision((n) => n + 1)
    window.addEventListener('filesystemchange', refresh)
    return () => window.removeEventListener('filesystemchange', refresh)
  }, [])
  useEffect(() => { if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight }, [lines])

  const execute = (raw: string) => {
    const input = raw.trim()
    if (!input) { setLines((old) => [...old, { text: `${getDisplayPath(cwd)}> ` }]); return }
    setHistory((old) => [...old, input]); setHistoryIndex(-1)
    const parts = input.match(/"[^"]*"|\S+/g) ?? []
    const command = (parts.shift() ?? '').toLowerCase()
    const arg = quotePath(parts.join(' '))
    const output: Line[] = []
    const fail = (message: string) => output.push({ text: message, kind: 'error' })

    if (command === 'help' || command === '?') {
      output.push({ text: 'Supported commands:' }, { text: '  cd [path]       Change the current directory' }, { text: '  dir [path]      List files and folders' }, { text: '  mkdir|md <name> Create a directory' }, { text: '  rmdir|rd <name> Remove an empty directory' }, { text: '  type <file>     Print a text file' }, { text: '  echo text > file  Create or replace a text file' }, { text: '  notepad [file]  Open a text file in Notepad' }, { text: '  git status      Check the working tree' }, { text: '  git add .       Stage files' }, { text: '  git commit -m "message"  Record staged changes' }, { text: '  git push        Push to origin/main' }, { text: '  tree            Show folders below the current directory' }, { text: '  cls             Clear the screen' }, { text: '  pwd             Show the current path' }, { text: '  exit            Close this window' })
    } else if (command === 'cls' || command === 'clear') {
      setLines([]); setValue(''); return
    } else if (command === 'exit') {
      const win = useWindowStore.getState().windows.find((w) => w.appId === 'cmd')
      if (win) useWindowStore.getState().closeWindow(win.id)
      return
    } else if (command === 'pwd') output.push({ text: getDisplayPath(cwd) })
    else if (command === 'cd' || command === 'chdir') {
      if (!arg) output.push({ text: getDisplayPath(cwd) })
      else {
        const target = resolvePath(arg, cwd)
        if (!target) fail(`The system cannot find the path specified: ${arg}`)
        else if (target.type !== 'folder' && target.type !== 'drive') fail('The directory name is invalid.')
        else setCwd(target.id)
      }
    } else if (command === 'dir') {
      const target = arg ? resolvePath(arg, cwd) : current
      if (!target) fail('The system cannot find the path specified.')
      else if (!target.children) fail('The path is not a directory.')
      else {
        const items = listChildren(target.id)
        output.push({ text: ` Directory of ${getDisplayPath(target.id)}` }, { text: '' })
        if (!items.length) output.push({ text: 'File Not Found' })
        for (const item of items) output.push({ text: `${item.modified.padEnd(12)}    ${item.type === 'folder' || item.type === 'drive' ? '<DIR>'.padStart(10) : (item.size ?? '1 KB').padStart(10)}  ${item.name}` })
        output.push({ text: `${items.filter((n) => n.type === 'file').length} File(s)    ${items.filter((n) => n.type !== 'file').length} Dir(s)` })
      }
    } else if (command === 'mkdir' || command === 'md') {
      if (!arg) fail('The syntax of the command is incorrect. Usage: mkdir <directory>')
      else {
        const parentPath = arg.includes('\\') ? arg.slice(0, arg.lastIndexOf('\\')) : ''
        const name = arg.slice(arg.lastIndexOf('\\') + 1)
        const parent = parentPath ? resolvePath(parentPath, cwd) : current
        if (!parent?.children) fail('The system cannot find the path specified.')
        else if (!name || !createFolder(parent.id, name)) fail('A file or directory with that name already exists, or the name is invalid.')
      }
    } else if (command === 'rmdir' || command === 'rd') {
      const target = resolvePath(arg, cwd)
      if (!target || target.type !== 'folder') fail('The system cannot find the directory specified.')
      else if (target.children?.length) fail('The directory is not empty.')
      else if (!target.parentId) fail('Cannot remove a filesystem root.')
      else {
        const parent = getNode(target.parentId)!
        parent.children = parent.children?.filter((id) => id !== target.id)
        window.dispatchEvent(new Event('filesystemchange'))
      }
    } else if (command === 'type') {
      const file = resolvePath(arg, cwd)
      if (!file || file.type !== 'file') fail('The system cannot find the file specified.')
      else output.push({ text: file.content || '' })
    } else if (command === 'notepad') {
      if (!arg) openWindow('notepad')
      else {
        let file = resolvePath(arg, cwd)
        if (!file) {
          const slash = arg.lastIndexOf('\\')
          const parent = slash >= 0 ? resolvePath(arg.slice(0, slash), cwd) : current
          const filename = arg.slice(slash + 1)
          if (!parent?.children || !filename) fail('The system cannot find the path specified.')
          else file = createFile(parent.id, filename, '')
        }
        if (file?.type === 'file') { openNote(file.id); openWindow('notepad') }
        else if (file) fail('The specified path is a directory.')
      }
    } else if (command === 'tree') {
      const walk = (id: string, prefix = '') => { for (const node of listChildren(id)) { output.push({ text: `${prefix}+-- ${node.name}` }); if (node.children) walk(node.id, `${prefix}    `) } }
      output.push({ text: getDisplayPath(cwd) }); walk(cwd)
    } else if (command === 'git') {
      const git = input.match(/^git\s+(\w+)(?:\s+(.*))?$/i)
      const action = (git?.[1] ?? '').toLowerCase()
      const root = getNode('showcase-kiroween')
      let insideRepo: FsNode | undefined = current
      while (insideRepo && insideRepo.id !== root?.id) insideRepo = insideRepo.parentId ? getNode(insideRepo.parentId) : undefined
      if (!root || !insideRepo) fail('fatal: not a git repository (or any of the parent directories): .git')
      else {
        const state = loadDemoGit()
        const files = filesBelow(root.id)
        const relative = (id: string) => (getDisplayPath(id).replace(/^C:\\kiroween\\?/i, '') || '.')
        if (action === 'status') {
          const untracked = files.filter((file) => !state.staged.includes(file.id) && !state.commits.some((commit) => commit.files.includes(file.id)))
          const latest = state.commits.at(-1)
          const pushedIndex = state.commits.findIndex((commit) => commit.hash === state.pushedHash)
          const ahead = state.commits.length - pushedIndex - 1
          output.push({ text: 'On branch main' }, { text: latest ? ahead === 0 ? "Your branch is up to date with 'origin/main'." : `Your branch is ahead of 'origin/main' by ${ahead} commit${ahead === 1 ? '' : 's'}.` : 'No commits yet' })
          if (state.staged.length) output.push({ text: '\nChanges to be committed:' }, { text: '  (use "git restore --staged <file>..." to unstage)' }, ...state.staged.map((id) => ({ text: `\tnew file:   ${relative(id)}` })))
          if (untracked.length) output.push({ text: '\nUntracked files:' }, { text: '  (use "git add <file>..." to include in what will be committed)' }, ...untracked.map((file) => ({ text: `\t${relative(file.id)}` })))
          if (!state.staged.length && !untracked.length) output.push({ text: '\nnothing to commit, working tree clean' })
          else if (!state.staged.length) output.push({ text: '\nnothing added to commit but untracked files present (use "git add" to track)' })
        } else if (action === 'add' && (git?.[2]?.trim() === '.' || git?.[2]?.trim() === '-A')) {
          const stagedNow = filesBelow(cwd).map((file) => file.id)
          state.staged = [...new Set([...state.staged, ...stagedNow])]
          saveDemoGit(state)
        } else if (action === 'commit') {
          const message = git?.[2]?.match(/^-m\s+(?:"([^"]*)"|'([^']*)'|(.+))$/i)
          if (!message) fail('usage: git commit -m "commit message"')
          else if (!state.staged.length) fail('nothing to commit (use "git add ." to stage files)')
          else {
            const hash = Math.random().toString(16).slice(2, 9).padEnd(7, '0')
            const commit: DemoCommit = { hash, message: message[1] ?? message[2] ?? message[3], files: [...state.staged] }
            state.commits.push(commit); state.staged = []; saveDemoGit(state)
            const insertions = commit.files.reduce((count, id) => count + (files.find((file) => file.id === id)?.content?.split('\n').length ?? 0), 0)
            output.push({ text: `[main ${hash}] ${commit.message}` }, { text: ` ${commit.files.length} file${commit.files.length === 1 ? '' : 's'} changed, ${insertions} insertions(+)` }, ...commit.files.map((id) => ({ text: ` create mode 100644 ${relative(id)}` })))
          }
        } else if (action === 'push') {
          const latest = state.commits.at(-1)
          if (!latest) fail('error: src refspec main does not match any (make a commit first)')
          else if (state.pushedHash === latest.hash) output.push({ text: 'Everything up-to-date.' })
          else {
            const previousHash = state.pushedHash
            state.pushedHash = latest.hash; saveDemoGit(state)
            output.push({ text: `Enumerating objects: ${latest.files.length + 2}, done.` }, { text: `Counting objects: 100% (${latest.files.length + 2}/${latest.files.length + 2}), done.` }, { text: 'Delta compression using up to 8 threads' }, { text: `Writing objects: 100% (${latest.files.length + 2}/${latest.files.length + 2}), done.` }, { text: `Total ${latest.files.length + 2} (delta 0), reused 0 (delta 0), pack-reused 0` }, { text: 'To origin' }, { text: previousHash ? `   ${previousHash}..${latest.hash}  main -> main` : ` * [new branch]      ${latest.hash} -> main` })
          }
        } else if (action === 'init') output.push({ text: 'Reinitialized existing Git repository in C:\\kiroween\\.git\\' })
        else fail('Supported commands: git status, git add ., git commit -m "message", git push')
      }
    } else if (command === 'ver') output.push({ text: 'Microsoft Windows XP [Version 5.1.2600]' })
    else {
      const echoMatch = input.match(/^echo\s+(.*?)\s*(>>|>)\s*(.+)$/i)
      if (echoMatch) {
        const text = echoMatch[1], append = echoMatch[2] === '>>', path = quotePath(echoMatch[3])
        let file = resolvePath(path, cwd)
        if (file?.type === 'file') {
          file.content = append && file.content ? `${file.content}\n${text}` : text
          file.size = `${Math.max(1, Math.ceil(file.content.length / 1024))} KB`
          file.modified = new Date().toLocaleDateString()
          window.dispatchEvent(new Event('filesystemchange'))
        } else if (!file) {
          const slash = path.lastIndexOf('\\')
          const parent = slash >= 0 ? resolvePath(path.slice(0, slash), cwd) : current
          const name = path.slice(slash + 1)
          if (!parent?.children || !name || !createFile(parent.id, name, text)) fail('The system cannot write to the specified path.')
        } else fail('The specified path is a directory.')
      } else fail(`'${command}' is not recognized as an internal or external command.`)
    }
    setLines((old) => [...old, { text: `${getDisplayPath(cwd)}> ${input}`, kind: 'command' }, ...output])
  }

  const submit = (event: FormEvent) => { event.preventDefault(); const command = value; setValue(''); execute(command) }
  return <div className="h-full bg-[#0c0c0c] text-[#e5e5e5] font-mono text-[12px]" onClick={() => inputRef.current?.focus()}>
    <div ref={outputRef} className="h-full overflow-auto p-2 whitespace-pre-wrap break-words" aria-label="Command Prompt output">
      {lines.map((line, index) => <div key={`${index}-${revision}`} className={line.kind === 'error' ? 'text-[#ff7070]' : line.kind === 'command' ? 'text-[#fff]' : 'text-[#d4d4d4]'}>{line.text || '\u00a0'}</div>)}
      <form onSubmit={submit} className="flex items-baseline gap-1">
        <span className="shrink-0 text-[#e5e5e5]">{getDisplayPath(cwd)}&gt;</span>
        <input ref={inputRef} autoFocus value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => {
          if (e.key === 'ArrowUp') { e.preventDefault(); const i = historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1); setHistoryIndex(i); setValue(history[i] ?? '') }
          if (e.key === 'ArrowDown') { e.preventDefault(); const i = Math.min(history.length, historyIndex + 1); setHistoryIndex(i === history.length ? -1 : i); setValue(history[i] ?? '') }
          if (e.key === 'Tab') { e.preventDefault(); const prefix = value.trim().toLowerCase(); const match = listChildren(cwd).find((n) => n.name.toLowerCase().startsWith(prefix)); if (match) setValue(match.name + (match.children ? '\\' : '')) }
        }} className="min-w-0 flex-1 outline-none bg-transparent text-[#e5e5e5] caret-white" aria-label="Command input" spellCheck={false} />
      </form>
    </div>
  </div>
}
