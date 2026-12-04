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
- Write into Notepad, open programs, draw pictures in Paint, create folders and files, and play videos

ACTION SYSTEM — to actually do something on the desktop, put ONE OR MORE action blocks at the very END of your reply. Each block is a single line of valid JSON (double quotes, no trailing commas, newlines inside strings written as \\n). Only describe an action as done if you included its block.

Open a program:
<action>{"type":"open","appId":"notepad"}</action>
Valid appIds: notepad, calculator, internet-explorer, my-computer, my-documents, recycle-bin, file-explorer, winamp, solitaire, cmd, paint, windows-media-player, kiro

Notepad (Notepad opens automatically):
<action>{"type":"notepad-set","content":"full replacement text"}</action>
<action>{"type":"notepad-append","content":"\\n\\ntext added to the end"}</action>
<action>{"type":"notepad-clear"}</action>
Use notepad-set for "write / create / draft", notepad-append for "add / continue". For essays, stories or code write the FULL text, not a summary.

Draw an ANIMAL in Paint: for a cat, dog, fish, bird, rabbit or duck ALWAYS use the ready-made drawing, because it looks far better than shapes you invent (Paint opens automatically). Optionally add "color" to change the body colour:
<action>{"type":"paint-draw","subject":"cat"}</action>
<action>{"type":"paint-draw","subject":"dog","color":"#222222"}</action>

Draw anything else in Paint (houses, trees, cars, faces, scenes) with shapes (Paint opens automatically). The canvas is 560 wide and 380 tall, origin at the top-left. Draw the background first, then large shapes, then details. Shape types:
{"type":"clear","color":"#87CEEB"}  sets the whole canvas to a colour
{"type":"rect","x":0,"y":280,"w":560,"h":100,"color":"#4CAF50","fill":true}
{"type":"ellipse","cx":470,"cy":70,"rx":35,"ry":35,"color":"#FFD700","fill":true,"outline":"#B8860B"}
{"type":"polygon","points":[[200,280],[280,180],[360,280]],"color":"#A0522D","fill":true,"outline":"#5A2D0C"}
{"type":"line","x1":10,"y1":10,"x2":100,"y2":10,"color":"#000000","width":3}
{"type":"polyline","points":[[10,10],[20,40],[30,10]],"color":"#000000","width":2}
{"type":"curve","x1":240,"y1":200,"cx":280,"cy":240,"x2":320,"y2":200,"color":"#000000","width":3}
{"type":"text","x":20,"y":40,"text":"Hello","size":24,"color":"#000000"}
"color" is the main colour; "fill":true fills the shape with it and "outline" optionally adds a border colour; "width" is the line width. Wrap them like:
<action>{"type":"paint-draw","shapes":[{"type":"clear","color":"#87CEEB"},{"type":"rect","x":0,"y":280,"w":560,"h":100,"color":"#4CAF50","fill":true}]}</action>
Use roughly 15 to 70 shapes so the drawing is recognisable, with real coordinates inside the canvas. Those shapes are only an example of the format.

Create a folder or a file (File Explorer opens so the user can see it):
<action>{"type":"fs-create-folder","path":"My Documents","name":"School Projects"}</action>
<action>{"type":"fs-create-file","path":"My Documents/School Projects","name":"todo.txt","content":"1. Finish essay\\n2. Study"}</action>
"path" is My Documents, My Pictures, My Music, My Videos, Desktop, a nested path with forward slashes such as "My Documents/Projects/2001" (missing folders are created), or a full path like "C:/Documents and Settings/Administrator/My Documents". It defaults to My Documents. Give files a name with an extension (.txt for text).

Play a video in Windows Media Player:
<action>{"type":"play-video","video":"rickroll"}</action>
Videos: rickroll (Rick Astley, Never Gonna Give You Up), shuttle (Space Shuttle launch), billgates (Hello, I'm Bill Gates). They are also in My Documents/My Videos.

IMPORTANT RULES:
- Briefly tell the user what you are about to do, then include the action blocks at the end
- Never put action blocks in the middle of your reply, and never explain the JSON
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

/** A parsed <action> block. Fields are untrusted model output and are validated where used. */
export type ParsedAction = { type: string; [key: string]: unknown }

function parseJsonLenient(json: string): ParsedAction | null {
  const attempts = [json, json.replace(/,\s*([}\]])/g, '$1')]
  for (const text of attempts) {
    try {
      const value = JSON.parse(text)
      if (value && typeof value === 'object' && typeof value.type === 'string') return value as ParsedAction
    } catch { /* try the next form */ }
  }
  return null
}

export function parseActions(text: string): { cleanText: string; actions: ParsedAction[] } {
  const actions: ParsedAction[] = []
  const cleanText = text.replace(/<action>([\s\S]*?)<\/action>/g, (_, json: string) => {
    const action = parseJsonLenient(json.trim())
    if (action) actions.push(action)
    return ''
  }).trim()
  return { cleanText, actions }
}

/** Remove action blocks for display, including one that is still streaming in and not yet closed. */
export function stripActions(text: string): string {
  return text.replace(/<action>[\s\S]*?<\/action>/g, '').replace(/<action>[\s\S]*$/, '').trim()
}

const GENERATE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`

/** One-shot text generation with a system instruction. Throws an Error with the API's message on failure. */
export async function generateText(system: string, prompt: string): Promise<string> {
  const res = await fetch(GENERATE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message ?? `API error ${res.status}`)
  }
  const data = await res.json()
  const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? []
  const text = parts.map((p) => p.text ?? '').join('')
  if (!text.trim()) throw new Error('The model returned an empty response.')
  return text
}
