import { useState, useRef, useCallback } from 'react'

// Sites known to work in iframes
const IFRAME_FRIENDLY = [
  'wikipedia.org', 'archive.org', 'example.com',
  'kiroween-reos.vercel.app', 'vercel.app',
]

// Sites we know block iframes — show fetch-rendered version instead
const ALWAYS_FETCH = [
  'google.com', 'youtube.com', 'twitter.com', 'x.com',
  'facebook.com', 'instagram.com', 'reddit.com', 'github.com',
  'stackoverflow.com', 'bbc.co.uk', 'cnn.com',
]

// CORS proxy — used when iframe fails and we want to show real content
const CORS_PROXY = 'https://corsproxy.io/?'

const BOOKMARKS = [
  { label: 'Re:OS',         url: 'https://kiroween-reos.vercel.app' },
  { label: 'Wikipedia',     url: 'https://en.m.wikipedia.org/wiki/Windows_XP' },
  { label: 'Archive.org',   url: 'https://archive.org' },
  { label: 'Example.com',   url: 'https://example.com' },
  { label: 'Hacker News',   url: 'https://news.ycombinator.com' },
]

function isFriendly(url: string) {
  return IFRAME_FRIENDLY.some((d) => url.includes(d))
}

function alwaysFetch(url: string) {
  return ALWAYS_FETCH.some((d) => url.includes(d))
}

function normalise(raw: string) {
  const s = raw.trim()
  if (!s) return ''
  // If no protocol and no dot treat as search
  if (!s.startsWith('http') && !s.includes('.')) {
    return `https://en.m.wikipedia.org/w/index.php?search=${encodeURIComponent(s)}`
  }
  return s.startsWith('http') ? s : 'https://' + s
}

type Mode = 'iframe' | 'fetched' | 'blocked' | 'loading' | 'error'

export default function InternetExplorerApp() {
  const [url,      setUrl]      = useState('https://kiroween-reos.vercel.app')
  const [inputUrl, setInputUrl] = useState('https://kiroween-reos.vercel.app')
  const [mode,     setMode]     = useState<Mode>('iframe')
  const [html,     setHtml]     = useState('')
  const [errMsg,   setErrMsg]   = useState('')
  const [history,  setHistory]  = useState<string[]>(['https://kiroween-reos.vercel.app'])
  const [histIdx,  setHistIdx]  = useState(0)
  const iframeRef  = useRef<HTMLIFrameElement>(null)

  const navigate = useCallback(async (target: string) => {
    const nav = normalise(target)
    if (!nav) return
    setUrl(nav)
    setInputUrl(nav)
    setMode('loading')
    setHtml('')
    setErrMsg('')

    const newHist = [...history.slice(0, histIdx + 1), nav]
    setHistory(newHist)
    setHistIdx(newHist.length - 1)

    if (isFriendly(nav)) {
      setMode('iframe')
      return
    }

    if (alwaysFetch(nav)) {
      await fetchPage(nav)
      return
    }

    // Try iframe first; if it fails (detected via error/load timeout) fall back to fetch
    setMode('iframe')
  }, [history, histIdx])

  const fetchPage = useCallback(async (target: string) => {
    try {
      const res = await fetch(CORS_PROXY + encodeURIComponent(target), {
        headers: { 'x-requested-with': 'XMLHttpRequest' },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const text = await res.text()

      // Rewrite relative URLs to absolute so images/links load
      const baseUrl = new URL(target)
      const rewritten = text
        .replace(/src=["']\//g, `src="${baseUrl.origin}/`)
        .replace(/href=["']\//g, `href="${baseUrl.origin}/`)
        // Remove scripts — we just want to render the HTML
        .replace(/<script[\s\S]*?<\/script>/gi, '')

      setHtml(rewritten)
      setMode('fetched')
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Failed to load page')
      setMode('error')
    }
  }, [])

  const goBack = () => {
    if (histIdx === 0) return
    const idx = histIdx - 1
    setHistIdx(idx)
    const prev = history[idx]
    setUrl(prev)
    setInputUrl(prev)
    setMode(isFriendly(prev) ? 'iframe' : 'loading')
    if (!isFriendly(prev)) fetchPage(prev)
  }

  const goForward = () => {
    if (histIdx >= history.length - 1) return
    const idx = histIdx + 1
    setHistIdx(idx)
    const next = history[idx]
    setUrl(next)
    setInputUrl(next)
    setMode(isFriendly(next) ? 'iframe' : 'loading')
    if (!isFriendly(next)) fetchPage(next)
  }

  const handleIframeLoad = () => {
    if (mode === 'loading' || mode === 'iframe') setMode('iframe')
  }

  const handleIframeError = () => {
    // Iframe blocked — try fetching
    fetchPage(url)
  }

  const TBtn = ({ label, onClick, disabled = false }: { label: string; onClick: () => void; disabled?: boolean }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1 px-2 h-[22px] text-[11px] hover:bg-[#D4D0C8] transition-colors disabled:opacity-40"
      style={{ border: '1px solid transparent', borderRadius: 2, fontFamily: 'Tahoma, sans-serif', cursor: disabled ? 'default' : 'pointer' }}
    >
      {label}
    </button>
  )

  return (
    <div className="flex flex-col h-full text-[11px]" style={{ background: '#ECE9D8', fontFamily: 'Tahoma, sans-serif' }}>

      {/* Menu bar */}
      <div className="flex items-center h-[20px] border-b border-[#C0BDB4] px-1 gap-4"
        style={{ background: '#ECE9D8' }}>
        {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => (
          <button key={m} className="px-1 h-[20px] hover:bg-[#3160C8] hover:text-white">{m}</button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center h-[28px] border-b border-[#C0BDB4] px-1 gap-1"
        style={{ background: 'linear-gradient(180deg, #F5F4EA, #E4E2D6)' }}>
        <TBtn label="◀ Back"      onClick={goBack}    disabled={histIdx === 0} />
        <TBtn label="Forward ▶"   onClick={goForward} disabled={histIdx >= history.length - 1} />
        <TBtn label="✕ Stop"      onClick={() => setMode(isFriendly(url) ? 'iframe' : 'fetched')} />
        <TBtn label="↺ Refresh"   onClick={() => navigate(url)} />
        <TBtn label="⌂ Home"      onClick={() => navigate('https://kiroween-reos.vercel.app')} />
        <div className="w-px h-5 bg-[#C0BDB4] mx-1" />
        <TBtn label="★ Favorites" onClick={() => {}} />
        <div className="ml-auto flex items-center gap-1 text-[10px] pr-1">
          <span className="text-[#666]">
            {mode === 'loading' && '⏳ Loading...'}
            {mode === 'fetched' && '📄 Fetched'}
            {mode === 'iframe'  && '🌐 Live'}
            {mode === 'error'   && '⚠️ Error'}
          </span>
        </div>
      </div>

      {/* Address bar */}
      <div className="flex items-center h-[24px] border-b border-[#C0BDB4] px-2 gap-2"
        style={{ background: '#F5F4EA' }}>
        <img src="/icons/internet-explorer.png" width={14} height={14} alt="" />
        <span className="text-[#444]">Address</span>
        <input
          className="flex-1 h-[18px] px-1 text-[11px] outline-none"
          style={{ border: '1px inset #808080', background: '#FFFFFF' }}
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && navigate(inputUrl)}
        />
        <button onClick={() => navigate(inputUrl)} className="px-2 h-[18px]"
          style={{ background: 'linear-gradient(180deg, #FFFFFF, #D4D0C8)', border: '1px solid #808080' }}>
          Go
        </button>
      </div>

      {/* Bookmarks bar */}
      <div className="flex items-center h-[22px] border-b border-[#C0BDB4] px-2 gap-1 overflow-x-auto"
        style={{ background: '#ECE9D8' }}>
        <span className="text-[10px] text-[#666] mr-1 flex-shrink-0">Links:</span>
        {BOOKMARKS.map((bm) => (
          <button key={bm.url} onClick={() => navigate(bm.url)}
            className="flex items-center gap-1 px-2 h-[16px] text-[10px] flex-shrink-0 hover:bg-[#D4D0C8] rounded-sm"
            style={{ border: '1px solid transparent' }}>
            <img src="/icons/internet-explorer.png" width={10} height={10} alt="" />
            {bm.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 relative overflow-hidden bg-white">

        {/* Loading bar */}
        {mode === 'loading' && (
          <div className="absolute top-0 left-0 right-0 h-[3px] z-10 overflow-hidden">
            <div className="h-full" style={{
              background: 'linear-gradient(90deg, #0A246A, #3B6BD4, #0A246A)',
              animation: 'ieLoad 1.2s linear infinite', width: '40%',
            }} />
          </div>
        )}

        {/* Iframe mode */}
        {(mode === 'iframe' || mode === 'loading') && (
          <iframe
            ref={iframeRef}
            src={url}
            className="w-full h-full border-none"
            onLoad={handleIframeLoad}
            onError={handleIframeError}
            title="Browser"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation"
          />
        )}

        {/* Fetched HTML mode — rendered in a sandboxed iframe via srcdoc */}
        {mode === 'fetched' && html && (
          <iframe
            srcDoc={html}
            className="w-full h-full border-none"
            title="Fetched page"
            sandbox="allow-same-origin"
          />
        )}

        {/* Error / blocked */}
        {mode === 'error' && (
          <div className="flex flex-col items-center justify-center h-full gap-3 p-6"
            style={{ background: '#ECE9D8' }}>
            <img src="/icons/internet-explorer.png" width={48} height={48} alt="" style={{ opacity: 0.4 }} />
            <div className="text-[14px] font-bold text-[#800000]">This page cannot be displayed</div>
            <div className="text-[11px] text-[#555] text-center max-w-[340px]">
              {errMsg || 'The page refused to load.'}
            </div>
            <div className="text-[11px] text-[#444] text-center">
              Try one of the bookmarks above, or search Wikipedia.
            </div>
            <div className="flex gap-2 mt-2 flex-wrap justify-center">
              {BOOKMARKS.map((bm) => (
                <button key={bm.url} onClick={() => navigate(bm.url)}
                  className="px-3 py-1 text-[11px]"
                  style={{ background: 'linear-gradient(180deg, #FFFFFF, #D4D0C8)', border: '1px solid #808080' }}>
                  {bm.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className="flex items-center px-2 h-[18px] border-t border-[#C0BDB4] flex-shrink-0 gap-4"
        style={{ background: '#ECE9D8' }}>
        <span className="text-[10px] text-[#555] flex-1 truncate">
          {mode === 'loading' ? `Opening ${url}...` : mode === 'error' ? 'Error: ' + errMsg : 'Done'}
        </span>
        <span className="text-[10px] text-[#555]">
          {mode === 'fetched' ? 'Fetched via proxy' : 'Internet zone'}
        </span>
      </div>

      <style>{`@keyframes ieLoad { 0%{transform:translateX(-100%)} 100%{transform:translateX(350%)} }`}</style>
    </div>
  )
}
