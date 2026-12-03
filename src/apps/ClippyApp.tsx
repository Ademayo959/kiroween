import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { streamChat, parseActions, type Message } from '../lib/gemini'
import { useNotepadStore } from '../store/notepadStore'
import { useWindowStore, type AppId } from '../store/windowStore'
// Classic Office Assistant artwork, with only a restrained idle/thinking motion.
function ClippyCharacter({ thinking, speaking }: { thinking: boolean; speaking: boolean }) {
  return <motion.img src="/icons/clippy.png" alt="Clippy" width={68} height={68} draggable={false}
    animate={thinking ? { y: [0, -2, 0] } : speaking ? { rotate: [-2, 2, -2] } : { y: 0, rotate: 0 }}
    transition={{ duration: thinking ? 0.8 : 0.35, repeat: thinking || speaking ? Infinity : 0 }}
    style={{ objectFit: 'contain' }} />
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
  { label: 'Winamp',     appId: 'winamp',             icon: '/icons/winamp.png' },
  { label: 'Solitaire',  appId: 'solitaire',          icon: '/icons/solitaire.png' },
  { label: 'My Docs',    appId: 'my-documents',       icon: '/icons/my-documents.png' },
  { label: 'My PC',      appId: 'my-computer',        icon: '/icons/my-computer.png' },
]

// ── Main component ────────────────────────────────────────────────────────────
export default function ClippyApp() {
  // Greeting is kept separately — never sent to the API
  const GREETING = "It looks like you need some help!\n\nI'm Clippy, your Office Assistant. I can help with your notes, answer questions, or open a program for you.\n\nWhat would you like to do?"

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
        className="flex items-center gap-2 px-2 py-1 flex-shrink-0"
        style={{ background: 'linear-gradient(180deg, #F8F7F1 0%, #D8D4C4 100%)', borderTop: '1px solid #fff', borderBottom: '1px solid #9B9A92' }}
      >
        <ClippyCharacter thinking={streaming} speaking={speaking} />

        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-bold text-[#0A246A]">Office Assistant</div>
          <div className="text-[10px] text-[#555]">Clippy is ready to help</div>
          <div className="flex flex-wrap gap-1 mt-1">
            {hasNotepadContent && (
              <span
                className="flex items-center gap-1 text-[10px] px-1.5 py-0.5"
                style={{ background: '#E5EAF1', border: '1px solid #9EADBF', color: '#29466A' }}
              >
                <img src="/icons/notepad.png" width={10} height={10} alt="" />
                Reading Notepad
              </span>
            )}
            {voiceMode && (
              <span
                className="flex items-center gap-1 text-[10px] px-1.5 py-0.5"
                style={{ background: '#E7EBDD', border: '1px solid #A2AA94', color: '#3D4B2E' }}
              >
                Voice on
              </span>
            )}
          </div>
        </div>

        {/* Open Apps shortcut */}
        <button
          onClick={() => setShowApps((v) => !v)}
          title="Open an app"
          className="flex-shrink-0 p-1 hover:bg-[#D0CCB8]"
          style={{ border: '1px solid #85847D', background: 'linear-gradient(#fff,#dddacf)', boxShadow: 'inset 1px 1px #fff' }}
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
            style={{ borderBottom: '1px solid #9B9A92', background: '#E7E4D9' }}
          >
            <div className="px-2 py-1.5">
              <div className="text-[10px] text-[#555] mb-1 font-bold">Open an application</div>
              <div className="flex flex-wrap gap-1">
                {APP_SUGGESTIONS.map((app) => (
                  <button
                    key={app.appId}
                    onClick={() => { openWindow(app.appId); setShowApps(false) }}
                    className="flex items-center gap-1 px-2 py-1 text-[11px] hover:bg-[#316AC5] hover:text-white"
                    style={{ background: 'linear-gradient(#fff,#e5e2d7)', border: '1px solid #85847D', boxShadow: 'inset 1px 1px #fff' }}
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
              className="text-left text-[11px] px-2 py-1 hover:bg-[#DCE8F7]"
              style={{ border: '1px solid #A6A49C', background: 'linear-gradient(#fff,#efede5)', color: '#0A246A' }}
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
        style={{ background: 'linear-gradient(90deg,#E5E8EC 0,#F7F6F1 14px,#F7F6F1 100%)', borderTop: '1px solid #fff', borderBottom: '1px solid #9B9A92' }}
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
              <img src="/icons/clippy.png" width={16} height={16} alt="" className="mr-1 mt-1 flex-shrink-0" />
            )}
            <div
              className="max-w-[86%] px-2 py-1.5 text-[11px] leading-relaxed"
              style={
                msg.role === 'user'
                  ? { background: '#E2EAF5', color: '#111', border: '1px solid #9AAFC9', borderRadius: 0 }
                  : {
                      background: msg.isGreeting ? '#FFFBEA' : '#FFFFFF',
                      border: `1px solid ${msg.isGreeting ? '#D4C184' : '#A9A79F'}`,
                      color: '#000',
                      borderRadius: 0,
                      boxShadow: 'inset 1px 1px #fff',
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
          <div className="text-[11px] px-2 py-1.5"
            style={{ background: '#FFF1E8', border: '1px solid #C89070', color: '#800000' }}>
            ! {error}
            <button className="ml-2 underline" onClick={() => setError(null)}>dismiss</button>
          </div>
        )}
      </div>

      {/* ── Input area ── */}
      <div
        className="flex-shrink-0 px-2 pt-1 pb-1 flex gap-1 items-end"
        style={{ borderTop: '1px solid #fff', background: 'linear-gradient(#E5E2D8,#D3D0C5)' }}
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
            border: '2px inset #A6A49C',
              background: listening ? '#F3F6E9' : streaming ? '#F4F2EC' : '#FFFFFF',
            fontFamily: 'Tahoma, sans-serif',
            lineHeight: '1.4',
          }}
        />

        <div className="flex flex-col gap-1">
          {/* Send button */}
          <button
            onClick={() => send()}
            disabled={streaming || !input.trim() || listening}
              className="px-2 text-[11px] font-bold"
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
              className="px-2 text-[11px]"
              style={{
                background: listening
                  ? 'linear-gradient(180deg, #E6A080, #B65C45)'
                  : voiceMode
                  ? 'linear-gradient(180deg, #C8D8B4, #91A77A)'
                  : 'linear-gradient(180deg, #FFFFFF, #E4E2D6)',
                border: '1px solid #808080',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4)',
                color: '#111',
                height: 28,
                minWidth: 44,
                cursor: 'pointer',
              }}
            >
              {listening ? 'Stop' : 'Mic'}
            </button>
          )}
        </div>
      </div>

      {/* ── Footer ── */}
      <div
        className="flex-shrink-0 px-2 py-[3px] text-[10px] flex items-center justify-between"
        style={{ background: '#D8D4C4', borderTop: '1px solid #A6A49C', color: '#555' }}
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
