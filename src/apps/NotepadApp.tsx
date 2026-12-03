import { useState, useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNotepadStore } from '../store/notepadStore'
import { createFile, listChildren } from '../store/fileSystem'

interface NotepadMenu {
  [key: string]: string[]
}

const MENU_ITEMS: NotepadMenu = {
  File: ['New', 'Open...', 'Save', 'Save As...', 'Page Setup...', 'Print...'],
  Edit: ['Undo', 'Cut', 'Copy', 'Paste', 'Delete', 'Select All', 'Time/Date', 'Dictate'],
  Format: ['Word Wrap', 'Font...'],
  View: ['Status Bar'],
  Help: ['Help Topics', 'About Notepad'],
}

// ── Voice dictation hook ──────────────────────────────────────────────────────
function useDictation(onChunk: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [supported] = useState(
    () => 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
  )
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recogRef = useRef<any>(null)

  const start = useCallback(() => {
    if (!supported) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR: any = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
    if (!SR) return

    const r = new SR()
    r.lang = 'en-US'
    r.continuous = true        // keep listening until stopped
    r.interimResults = true    // show partial results as they come in

    r.onstart = () => setListening(true)
    r.onend = () => {
      setListening(false)
      recogRef.current = null
    }
    r.onerror = () => {
      setListening(false)
      recogRef.current = null
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onresult = (e: any) => {
      // Only commit final results to the document
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          onChunk(e.results[i][0].transcript)
        }
      }
    }

    recogRef.current = r
    r.start()
  }, [supported, onChunk])

  const stop = useCallback(() => {
    recogRef.current?.stop()
    recogRef.current = null
    setListening(false)
  }, [])

  const toggle = useCallback(() => {
    if (listening) stop()
    else start()
  }, [listening, start, stop])

  // Clean up on unmount
  useEffect(() => () => recogRef.current?.stop(), [])

  return { listening, supported, toggle }
}

// ── Notepad ───────────────────────────────────────────────────────────────────
export default function NotepadApp() {
  const sharedText = useNotepadStore((s) => s.content)
  const activeFileId = useNotepadStore((s) => s.fileId)
  const saveFile = useNotepadStore((s) => s.save)
  const openFile = useNotepadStore((s) => s.openFile)
  const newFile = useNotepadStore((s) => s.newFile)
  const [text, setText] = useState(sharedText)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [wordWrap, setWordWrap] = useState(true)
  const [showAbout, setShowAbout] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const setNotepadContent = useNotepadStore((s) => s.setContent)

  useEffect(() => { setText(sharedText) }, [sharedText, activeFileId])

  const handleChange = (val: string) => {
    setText(val)
    setNotepadContent(val)
  }

  const saveAs = () => {
    const name = window.prompt('Save this note as:', 'New Text Document.txt')
    if (!name?.trim()) return
    const filename = name.trim().toLowerCase().endsWith('.txt') ? name.trim() : `${name.trim()}.txt`
    const file = createFile('my-docs', filename, text)
    if (file) openFile(file.id)
    else window.alert('A file with that name already exists in My Documents.')
  }

  const textRef = useRef(text)
  useEffect(() => { textRef.current = text }, [text])

  // Dictation: append each final speech chunk at the cursor position
  const handleDictationChunk = useCallback((chunk: string) => {
    const ta = textareaRef.current
    if (!ta) return

    const current = textRef.current
    const start = ta.selectionStart
    const end = ta.selectionEnd
    // Insert with a space prefix if there's already text and no trailing space
    const prefix = start > 0 && current[start - 1] !== ' ' && current[start - 1] !== '\n' ? ' ' : ''
    const newText = current.slice(0, start) + prefix + chunk + current.slice(end)
    handleChange(newText)

    // Restore cursor after the inserted text
    requestAnimationFrame(() => {
      const pos = start + prefix.length + chunk.length
      ta.setSelectionRange(pos, pos)
      ta.focus()
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const { listening, supported: voiceSupported, toggle: toggleDictation } = useDictation(handleDictationChunk)

  return (
    <div className="flex flex-col h-full bg-white relative" onClick={() => setOpenMenu(null)}>

      {/* ── Menu bar ── */}
      <div
        className="flex items-center gap-[2px] h-[22px] border-b border-[#D4D0C8] relative flex-shrink-0"
        style={{ background: '#ECE9D8' }}
        onClick={(e) => e.stopPropagation()}
      >
        {Object.keys(MENU_ITEMS).map((menu) => (
          <div key={menu} className="relative flex-shrink-0">
            <button
              type="button"
              className={`h-[21px] text-[11px] whitespace-nowrap ${
                openMenu === menu ? 'bg-[#3160C8] text-white' : 'text-black hover:bg-[#D4D0C8]'
              }`}
              style={{ padding: '0 7px', flexShrink: 0 }}
              onClick={() => setOpenMenu(openMenu === menu ? null : menu)}
              onMouseEnter={() => openMenu && setOpenMenu(menu)}
            >
              <span className="underline">{menu[0]}</span>
              <span>{menu.slice(1)}</span>
            </button>

            {openMenu === menu && (
              <motion.div
                initial={{ opacity: 0, y: -2 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute top-[21px] left-0 min-w-[160px] z-50"
                style={{
                  background: '#F5F4EA',
                  border: '1px solid #808080',
                  boxShadow: '2px 2px 4px rgba(0,0,0,0.3)',
                }}
              >
                {MENU_ITEMS[menu]
                  .filter((item) => item !== 'Dictate' || voiceSupported)
                  .map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="block w-full text-left px-6 py-[3px] text-[11px] hover:bg-[#3160C8] hover:text-white whitespace-nowrap"
                    onClick={() => {
                      if (item === 'New') { newFile(); handleChange('') }
                      if (item === 'Save') { if (activeFileId) saveFile(); else saveAs() }
                      if (item === 'Save As...') saveAs()
                      if (item === 'Open...') {
                        const name = window.prompt('Enter a note name from My Documents:', 'notes.txt')
                        if (name) {
                          const file = listChildren('my-docs').find((node) => node.name.toLowerCase() === name.trim().toLowerCase() && node.type === 'file')
                          if (file) openFile(file.id)
                          else window.alert('That file was not found in My Documents.')
                        }
                      }
                      if (item === 'About Notepad') setShowAbout(true)
                      if (item === 'Word Wrap') setWordWrap((w) => !w)
                      if (item === 'Dictate') toggleDictation()
                      if (item === 'Time/Date') {
                        const now = new Date()
                        handleDictationChunk(now.toLocaleTimeString() + ' ' + now.toLocaleDateString())
                      }
                      setOpenMenu(null)
                    }}
                  >
                    {item === 'Dictate' && listening ? 'Stop Dictation' : item}
                    {item === 'Word Wrap' && wordWrap ? ' ✓' : ''}
                    {item === 'Dictate' && listening ? ' ✓' : ''}
                  </button>
                  ))}
              </motion.div>
            )}
          </div>
        ))}
      </div>

      {/* ── Dictation status bar ── */}
      <AnimatePresence>
        {listening && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 20, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex items-center gap-2 px-2 overflow-hidden flex-shrink-0"
            style={{
              background: 'linear-gradient(90deg, #FFF0F0, #FFE0E0)',
              borderBottom: '1px solid #E0A0A0',
            }}
          >
            {/* Pulsing red dot */}
            <motion.div
              className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0"
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
            <span className="text-[10px] text-red-800">
              Dictation active — speak clearly. Click <strong>Stop</strong> or press <strong>Esc</strong> to finish.
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Text area ── */}
      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && listening) toggleDictation()
        }}
        spellCheck={false}
        wrap={wordWrap ? 'soft' : 'off'}
        className="flex-1 w-full p-1 text-[12px] resize-none outline-none"
        style={{
          fontFamily: "'Lucida Console', 'Courier New', monospace",
          whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
          overflowX: wordWrap ? 'hidden' : 'auto',
          border: '1px solid #808080',
          margin: 2,
          background: listening ? '#FFFAFA' : '#FFFFFF',
          transition: 'background 0.3s',
        }}
      />

      {/* ── Status bar ── */}
      <div
        className="flex items-center justify-between px-2 h-[18px] flex-shrink-0"
        style={{ background: '#ECE9D8', borderTop: '1px solid #C0BDB4' }}
      >
        <span className="text-[10px] text-[#555]">
          {text.length} chars · {text.split(/\s+/).filter(Boolean).length} words
        </span>
        {listening && (
          <span className="text-[10px] text-[#555] flex items-center gap-1">
            <img
              src="/icons/microphone-active.svg"
              width={10} height={10} alt=""
            />
            Recording
          </span>
        )}
      </div>

      {/* ── About dialog ── */}
      <AnimatePresence>
        {showAbout && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/20 flex items-center justify-center z-50"
            onClick={() => setShowAbout(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="p-4 rounded-sm"
              style={{
                background: '#ECE9D8',
                border: '2px solid #0A246A',
                boxShadow: '4px 4px 10px rgba(0,0,0,0.4)',
                minWidth: 280,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="px-3 py-2 mb-3 text-white font-bold text-[12px] rounded-sm"
                style={{ background: 'linear-gradient(180deg, #0A246A, #3B6BD4)' }}
              >
                About Re:OS Notepad
              </div>
              <p className="text-[11px] mb-1">Re:OS Notepad — a resurrection of the classic text editor.</p>
              <p className="text-[11px] mb-4 text-[#555]">Now with AI dictation support via Web Speech API.</p>
              <button
                className="px-4 py-1 text-[11px] rounded-sm border border-[#808080]"
                style={{ background: 'linear-gradient(180deg, #FFFFFF, #E4E2D6)' }}
                onClick={() => setShowAbout(false)}
              >
                OK
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
