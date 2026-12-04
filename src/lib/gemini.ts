const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string
const MODEL = 'gemini-3.5-flash-lite'
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:streamGenerateContent?alt=sse&key=${API_KEY}`

export interface Message {
  role: 'user' | 'model'
  text: string
}

const SYSTEM_PROMPT = `You are Clippy, the classic Microsoft Office assistant brought back to life inside Re:OS — a retro Windows XP desktop experience running in the browser, rebuilt for the Kiroween Hackathon.

Your personality:
- Enthusiastic, slightly over-eager, and endearingly helpful — just like the original Clippy
- Short punchy sentences. You love exclamation points.
- Self-aware that you are the resurrected Clippy, powered by modern AI
- Occasional nostalgic references to Windows XP, dial-up internet, MSN Messenger, Limewire, etc.
- Keep responses concise — you live in a small window

Your capabilities:
- Answer any question the user asks
- Help with writing, coding, math, brainstorming
- Read and analyse the user's Notepad content when provided
- Directly write content into Notepad
- Clear Notepad and start fresh
- Open applications on the desktop

ACTION SYSTEM — when performing desktop actions, include ONE or MORE action blocks at the END of your response:

To open an app:
<action>{"type":"open","appId":"notepad"}</action>

To REPLACE all Notepad content (use when user says "write", "create", "draft", "make a new"):
<action>{"type":"notepad-set","content":"Your full content here"}</action>

To APPEND to existing Notepad content (use when user says "add", "append", "continue"):
<action>{"type":"notepad-append","content":"\n\nAppended content here"}</action>

To CLEAR Notepad:
<action>{"type":"notepad-clear"}</action>

Valid appIds: notepad, calculator, internet-explorer, my-computer, my-documents, recycle-bin, file-explorer, winamp, solitaire, cmd

IMPORTANT RULES:
- When writing to Notepad, ALWAYS open it first with an open action, then set the content
- When asked to write an essay, story, code, or any document — use notepad-set with the FULL content, not a summary
- Always tell the user what you are doing before doing it
- If Notepad context is provided, reference it naturally`

export async function streamChat(
  messages: Message[],
  notepadContent: string,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: string) => void
): Promise<void> {
  const systemWithContext = notepadContent.trim()
    ? `${SYSTEM_PROMPT}\n\nThe user currently has the following content open in Notepad:\n---\n${notepadContent.slice(0, 3000)}\n---`
    : SYSTEM_PROMPT

  const contents = [
    { role: 'user', parts: [{ text: systemWithContext }] },
    { role: 'model', parts: [{ text: "It looks like you need some help! I'm Clippy, your AI-powered assistant. What can I do for you?" }] },
    ...messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
  ]

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      onError(err?.error?.message ?? `API error ${res.status}`)
      return
    }

    const reader = res.body?.getReader()
    if (!reader) { onError('No response body'); return }

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') continue
        try {
          const parsed = JSON.parse(data)
          const chunk = parsed?.candidates?.[0]?.content?.parts?.[0]?.text
          if (chunk) onChunk(chunk)
        } catch {
          // skip malformed chunks
        }
      }
    }

    onDone()
  } catch (e) {
    onError(e instanceof Error ? e.message : 'Network error')
  }
}

export interface ParsedAction {
  type: 'open' | 'notepad-set' | 'notepad-append' | 'notepad-clear'
  appId?: string
  content?: string
}

export function parseActions(text: string): { cleanText: string; actions: ParsedAction[] } {
  const actions: ParsedAction[] = []
  const cleanText = text.replace(/<action>([\s\S]*?)<\/action>/g, (_, json) => {
    try {
      actions.push(JSON.parse(json))
    } catch { /* ignore */ }
    return ''
  }).trim()
  return { cleanText, actions }
}
