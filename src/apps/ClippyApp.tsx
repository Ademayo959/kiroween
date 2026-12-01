import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { streamChat, parseActions, type Message } from '../lib/gemini'
import { useNotepadStore } from '../store/notepadStore'
import { useWindowStore, type AppId } from '../store/windowStore'
// ── Clippy SVG character ──────────────────────────────────────────────────────
function ClippyCharacter({ thinking, speaking }: { thinking: boolean; speaking: boolean }) {
  return (
    <svg viewBox="0 0 80 100" width="72" height="90" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="cg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F0D858" />
          <stop offset="100%" stopColor="#C8960C" />
        </linearGradient>
      </defs>
      {/* Outer loop */}
      <path d="M40 8 C22 8 16 20 16 32 C16 52 32 68 40 76 C48 68 64 52 64 32 C64 20 58 8 40 8 Z"
        fill="none" stroke="url(#cg1)" strokeWidth="6" strokeLinecap="round" />
      {/* Inner loop */}
      <path d="M40 18 C30 18 26 26 26 34 C26 48 36 60 40 66 C44 60 54 48 54 34 C54 26 50 18 40 18 Z"
        fill="none" stroke="url(#cg1)" strokeWidth="4.5" strokeLinecap="round" />
      {/* Face */}
      <ellipse cx="40" cy="38" rx="12" ry="10" fill="#FFFAE8" opacity="0.9" />
      {/* Eyes */}
      <circle cx="36" cy="36" r="2.5" fill="#2C2C2C" />
      <circle cx="44" cy="36" r="2.5" fill="#2C2C2C" />
      <circle cx="37" cy="35" r="1" fill="white" />
      <circle cx="45" cy="35" r="1" fill="white" />
      {/* Eyebrows */}
      {thinking ? (
        <>
          <path d="M33 32 Q36 29 39 32" fill="none" stroke="#2C2C2C" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M41 32 Q44 29 47 32" fill="none" stroke="#2C2C2C" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M33 32 Q36 31 39 32" fill="none" stroke="#2C2C2C" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M41 32 Q44 31 47 32" fill="none" stroke="#2C2C2C" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
      {/* Mouth — animates when speaking */}
      {speaking ? (
        <motion.path
          animate={{ d: ['M35 42 Q40 46 45 42', 'M35 42 Q40 44 45 42', 'M35 42 Q40 46 45 42'] }}
          transition={{ duration: 0.3, repeat: Infinity }}
          fill="none" stroke="#2C2C2C" strokeWidth="1.2" strokeLinecap="round"
        />
      ) : thinking ? (
        <path d="M35 42 Q40 40 45 42" fill="none" stroke="#2C2C2C" strokeWidth="1.2" strokeLinecap="round" />
      ) : (
        <path d="M35 42 Q40 46 45 42" fill="none" stroke="#2C2C2C" strokeWidth="1.2" strokeLinecap="round" />
      )}
      {/* AI badge */}
      <circle cx="62" cy="14" r="8" fill="#4080FF" />
      <text x="62" y="18" textAnchor="middle" fontSize="7" fill="white" fontWeight="bold" fontFamily="Tahoma, sans-serif">AI</text>
      {/* Thinking dots */}
      {thinking && (
        <>
          <motion.circle cx="30" cy="88" r="3" fill="#C8960C"
            animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: 0 }} />
          <motion.circle cx="40" cy="88" r="3" fill="#C8960C"
            animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: 0.3 }} />
          <motion.circle cx="50" cy="88" r="3" fill="#C8960C"
            animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: 0.6 }} />
        </>
      )}
      {/* Sound waves when speaking */}
      {speaking && (
        <>
          <motion.path d="M68 30 Q72 34 68 38" fill="none" stroke="#4080FF" strokeWidth="1.5" strokeLinecap="round"
            animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: 0 }} />
          <motion.path d="M70 27 Q76 34 70 41" fill="none" stroke="#4080FF" strokeWidth="1.5" strokeLinecap="round"
            animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: 0.2 }} />
        </>
      )}
    </svg>
  )
}

function TypingCursor() {
  return (
    <motion.span
      animate={{ opacity: [1, 0] }}
      transition={{ duration: 0.6, repeat: Infinity, repeatType: 'reverse' }}
      className="inline-block w-[2px] h-[12px] bg-black ml-[1px] align-middle"
    />
  )
}

// ── Voice hook ────────────────────────────────────────────────────────────────
function useVoice(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [supported] = useState(() => 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window)
  const recogRef = useRef<unknown>(null)

  const start = useCallback(() => {
    if (!supported) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR: any = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
    if (!SR) return
    const r = new SR()
    r.lang = 'en-US'
    r.interimResults = false
    r.maxAlternatives = 1
    r.onstart = () => setListening(true)
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript
      onResult(transcript)
    }
    recogRef.current = r
    r.start()
  }, [supported, onResult])

  const stop = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(recogRef.current as any)?.stop()
    setListening(false)
  }, [])

  return { listening, supported, start, stop }
}

// ── TTS ───────────────────────────────────────────────────────────────────────
function speak(text: string, onStart?: () => void, onEnd?: () => void) {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  // Strip markdown-ish formatting before speaking
  const clean = text.replace(/[*_`#]/g, '').replace(/<[^>]+>/g, '').slice(0, 500)
  const utt = new SpeechSynthesisUtterance(clean)
  utt.rate = 1.05
  utt.pitch = 1.1
  utt.onstart = () => onStart?.()
  utt.onend = () => onEnd?.()
  utt.onerror = () => onEnd?.()
  window.speechSynthesis.speak(utt)
}

// ── App open suggestions ──────────────────────────────────────────────────────
const APP_SUGGESTIONS: { label: string; appId: AppId; icon: string }[] = [
  { label: 'Notepad',    appId: 'notepad',            icon: '/icons/notepad.png' },
  { label: 'Calculator', appId: 'calculator',         icon: '/icons/calculator.png' },
  { label: 'Explorer',   appId: 'file-explorer',      icon: '/icons/file-explorer.png' },
  { label: 'IE',         appId: 'internet-explorer',  icon: '/icons/internet-explorer.png' },
  { label: 'Winamp',     appId: 'winamp',             icon: '/icons/winamp.svg' },
  { label: 'Solitaire',  appId: 'solitaire',          icon: '/icons/solitaire.svg' },
  { label: 'My Docs',    appId: 'my-documents',       icon: '/icons/my-documents.png' },
  { label: 'My PC',      appId: 'my-computer',        icon: '/icons/my-computer.png' },
]

// ── Main component ────────────────────────────────────────────────────────────
export default function ClippyApp() {
  // Greeting is kept separately — never sent to the API
  const GREETING = "It looks like you need some help!\n\nI'm Clippy — resurrected and powered by AI! I can answer questions, help with your Notepad content, or open any app on the desktop.\n\nWhat can I do for you today?"

  // Only real API messages (no greeting) go into this state
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showApps, setShowApps] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const notepadContent = useNotepadStore((s) => s.content)
  const setNotepadContent = useNotepadStore((s) => s.setContent)
  const appendNotepadContent = useNotepadStore((s) => s.appendContent)
  const clearNotepadContent = useNotepadStore((s) => s.clearContent)
  const openWindow = useWindowStore((s) => s.openWindow)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, streaming])

  const send = useCallback(async (overrideText?: string) => {
    const text = (overrideText ?? input).trim()
    if (!text || streaming) return

    setInput('')
    setError(null)

    const userMsg: Message = { role: 'user', text }

    // Build history: existing messages + new user message
    const history: Message[] = [...messages, userMsg]
    setMessages(history)
    setStreaming(true)

    // Add empty placeholder for the incoming model reply
    const withPlaceholder: Message[] = [...history, { role: 'model', text: '' }]
    setMessages(withPlaceholder)

    await streamChat(
      history, // only real messages — greeting excluded
      notepadContent,
      // onChunk — safely append to the last message
      (chunk) => {
        setMessages((prev) => {
          const copy = [...prev]
          const last = copy[copy.length - 1]
          if (last?.role === 'model') {
            copy[copy.length - 1] = { role: 'model', text: last.text + chunk }
          }
          return copy
        })
      },
      // onDone
      () => {
        setStreaming(false)
        setMessages((prev) => {
          const copy = [...prev]
          const last = copy[copy.length - 1]
          if (!last || last.role !== 'model') return prev
          const { cleanText, actions } = parseActions(last.text)
          copy[copy.length - 1] = { role: 'model', text: cleanText }
          actions.forEach((a) => {
            if (a.type === 'open' && a.appId) {
              setTimeout(() => openWindow(a.appId as AppId), 300)
            } else if (a.type === 'notepad-set' && a.content) {
              setTimeout(() => setNotepadContent(a.content!), 300)
            } else if (a.type === 'notepad-append' && a.content) {
              setTimeout(() => appendNotepadContent(a.content!), 300)
            } else if (a.type === 'notepad-clear') {
              setTimeout(() => clearNotepadContent(), 300)
            }
          })
          // Speak response in voice mode
          if (voiceMode && cleanText) {
            speak(cleanText, () => setSpeaking(true), () => setSpeaking(false))
          }
          return copy
        })
      },
      // onError
      (err) => {
        setStreaming(false)
        // Remove the empty placeholder on error
        setMessages((prev) => {
          const copy = [...prev]
          if (copy[copy.length - 1]?.text === '') copy.pop()
          return copy
        })
        setError(err)
      }
    )
  }, [input, streaming, messages, notepadContent, openWindow, voiceMode])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const { listening, supported: voiceSupported, start: startListening, stop: stopListening } = useVoice(
    (transcript) => {
      setInput(transcript)
      // Auto-send after voice input
      setTimeout(() => send(transcript), 100)
    }
  )

  const toggleVoice = () => {
    if (listening) { stopListening(); return }
    if (voiceMode) { startListening() } else { setVoiceMode(true); startListening() }
  }

  const hasNotepadContent = notepadContent.trim().length > 0

  // All messages to display = greeting + real messages
  const displayMessages: (Message & { isGreeting?: boolean })[] = [
    { role: 'model', text: GREETING, isGreeting: true },
    ...messages,
  ]

  return (
    <div className="flex flex-col h-full select-none" style={{ background: '#ECE9D8', fontFamily: 'Tahoma, sans-serif' }}>

      {/* ── Header ── */}
      <div
        className="flex items-center gap-2 px-3 py-2 flex-shrink-0"
        style={{ background: 'linear-gradient(180deg, #ECE9D8 0%, #D8D4C4 100%)', borderBottom: '1px solid #C0BDB4' }}
      >
        <motion.div
          animate={streaming ? { rotate: [-2, 2, -2] } : { rotate: 0 }}
          transition={{ duration: 0.4, repeat: streaming ? Infinity : 0 }}
        >
          <ClippyCharacter thinking={streaming} speaking={speaking} />
        </motion.div>

        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-bold text-[#0A246A]">Clippy</div>
          <div className="text-[10px] text-[#666]">AI Assistant · Re:OS</div>
          <div className="flex flex-wrap gap-1 mt-1">
            {hasNotepadContent && (
              <span
                className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded"
                style={{ background: '#C8DFF8', border: '1px solid #80B0E0', color: '#1A4A8A' }}
              >
                <img src="/icons/notepad.png" width={10} height={10} alt="" />
                Reading Notepad
              </span>
            )}
            {voiceMode && (
              <span
                className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded"
                style={{ background: '#D8F8D0', border: '1px solid #80C080', color: '#1A5A1A' }}
              >
                🎤 Voice on
              </span>
            )}
          </div>
        </div>

        {/* Open Apps shortcut */}
        <button
          onClick={() => setShowApps((v) => !v)}
          title="Open an app"
          className="flex-shrink-0 p-1 rounded hover:bg-[#D0CCB8] transition-colors"
          style={{ border: '1px solid #C0BDB4' }}
        >
          <img src="/icons/my-computer.png" width={18} height={18} alt="Apps" />
        </button>
      </div>

      {/* ── App launcher panel ── */}
      <AnimatePresence>
        {showApps && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden flex-shrink-0"
            style={{ borderBottom: '1px solid #C0BDB4', background: '#E8E4D8' }}
          >
            <div className="px-2 py-1.5">
              <div className="text-[10px] text-[#666] mb-1 font-bold uppercase tracking-wide">Open Application</div>
              <div className="flex flex-wrap gap-1">
                {APP_SUGGESTIONS.map((app) => (
                  <button
                    key={app.appId}
                    onClick={() => { openWindow(app.appId); setShowApps(false) }}
                    className="flex items-center gap-1 px-2 py-1 text-[11px] rounded-sm hover:bg-[#3160C8] hover:text-white transition-colors"
                    style={{ background: '#F0EEE6', border: '1px solid #C0BDB4' }}
                  >
                    <img src={app.icon} width={14} height={14} alt="" />
                    {app.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Suggested prompts (first open only) ── */}
      {messages.length === 0 && (
        <div className="px-2 pt-1 pb-0 flex flex-col gap-1 flex-shrink-0">
          {[
            'Open the calculator for me',
            hasNotepadContent ? 'Summarise my Notepad' : 'Help me write something',
            'What year is it in XP land?',
          ].map((s) => (
            <button
              key={s}
              onClick={() => { setInput(s); setTimeout(() => send(s), 50) }}
              className="text-left text-[11px] px-2 py-1 rounded-sm hover:bg-[#C8D8F0] transition-colors"
              style={{ border: '1px solid #C0BDB4', background: '#F0EEE6', color: '#0A246A' }}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* ── Message list ── */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-2 py-2 flex flex-col gap-2"
      >
        {displayMessages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.12 }}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'model' && (
              <img src="/icons/clippy.svg" width={16} height={16} alt="" className="mr-1 mt-1 flex-shrink-0" />
            )}
            <div
              className="max-w-[86%] px-2 py-1.5 text-[11px] leading-relaxed"
              style={
                msg.role === 'user'
                  ? { background: '#3160C8', color: '#fff', borderRadius: '6px 6px 2px 6px' }
                  : {
                      background: msg.isGreeting ? '#FFF8E8' : '#FFFFFF',
                      border: `1px solid ${msg.isGreeting ? '#E8D080' : '#C0BDB4'}`,
                      color: '#000',
                      borderRadius: '2px 6px 6px 6px',
                      boxShadow: '1px 1px 3px rgba(0,0,0,0.07)',
                    }
              }
            >
              {msg.text.split('\n').map((line, j, arr) => (
                <span key={j}>{line}{j < arr.length - 1 && <br />}</span>
              ))}
              {msg.role === 'model' && i === displayMessages.length - 1 && streaming && <TypingCursor />}
            </div>
          </motion.div>
        ))}

        {error && (
          <div className="text-[11px] px-2 py-1.5 rounded-sm"
            style={{ background: '#FFE8E8', border: '1px solid #E08080', color: '#800000' }}>
            ⚠️ {error}
            <button className="ml-2 underline" onClick={() => setError(null)}>dismiss</button>
          </div>
        )}
      </div>

      {/* ── Input area ── */}
      <div
        className="flex-shrink-0 px-2 pt-1 pb-1 flex gap-1 items-end"
        style={{ borderTop: '1px solid #C0BDB4', background: '#ECE9D8' }}
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={listening ? 'Listening...' : 'Ask Clippy... (Enter to send)'}
          rows={2}
          disabled={streaming || listening}
          className="flex-1 resize-none text-[11px] px-2 py-1 outline-none"
          style={{
            border: '2px inset #808080',
            background: listening ? '#F0F8F0' : streaming ? '#F4F2EC' : '#FFFFFF',
            fontFamily: 'Tahoma, sans-serif',
            lineHeight: '1.4',
          }}
        />

        <div className="flex flex-col gap-1">
          {/* Send button */}
          <button
            onClick={() => send()}
            disabled={streaming || !input.trim() || listening}
            className="px-2 text-[11px] font-bold transition-all"
            style={{
              background: streaming || !input.trim()
                ? 'linear-gradient(180deg, #D4D0C8, #C0BDB4)'
                : 'linear-gradient(180deg, #FFFFFF, #E4E2D6)',
              border: '1px solid #808080',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)',
              color: streaming || !input.trim() ? '#888' : '#000',
              cursor: streaming || !input.trim() ? 'default' : 'pointer',
              height: 28,
              minWidth: 44,
            }}
          >
            {streaming ? '...' : 'Send'}
          </button>

          {/* Voice button */}
          {voiceSupported && (
            <button
              onClick={toggleVoice}
              title={listening ? 'Stop listening' : 'Voice input'}
              className="px-2 text-[11px] transition-all"
              style={{
                background: listening
                  ? 'linear-gradient(180deg, #FF8080, #D04040)'
                  : voiceMode
                  ? 'linear-gradient(180deg, #80D080, #3A9A3A)'
                  : 'linear-gradient(180deg, #FFFFFF, #E4E2D6)',
                border: '1px solid #808080',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4)',
                color: listening || voiceMode ? '#fff' : '#000',
                height: 28,
                minWidth: 44,
                cursor: 'pointer',
              }}
            >
              {listening ? '⏹' : '🎤'}
            </button>
          )}
        </div>
      </div>

      {/* ── Footer ── */}
      <div
        className="flex-shrink-0 px-2 py-[3px] text-[10px] flex items-center justify-between"
        style={{ background: '#D8D4C4', borderTop: '1px solid #C0BDB4', color: '#666' }}
      >
        <span>Shift+Enter = new line</span>
        <button
          onClick={() => setVoiceMode((v) => !v)}
          className="hover:text-black transition-colors"
        >
          Voice mode: {voiceMode ? 'ON' : 'OFF'}
        </button>
      </div>
    </div>
  )
}
