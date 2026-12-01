import { useState, useRef } from 'react'

const BOOKMARKS = [
  { label: 'Wikipedia', url: 'https://en.m.wikipedia.org/wiki/Windows_XP' },
  { label: 'Archive.org', url: 'https://archive.org' },
  { label: 'Example', url: 'https://example.com' },
  { label: 'Hacker News', url: 'https://news.ycombinator.com' },
]

const BLOCKED_HINT = [
  'google.com', 'youtube.com', 'twitter.com', 'facebook.com',
  'instagram.com', 'reddit.com', 'github.com',
]

export default function InternetExplorerApp() {
  const [url, setUrl] = useState('https://en.m.wikipedia.org/wiki/Windows_XP')
  const [inputUrl, setInputUrl] = useState(url)
  const [loading, setLoading] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [history, setHistory] = useState<string[]>([url])
  const [historyIndex, setHistoryIndex] = useState(0)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const navigate = (target: string) => {
    let nav = target.trim()
    if (!nav.startsWith('http')) nav = 'https://' + nav

    const isBlocked = BLOCKED_HINT.some((b) => nav.includes(b))
    setBlocked(isBlocked)
    setUrl(nav)
    setInputUrl(nav)
    setLoading(true)

    const newHistory = [...history.slice(0, historyIndex + 1), nav]
    setHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
  }

  const goBack = () => {
    if (historyIndex === 0) return
    const idx = historyIndex - 1
    setHistoryIndex(idx)
    setUrl(history[idx])
    setInputUrl(history[idx])
    setBlocked(BLOCKED_HINT.some((b) => history[idx].includes(b)))
    setLoading(true)
  }

  const goForward = () => {
    if (historyIndex >= history.length - 1) return
    const idx = historyIndex + 1
    setHistoryIndex(idx)
    setUrl(history[idx])
    setInputUrl(history[idx])
    setBlocked(BLOCKED_HINT.some((b) => history[idx].includes(b)))
    setLoading(true)
  }

  const toolbarBtn = (label: string, onClick: () => void, disabled = false) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1 px-2 h-[22px] text-[11px] hover:bg-[#D4D0C8] transition-colors disabled:opacity-40"
      style={{ border: '1px solid transparent', borderRadius: 2, fontFamily: 'Tahoma, sans-serif' }}
    >
      {label}
    </button>
  )

  return (
    <div className="flex flex-col h-full" style={{ background: '#ECE9D8', fontFamily: 'Tahoma, sans-serif' }}>

      {/* Menu bar */}
      <div className="flex items-center h-[20px] border-b border-[#C0BDB4] px-1 gap-4"
        style={{ background: '#ECE9D8' }}>
        {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => (
          <button key={m} className="px-1 h-[20px] text-[11px] hover:bg-[#3160C8] hover:text-white">{m}</button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center h-[28px] border-b border-[#C0BDB4] px-1 gap-1"
        style={{ background: 'linear-gradient(180deg, #F5F4EA, #E4E2D6)' }}>
        {toolbarBtn('◀ Back', goBack, historyIndex === 0)}
        {toolbarBtn('Forward ▶', goForward, historyIndex >= history.length - 1)}
        {toolbarBtn('✕ Stop', () => setLoading(false))}
        {toolbarBtn('↺ Refresh', () => { setLoading(true); setTimeout(() => setLoading(false), 800) })}
        {toolbarBtn('⌂ Home', () => navigate('https://en.m.wikipedia.org/wiki/Windows_XP'))}
        <div className="w-px h-5 bg-[#C0BDB4] mx-1" />
        {toolbarBtn('★ Favorites', () => {})}
      </div>

      {/* Address bar */}
      <div className="flex items-center h-[24px] border-b border-[#C0BDB4] px-2 gap-2"
        style={{ background: '#F5F4EA' }}>
        <img src="/icons/internet-explorer.png" width={14} height={14} alt="" />
        <span className="text-[11px] text-[#444]">Address</span>
        <input
          className="flex-1 h-[18px] px-1 text-[11px] outline-none"
          style={{ border: '1px inset #808080', background: '#FFFFFF', fontFamily: 'Tahoma, sans-serif' }}
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && navigate(inputUrl)}
        />
        <button
          onClick={() => navigate(inputUrl)}
          className="px-2 h-[18px] text-[11px]"
          style={{ background: 'linear-gradient(180deg, #FFFFFF, #D4D0C8)', border: '1px solid #808080' }}
        >
          Go
        </button>
      </div>

      {/* Bookmarks bar */}
      <div className="flex items-center h-[22px] border-b border-[#C0BDB4] px-2 gap-1 overflow-x-auto"
        style={{ background: '#ECE9D8' }}>
        <span className="text-[10px] text-[#666] mr-1 flex-shrink-0">Links:</span>
        {BOOKMARKS.map((bm) => (
          <button
            key={bm.url}
            onClick={() => navigate(bm.url)}
            className="flex items-center gap-1 px-2 h-[16px] text-[10px] flex-shrink-0 hover:bg-[#D4D0C8] rounded-sm"
            style={{ border: '1px solid transparent' }}
          >
            <img src="/icons/internet-explorer.png" width={10} height={10} alt="" />
            {bm.label}
          </button>
        ))}
      </div>

      {/* Content area */}
      <div className="flex-1 relative overflow-hidden">
        {loading && !blocked && (
          <div className="absolute top-0 left-0 right-0 h-[3px] z-10 overflow-hidden">
            <div
              className="h-full"
              style={{
                background: 'linear-gradient(90deg, #0A246A, #3B6BD4, #0A246A)',
                animation: 'ieLoading 1.2s linear infinite',
                width: '40%',
              }}
            />
          </div>
        )}

        {blocked ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 p-6"
            style={{ background: '#ECE9D8' }}>
            <img src="/icons/internet-explorer.png" width={48} height={48} alt="" style={{ opacity: 0.4 }} />
            <div className="text-[14px] font-bold text-[#800000]">This page cannot be displayed</div>
            <div className="text-[11px] text-[#555] text-center max-w-[320px]">
              <strong>{url}</strong> has refused to be embedded. This is a modern web security restriction
              — most major sites block iframe embedding.
            </div>
            <div className="text-[11px] text-[#444] text-center">
              Try: Wikipedia, Archive.org, or Example.com
            </div>
            <div className="flex gap-2 mt-2">
              {BOOKMARKS.slice(0, 3).map((bm) => (
                <button key={bm.url} onClick={() => navigate(bm.url)}
                  className="px-3 py-1 text-[11px]"
                  style={{ background: 'linear-gradient(180deg, #FFFFFF, #D4D0C8)', border: '1px solid #808080' }}>
                  {bm.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            src={url}
            className="w-full h-full border-none"
            onLoad={() => setLoading(false)}
            onError={() => { setLoading(false); setBlocked(true) }}
            title="Internet Explorer"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        )}
      </div>

      {/* Status bar */}
      <div className="flex items-center px-2 h-[18px] border-t border-[#C0BDB4] flex-shrink-0 gap-4"
        style={{ background: '#ECE9D8' }}>
        <span className="text-[10px] text-[#555] flex-1 truncate">
          {loading ? 'Loading...' : blocked ? 'Error: Page cannot be displayed' : 'Done'}
        </span>
        <span className="text-[10px] text-[#555]">Internet zone</span>
      </div>

      <style>{`
        @keyframes ieLoading {
          0% { transform: translateX(-100%) }
          100% { transform: translateX(350%) }
        }
      `}</style>
    </div>
  )
}
