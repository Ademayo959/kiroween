import { useState, useRef } from 'react'
import { useWindowStore } from '../store/windowStore'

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
  const [showLinks, setShowLinks] = useState(true)
  const [showStatus, setShowStatus] = useState(true)
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [favorites, setFavorites] = useState(BOOKMARKS)
  const [dialog, setDialog] = useState<'about' | 'options' | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const addressRef = useRef<HTMLInputElement>(null)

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

  const toolbarBtn = (label: string, onClick: () => void, disabled = false, icon?: string) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1 px-1.5 h-[30px] text-[11px] hover:bg-[#DCE8F7] disabled:opacity-40"
      style={{ border: '1px solid transparent', borderRadius: 2, fontFamily: 'Tahoma, sans-serif' }}
    >
      {icon && <img src={icon} alt="" width={22} height={22} draggable={false} />}
      {label}
    </button>
  )

  const runMenuItem = (menu: string, item: string) => {
    setActiveMenu(null)
    if (menu === 'File' && item === 'Close') {
      const win = useWindowStore.getState().windows.find((w) => w.appId === 'internet-explorer')
      if (win) useWindowStore.getState().closeWindow(win.id)
    }
    else if (menu === 'Edit' && item === 'Select All') addressRef.current?.select()
    else if (menu === 'Edit' && item === 'Find on This Page...') {
      const text = window.prompt('Find on this page:')
      if (text) (window as Window & { find?: (term: string) => boolean }).find?.(text)
    }
    else if (menu === 'View' && item === 'Links') setShowLinks((v) => !v)
    else if (menu === 'View' && item === 'Status Bar') setShowStatus((v) => !v)
    else if (menu === 'View' && item === 'Refresh') { setLoading(true); iframeRef.current?.contentWindow?.location.reload() }
    else if (menu === 'File' && item === 'Open...') addressRef.current?.focus()
    else if (menu === 'Favorites' && item === 'Add to Favorites') {
      const name = window.prompt('Favorite name:', new URL(url).hostname)
      if (name?.trim() && !favorites.some((fav) => fav.url === url)) setFavorites((old) => [...old, { label: name.trim(), url }])
    } else if (menu === 'Tools') setDialog('options')
    else if (menu === 'Help') setDialog('about')
  }

  const menuItems: Record<string, string[]> = {
    File: ['Open...', 'Close'], Edit: ['Select All', 'Find on This Page...'],
    View: [`Links${showLinks ? ' ✓' : ''}`, `Status Bar${showStatus ? ' ✓' : ''}`, 'Refresh'],
    Favorites: ['Add to Favorites', ...favorites.map((fav) => fav.label)],
    Tools: ['Internet Options...'], Help: ['About Internet Explorer'],
  }

  return (
    <div className="relative flex flex-col h-full" style={{ background: '#ECE9D8', fontFamily: 'Tahoma, sans-serif' }}>

      {/* Menu bar */}
      <div className="relative flex items-center h-[21px] border-b border-[#A8A69E] px-1 gap-1 z-20"
        style={{ background: '#ECE9D8' }}>
        {Object.keys(menuItems).map((m) => (
          <div key={m} className="relative h-full">
            <button onClick={() => setActiveMenu(activeMenu === m ? null : m)} className={`px-2 h-full text-[11px] ${activeMenu === m ? 'bg-[#316AC5] text-white' : 'hover:bg-[#D8D5CA]'}`}>{m}</button>
            {activeMenu === m && <div className="absolute left-0 top-full min-w-[178px] py-1 z-50" style={{ background: '#F4F2EA', border: '1px solid #777', boxShadow: '2px 2px 4px #0005' }}>
              {menuItems[m].map((item, index) => <button key={`${item}-${index}`} onClick={() => {
                if (m === 'Favorites' && index > 0) { navigate(favorites[index - 1].url); setActiveMenu(null) }
                else runMenuItem(m, item.replace(' ✓', ''))
              }} className="block w-full text-left px-6 py-1 text-[11px] hover:bg-[#316AC5] hover:text-white whitespace-nowrap">{item}</button>)}
            </div>}
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center h-[38px] border-b border-[#AAA79D] px-1 gap-0.5"
        style={{ background: 'linear-gradient(180deg, #F8F7F1, #D8D5CA)' }}>
        {toolbarBtn('Back', goBack, historyIndex === 0, '/icons/toolbar-back.png')}
        {toolbarBtn('Forward', goForward, historyIndex >= history.length - 1, '/icons/toolbar-forward.png')}
        <div className="w-px h-7 bg-[#AAA79D] mx-1" />
        {toolbarBtn('× Stop', () => { setLoading(false); iframeRef.current?.contentWindow?.stop() })}
        {toolbarBtn('↻ Refresh', () => { setLoading(true); iframeRef.current?.contentWindow?.location.reload() })}
        {toolbarBtn('⌂ Home', () => navigate('https://en.m.wikipedia.org/wiki/Windows_XP'))}
        <div className="w-px h-7 bg-[#AAA79D] mx-1" />
        {toolbarBtn('Search', () => { setInputUrl('https://www.bing.com/search?q='); addressRef.current?.focus() }, false, '/icons/search.png')}
        {toolbarBtn('★ Favorites', () => setActiveMenu(activeMenu === 'Favorites' ? null : 'Favorites'))}
        <div className="flex-1" />
        <img src="/icons/internet-explorer.png" alt="Internet Explorer" width={27} height={27} className={loading ? 'animate-spin' : ''} style={{ imageRendering: 'auto' }} />
      </div>

      {/* Address bar */}
      <div className="flex items-center h-[25px] border-b border-[#AAA79D] px-2 gap-1.5"
        style={{ background: '#ECE9D8' }}>
        <img src="/icons/internet-explorer.png" width={14} height={14} alt="" />
        <span className="text-[11px] text-[#444]">Address</span>
        <input
          ref={addressRef}
          className="flex-1 h-[20px] px-1 text-[11px] outline-none"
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
      {showLinks && <div className="flex items-center h-[23px] border-b border-[#AAA79D] px-2 gap-1 overflow-x-auto"
        style={{ background: 'linear-gradient(#F7F6F1,#E6E3D9)' }}>
        <span className="text-[10px] text-[#666] mr-1 flex-shrink-0">Links:</span>
        {favorites.map((bm) => (
          <button
            key={bm.url}
            onClick={() => navigate(bm.url)}
            className="flex items-center gap-1 px-2 h-[18px] text-[10px] flex-shrink-0 hover:bg-[#D4D0C8]"
            style={{ border: '1px solid transparent' }}
          >
            <img src="/icons/internet-explorer.png" width={10} height={10} alt="" />
            {bm.label}
          </button>
        ))}
      </div>}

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
      {showStatus && <div className="flex items-center px-2 h-[19px] border-t border-[#AAA79D] flex-shrink-0 gap-4"
        style={{ background: '#ECE9D8' }}>
        <span className="text-[10px] text-[#555] flex-1 truncate">
          {loading ? 'Loading...' : blocked ? 'Error: Page cannot be displayed' : 'Done'}
        </span>
        <span className="text-[10px] text-[#555] flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-green-700" />Internet zone</span>
      </div>}

      {dialog && <div className="absolute inset-0 z-40 grid place-items-center bg-black/30">
        <div className="w-[min(330px,90%)] p-3 text-[11px]" style={{ background: '#ECE9D8', border: '1px solid #0A246A', boxShadow: '2px 3px 8px #0008' }}>
          <div className="font-bold text-[#0A246A] mb-2">{dialog === 'about' ? 'About Internet Explorer' : 'Internet Options'}</div>
          {dialog === 'about' ? <div className="flex gap-2 items-center"><img src="/icons/internet-explorer.png" width={38} height={38} alt="" /><div><b>Microsoft Internet Explorer 6</b><br />Re:OS edition · Windows XP</div></div> : <div className="space-y-2"><div>Home page: <span className="text-[#0A246A]">{url}</span></div><div>Security zone: Internet</div><div>Cookies and site storage are managed by your browser.</div></div>}
          <div className="mt-3 text-right"><button onClick={() => setDialog(null)} className="px-4 py-1" style={{ background: 'linear-gradient(#fff,#d4d0c8)', border: '1px solid #777' }}>OK</button></div>
        </div>
      </div>}

      <style>{`
        @keyframes ieLoading {
          0% { transform: translateX(-100%) }
          100% { transform: translateX(350%) }
        }
      `}</style>
    </div>
  )
}
