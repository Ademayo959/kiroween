import { useState, useRef, useCallback, useEffect } from 'react'

// ── Colours ───────────────────────────────────────────────────────────────
const IE_CHROME_BG  = 'linear-gradient(to bottom, #4a90d9 0%, #3a7ec8 30%, #2d6ab8 70%, #2060b0 100%)'
const IE_TAB_ACTIVE = '#f0f0f0'
const IE_TAB_IDLE   = 'rgba(0,0,0,0.15)'
const TOOLBAR_DARK  = '#222222'
const G_BLUE        = '#4285f4'
const G_RED         = '#ea4335'
const G_YELLOW      = '#fbbc04'
const G_GREEN       = '#34a853'

// ── URL helpers ───────────────────────────────────────────────────────────
function normaliseUrl(raw: string): string {
  const s = raw.trim()
  if (!s) return 'about:blank'
  if (s.startsWith('about:')) return s
  if (/^https?:\/\//i.test(s)) return s
  // Looks like a domain
  if (/^[\w-]+\.[\w.-]+/i.test(s)) return 'https://' + s
  // Treat as search query
  return `https://www.google.com/search?q=${encodeURIComponent(s)}`
}

function urlToTitle(url: string): string {
  if (url === 'about:blank' || url === 'about:newtab') return 'New Tab'
  if (url.startsWith('https://www.google.com/search')) {
    const q = new URLSearchParams(url.split('?')[1] ?? '').get('q') ?? ''
    return `${q} - Google Search`
  }
  if (/google\.com\/?$/.test(url)) return 'Google'
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

function urlToPage(url: string): PageType {
  if (url === 'about:blank' || url === 'about:newtab') return 'newtab'
  if (/google\.com\/?$/.test(url)) return 'google-home'
  if (/google\.com\/search/.test(url)) return 'google-results'
  if (/google\.com\/imghp|images\.google\.com/.test(url)) return 'google-images'
  return 'generic'
}

type PageType = 'newtab' | 'google-home' | 'google-results' | 'google-images' | 'generic'

// ── Tab model ─────────────────────────────────────────────────────────────
interface TabState {
  id: number
  history: string[]
  histIdx: number
  loading: boolean
  query: string         // current search box content for this tab
  bannerDismissed: boolean
}

function makeTab(url: string, id: number): TabState {
  return { id, history: [url], histIdx: 0, loading: false, query: '', bannerDismissed: false }
}

let nextTabId = 2

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function InternetExplorerApp() {
  const [tabs, setTabs]       = useState<TabState[]>([makeTab('https://www.google.com/', 1)])
  const [activeIdx, setActiveIdx] = useState(0)
  const [urlInput, setUrlInput]   = useState('')
  const [urlFocused, setUrlFocused] = useState(false)
  const urlRef = useRef<HTMLInputElement>(null)

  const activeTab  = tabs[activeIdx]
  const currentUrl = activeTab.history[activeTab.histIdx]
  const pageType   = urlToPage(currentUrl)
  const canBack    = activeTab.histIdx > 0
  const canForward = activeTab.histIdx < activeTab.history.length - 1

  // Keep displayed URL in sync with active tab
  useEffect(() => {
    if (!urlFocused) setUrlInput(currentUrl)
  }, [currentUrl, activeIdx, urlFocused])

  // ── Tab mutations ───────────────────────────────────────────────────────
  const updateTab = useCallback((id: number, patch: Partial<TabState>) => {
    setTabs(ts => ts.map(t => t.id === id ? { ...t, ...patch } : t))
  }, [])

  const navigate = useCallback((rawUrl: string, tabId?: number) => {
    const url  = normaliseUrl(rawUrl)
    const tid  = tabId ?? activeTab.id
    setTabs(ts => ts.map(t => {
      if (t.id !== tid) return t
      const trimmed = t.history.slice(0, t.histIdx + 1)
      return { ...t, history: [...trimmed, url], histIdx: trimmed.length, loading: true, query: '' }
    }))
    setUrlInput(url)
    // Simulate load
    setTimeout(() => updateTab(tid, { loading: false }), 600)
  }, [activeTab.id, updateTab])

  const goBack = useCallback(() => {
    if (!canBack) return
    const newIdx = activeTab.histIdx - 1
    updateTab(activeTab.id, { histIdx: newIdx, loading: true })
    setTimeout(() => updateTab(activeTab.id, { loading: false }), 400)
  }, [activeTab, canBack, updateTab])

  const goForward = useCallback(() => {
    if (!canForward) return
    const newIdx = activeTab.histIdx + 1
    updateTab(activeTab.id, { histIdx: newIdx, loading: true })
    setTimeout(() => updateTab(activeTab.id, { loading: false }), 400)
  }, [activeTab, canForward, updateTab])

  const refresh = useCallback(() => {
    updateTab(activeTab.id, { loading: true })
    setTimeout(() => updateTab(activeTab.id, { loading: false }), 600)
  }, [activeTab.id, updateTab])

  const stop = useCallback(() => {
    updateTab(activeTab.id, { loading: false })
  }, [activeTab.id, updateTab])

  const openNewTab = useCallback(() => {
    const tab = makeTab('about:newtab', nextTabId++)
    setTabs(ts => [...ts, tab])
    setActiveIdx(tabs.length)
  }, [tabs.length])

  const closeTab = useCallback((id: number) => {
    setTabs(ts => {
      if (ts.length === 1) return [makeTab('about:newtab', nextTabId++)]
      const next = ts.filter(t => t.id !== id)
      setActiveIdx(i => Math.min(i, next.length - 1))
      return next
    })
  }, [])

  const switchTab = useCallback((idx: number) => {
    setActiveIdx(idx)
    setUrlFocused(false)
  }, [])

  // ── Address bar commit ──────────────────────────────────────────────────
  const commitUrl = () => {
    navigate(urlInput)
    urlRef.current?.blur()
  }

  // ── Search (from page) ──────────────────────────────────────────────────
  const handleSearch = useCallback((q: string) => {
    if (!q.trim()) return
    navigate(`https://www.google.com/search?q=${encodeURIComponent(q)}`)
  }, [navigate])

  const setQuery = useCallback((q: string) => {
    updateTab(activeTab.id, { query: q })
  }, [activeTab.id, updateTab])

  const dismissBanner = useCallback(() => {
    updateTab(activeTab.id, { bannerDismissed: true })
  }, [activeTab.id, updateTab])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', fontFamily: 'Tahoma, Arial, sans-serif', fontSize: 11, userSelect: 'none', background: '#fff' }}>

      {/* ── IE Chrome bar ── */}
      <div style={{ background: IE_CHROME_BG, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '3px 4px', gap: 4, height: 34 }}>

          {/* Back / Forward */}
          <BackForwardBtn direction="back"    enabled={canBack}    onClick={goBack} />
          <BackForwardBtn direction="forward" enabled={canForward} onClick={goForward} />

          {/* Address bar */}
          <div style={{
            flex: 1, display: 'flex', alignItems: 'center', height: 24,
            background: '#fff', border: '1px solid #6a9fd8', borderRadius: 2,
            padding: '0 4px', gap: 4, boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.15)',
          }}>
            {activeTab.loading
              ? <LoadingSpinner size={14} />
              : <img src="/icons/internet-explorer.png" alt="" width={14} height={14} draggable={false} style={{ flexShrink: 0 }} />
            }
            <input
              ref={urlRef}
              value={urlInput}
              onChange={e => setUrlInput(e.target.value)}
              onFocus={() => { setUrlFocused(true); setUrlInput(currentUrl) }}
              onBlur={() => { setUrlFocused(false); setUrlInput(currentUrl) }}
              onKeyDown={e => { if (e.key === 'Enter') commitUrl() }}
              style={{
                flex: 1, border: 'none', outline: 'none', fontSize: 11,
                fontFamily: 'Tahoma, Arial, sans-serif', background: 'transparent',
                userSelect: 'text',
              }}
            />
            <button style={iconBtnStyle}>▾</button>
            <button style={iconBtnStyle} title="Refresh" onClick={activeTab.loading ? stop : refresh}>
              {activeTab.loading
                ? <span style={{ fontSize: 10, color: '#c00', fontWeight: 'bold' }}>✕</span>
                : <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                    <path d="M13.5 8A5.5 5.5 0 1 1 8 2.5V1l3 2.5L8 6V4.5A3.5 3.5 0 1 0 11.5 8h2Z" fill="#444"/>
                  </svg>
              }
            </button>
          </div>

          {/* Tab strip */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: '100%', overflow: 'hidden', maxWidth: 320 }}>
            {tabs.map((tab, i) => (
              <Tab
                key={tab.id}
                label={urlToTitle(tab.history[tab.histIdx])}
                active={i === activeIdx}
                loading={tab.loading}
                onClick={() => switchTab(i)}
                onClose={() => closeTab(tab.id)}
                icon={tab.history[tab.histIdx].includes('google.com') ? '/icons/internet-explorer.png' : undefined}
              />
            ))}
            <button
              onClick={openNewTab}
              style={{
                width: 20, height: 20, border: '1px solid rgba(255,255,255,0.3)',
                borderRadius: '2px 2px 0 0', background: 'rgba(255,255,255,0.1)',
                color: '#fff', fontSize: 14, lineHeight: 1, cursor: 'default', flexShrink: 0,
              }}
            >+</button>
          </div>

          <div style={{ flex: '0 0 4px' }} />

          {/* Home / Favourites / Tools */}
          <ChromeIconBtn title="Home" onClick={() => navigate('https://www.google.com/')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="white"><path d="M8 1L1 7h2v7h4v-4h2v4h4V7h2L8 1Z"/></svg>
          </ChromeIconBtn>
          <ChromeIconBtn title="Favourites">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="white"><path d="M8 1l1.8 3.6L14 5.3l-3 2.9.7 4.1L8 10.4l-3.7 1.9.7-4.1-3-2.9 4.2-.7L8 1Z"/></svg>
          </ChromeIconBtn>
          <ChromeIconBtn title="Tools">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="white">
              <circle cx="8" cy="8" r="2"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41" stroke="white" strokeWidth="1.5" fill="none"/>
            </svg>
          </ChromeIconBtn>
        </div>

        {/* Menu bar */}
        <div style={{
          display: 'flex', alignItems: 'center', height: 20,
          padding: '0 8px', background: 'rgba(0,0,0,0.08)',
          borderTop: '1px solid rgba(255,255,255,0.15)',
        }}>
          {['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map(m => <MenuBtn key={m} label={m} />)}
        </div>
      </div>

      {/* ── Page area ── */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <GoogleToolbar onNavigate={navigate} currentPage={pageType} />
        <div style={{ flex: 1, overflow: 'auto', position: 'relative', background: '#fff' }}>
          <PageContent
            pageType={pageType}
            url={currentUrl}
            query={activeTab.query}
            setQuery={setQuery}
            onSearch={handleSearch}
            onNavigate={navigate}
            bannerDismissed={activeTab.bannerDismissed}
            onDismissBanner={dismissBanner}
          />
        </div>
      </div>

      {/* ── Status bar ── */}
      <div style={{
        height: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 8px', borderTop: '1px solid #c0bdb4',
        background: '#ece9d8', fontSize: 11, color: '#444', flexShrink: 0,
      }}>
        <span>{activeTab.loading ? `Loading ${currentUrl}...` : 'Done'}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>🔒</span>
          <span>Internet | Protected Mode: Off</span>
          <span style={{ cursor: 'default' }}>🔍 100% ▾</span>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Chrome sub-components
// ─────────────────────────────────────────────────────────────────────────────

function BackForwardBtn({ direction, enabled, onClick }: { direction: 'back' | 'forward'; enabled: boolean; onClick(): void }) {
  const [hover, setHover] = useState(false)
  const isBack = direction === 'back'
  return (
    <button
      onClick={enabled ? onClick : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 28, height: 28, borderRadius: '50%', border: 'none',
        background: enabled
          ? hover
            ? 'radial-gradient(circle at 40% 35%, #9fd89f, #4aaa4a)'
            : 'radial-gradient(circle at 40% 35%, #7ec87e, #3a9a3a)'
          : 'radial-gradient(circle at 40% 35%, #aaa, #777)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: enabled ? 'default' : 'default', flexShrink: 0,
        boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
        transition: 'background 0.1s',
      }}
    >
      <svg width="12" height="12" viewBox="0 0 12 12">
        {isBack
          ? <path d="M8 2L4 6l4 4" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round"/>
          : <path d="M4 2l4 4-4 4" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round"/>
        }
      </svg>
    </button>
  )
}

function Tab({ label, active, loading, onClick, onClose, icon }: {
  label: string; active: boolean; loading: boolean; onClick(): void; onClose(): void; icon?: string
}) {
  return (
    <button onClick={onClick} style={{
      height: active ? 26 : 22, minWidth: 80, maxWidth: 150,
      padding: '0 22px 0 7px',
      display: 'flex', alignItems: 'center', gap: 4,
      background: active ? IE_TAB_ACTIVE : IE_TAB_IDLE,
      border: active ? '1px solid #aaa' : '1px solid rgba(255,255,255,0.2)',
      borderBottom: active ? '1px solid #f0f0f0' : 'none',
      borderRadius: '4px 4px 0 0',
      fontSize: 11, color: active ? '#000' : '#fff',
      cursor: 'default', position: 'relative', flexShrink: 0,
      fontFamily: 'Tahoma, sans-serif', overflow: 'hidden',
    }}>
      {loading
        ? <LoadingSpinner size={12} light={!active} />
        : icon && <img src={icon} alt="" width={12} height={12} draggable={false} style={{ flexShrink: 0 }} />
      }
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, textAlign: 'left' }}>
        {label}
      </span>
      <span
        onClick={e => { e.stopPropagation(); onClose() }}
        style={{
          position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)',
          fontSize: 10, color: active ? '#666' : 'rgba(255,255,255,0.7)',
          lineHeight: 1, padding: '1px 2px', borderRadius: 2,
          cursor: 'default',
        }}
      >✕</span>
    </button>
  )
}

function ChromeIconBtn({ title, onClick, children }: { title: string; onClick?(): void; children: React.ReactNode }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      title={title}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover ? 'rgba(255,255,255,0.2)' : 'transparent',
        border: hover ? '1px solid rgba(255,255,255,0.4)' : '1px solid transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: 24, height: 24, borderRadius: 2, padding: 2, cursor: 'default',
      }}
    >
      {children}
    </button>
  )
}

const iconBtnStyle: React.CSSProperties = {
  background: 'transparent', border: 'none', cursor: 'default',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: 2, borderRadius: 2, flexShrink: 0,
}

function MenuBtn({ label }: { label: string }) {
  const [hover, setHover] = useState(false)
  return (
    <button onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{
      padding: '0 8px', height: 20, fontSize: 11,
      background: hover ? '#316ac5' : 'transparent',
      color: hover ? '#fff' : '#000', border: 'none', cursor: 'default',
      fontFamily: 'Tahoma, sans-serif',
    }}>{label}</button>
  )
}

function LoadingSpinner({ size, light = false }: { size: number; light?: boolean }) {
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setFrame(f => (f + 1) % 8), 100)
    return () => clearInterval(t)
  }, [])
  const color = light ? 'rgba(255,255,255,0.8)' : '#316ac5'
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ flexShrink: 0 }}>
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i * 45 * Math.PI) / 180
        const x1 = 8 + Math.cos(angle) * 3
        const y1 = 8 + Math.sin(angle) * 3
        const x2 = 8 + Math.cos(angle) * 6
        const y2 = 8 + Math.sin(angle) * 6
        const opacity = ((i - frame + 8) % 8) / 8
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity={0.15 + opacity * 0.85} />
      })}
    </svg>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Google toolbar
// ─────────────────────────────────────────────────────────────────────────────
function GoogleToolbar({ onNavigate, currentPage }: { onNavigate(url: string): void; currentPage: PageType }) {
  const links: { label: string; url: string }[] = [
    { label: '+You',    url: 'https://plus.google.com/' },
    { label: 'Search',  url: 'https://www.google.com/' },
    { label: 'Images',  url: 'https://images.google.com/' },
    { label: 'Maps',    url: 'https://maps.google.com/' },
    { label: 'Play',    url: 'https://play.google.com/' },
    { label: 'YouTube', url: 'https://www.youtube.com/' },
    { label: 'News',    url: 'https://news.google.com/' },
    { label: 'Gmail',   url: 'https://mail.google.com/' },
    { label: 'More ▾',  url: '' },
  ]
  const isSearch = currentPage === 'google-home' || currentPage === 'google-results'

  return (
    <div style={{
      background: TOOLBAR_DARK, height: 30, flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 12px',
    }}>
      <div style={{ display: 'flex' }}>
        {links.map((link, i) => {
          const active = (link.label === 'Search' && isSearch)
          return (
            <button key={link.label} onClick={() => link.url && onNavigate(link.url)} style={{
              padding: '0 8px', height: 30, fontSize: 13,
              background: 'transparent', border: 'none', cursor: 'default',
              color: active ? '#fff' : 'rgba(255,255,255,0.7)',
              fontWeight: active ? 'bold' : 'normal',
              fontFamily: 'Arial, sans-serif',
              borderBottom: active ? '3px solid #c8d8ff' : '3px solid transparent',
            }}>
              {link.label}
            </button>
          )
        })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <button style={{ padding: '0 10px', height: 30, fontSize: 13, background: 'transparent', border: 'none', cursor: 'default', color: 'rgba(255,255,255,0.7)', fontFamily: 'Arial, sans-serif' }}>
          Sign in
        </button>
        <button style={{ background: 'transparent', border: 'none', cursor: 'default', color: 'rgba(255,255,255,0.7)', fontSize: 16 }}>⚙</button>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Page router
// ─────────────────────────────────────────────────────────────────────────────
function PageContent({ pageType, url, query, setQuery, onSearch, onNavigate, bannerDismissed, onDismissBanner }: {
  pageType: PageType; url: string
  query: string; setQuery(v: string): void
  onSearch(q: string): void; onNavigate(url: string): void
  bannerDismissed: boolean; onDismissBanner(): void
}) {
  switch (pageType) {
    case 'newtab':
      return <NewTabPage onNavigate={onNavigate} />
    case 'google-home':
      return <GoogleHome query={query} setQuery={setQuery} onSearch={onSearch} bannerDismissed={bannerDismissed} onDismissBanner={onDismissBanner} />
    case 'google-results':
      return <GoogleResults url={url} onSearch={onSearch} />
    case 'google-images':
      return <GoogleImagesPage url={url} />
    default:
      return <GenericPage url={url} onNavigate={onNavigate} />
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// New Tab page
// ─────────────────────────────────────────────────────────────────────────────
function NewTabPage({ onNavigate }: { onNavigate(url: string): void }) {
  const [q, setQ] = useState('')
  const quickLinks = [
    { label: 'Google',    url: 'https://www.google.com/', icon: G_BLUE },
    { label: 'YouTube',   url: 'https://www.youtube.com/', icon: G_RED },
    { label: 'Gmail',     url: 'https://mail.google.com/', icon: G_RED },
    { label: 'Maps',      url: 'https://maps.google.com/', icon: G_GREEN },
    { label: 'Wikipedia', url: 'https://en.wikipedia.org/', icon: '#888' },
    { label: 'News',      url: 'https://news.google.com/', icon: G_BLUE },
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60, background: '#f1f3f4', minHeight: '100%' }}>
      <div style={{ marginBottom: 24 }}>
        <GoogleLogo />
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 32 }}>
        <input value={q} onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && q.trim()) onNavigate(`https://www.google.com/search?q=${encodeURIComponent(q)}`) }}
          placeholder="Search Google or type a URL"
          style={{ width: 400, height: 32, padding: '0 12px', fontSize: 14, border: '1px solid #ddd', borderRadius: 20, outline: 'none', fontFamily: 'Arial, sans-serif', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', userSelect: 'text' }} />
        <button onClick={() => q.trim() && onNavigate(`https://www.google.com/search?q=${encodeURIComponent(q)}`)} style={{ padding: '0 16px', background: '#4285f4', border: 'none', borderRadius: 20, color: '#fff', fontSize: 13, cursor: 'default', fontFamily: 'Arial, sans-serif' }}>Search</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 100px)', gap: 12 }}>
        {quickLinks.map(l => (
          <button key={l.label} onClick={() => onNavigate(l.url)} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            padding: '12px 8px', background: '#fff', border: '1px solid #e0e0e0',
            borderRadius: 8, cursor: 'default', fontFamily: 'Arial, sans-serif',
          }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: l.icon, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 14, fontWeight: 'bold' }}>
              {l.label[0]}
            </div>
            <span style={{ fontSize: 12, color: '#333' }}>{l.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Google home
// ─────────────────────────────────────────────────────────────────────────────
function GoogleHome({ query, setQuery, onSearch, bannerDismissed, onDismissBanner }: {
  query: string; setQuery(v: string): void; onSearch(q: string): void
  bannerDismissed: boolean; onDismissBanner(): void
}) {
  return (
    <div style={{ minHeight: '100%', background: '#fff', position: 'relative' }}>
      {!bannerDismissed && <ChromeBanner onDismiss={onDismissBanner} />}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 80 }}>
        <GoogleLogo />
        <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <input
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') onSearch(query) }}
              style={{
                width: 480, height: 30, padding: '0 8px',
                border: '1px solid #c0c0c0', borderRadius: 1, fontSize: 16,
                outline: 'none', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)',
                fontFamily: 'Arial, sans-serif', userSelect: 'text',
              }}
              onFocus={e => { e.currentTarget.style.borderColor = '#4285f4'; e.currentTarget.style.boxShadow = '0 0 0 1px #4285f4' }}
              onBlur={e =>  { e.currentTarget.style.borderColor = '#c0c0c0'; e.currentTarget.style.boxShadow = 'inset 0 1px 2px rgba(0,0,0,0.1)' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', paddingTop: 4 }}>
              <span style={{ fontSize: 11, color: '#1a0dab', cursor: 'default' }}>Advanced search</span>
              <span style={{ fontSize: 11, color: '#1a0dab', cursor: 'default' }}>Language tools</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <SearchBtn label="Google Search"    onClick={() => onSearch(query)} />
            <SearchBtn label="I'm Feeling Lucky" onClick={() => onSearch(query)} />
          </div>
        </div>
        <div style={{ position: 'absolute', bottom: 20, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ display: 'flex', gap: 24 }}>
            {['Advertising Programs', 'Business Solutions', '+Google', 'About Google'].map(l => (
              <span key={l} style={{ fontSize: 13, color: '#1a0dab', cursor: 'default' }}>{l}</span>
            ))}
          </div>
          <span style={{ fontSize: 12, color: '#666' }}>© 2013 – <span style={{ color: '#1a0dab' }}>Privacy & Terms</span></span>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Google search results
// ─────────────────────────────────────────────────────────────────────────────
function GoogleResults({ url, onSearch }: { url: string; onSearch(q: string): void }) {
  const term = new URLSearchParams(url.split('?')[1] ?? '').get('q') ?? ''
  const [q, setQ] = useState(term)

  const results = [
    { title: `${term} - Wikipedia, the free encyclopedia`, url: `https://en.wikipedia.org/wiki/${term.replace(/\s+/g, '_')}`, desc: `${term} (from Wikipedia) — an overview of its history, usage, and significance. This article covers all major aspects of the topic in depth.` },
    { title: `${term} | Official Site`, url: `https://www.${term.toLowerCase().replace(/\s+/g, '')}.com/`, desc: `Welcome to the official site for ${term}. Discover products, services, news and more.` },
    { title: `${term} - Definition, History & More`, url: `https://www.britannica.com/${term.toLowerCase().replace(/\s+/g, '-')}`, desc: `Learn about ${term} with Encyclopædia Britannica — trusted reference covering history, definitions, images, and related topics.` },
    { title: `What is ${term}? A complete guide`, url: `https://howstuffworks.com/${term.toLowerCase().replace(/\s+/g, '-')}`, desc: `HowStuffWorks explains ${term} with easy-to-understand articles, videos, quizzes, and science experiments for kids and adults.` },
    { title: `${term} - Latest News`, url: `https://news.google.com/search?q=${encodeURIComponent(term)}`, desc: `The latest news stories about ${term} from thousands of news sources from around the world. Google News.` },
    { title: `${term} Images & Photos`, url: `https://images.google.com/search?q=${encodeURIComponent(term)}`, desc: `Browse thousands of images related to ${term} on Google Images — the most comprehensive image search on the web.` },
  ]

  return (
    <div style={{ padding: '0 20px', fontFamily: 'Arial, sans-serif', fontSize: 13 }}>
      {/* Search bar in results */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 0', borderBottom: '1px solid #ebebeb', marginBottom: 8 }}>
        <GoogleLogo small />
        <input value={q} onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') onSearch(q) }}
          style={{ width: 540, height: 30, padding: '0 8px', border: '1px solid #c0c0c0', borderRadius: 1, fontSize: 16, outline: 'none', fontFamily: 'Arial, sans-serif', userSelect: 'text' }}
          onFocus={e => { e.currentTarget.style.borderColor = '#4285f4' }}
          onBlur={e =>  { e.currentTarget.style.borderColor = '#c0c0c0' }}
        />
        <SearchBtn label="Search" onClick={() => onSearch(q)} />
        {/* Result tabs */}
        <div style={{ display: 'flex', gap: 16, marginLeft: 16 }}>
          {['Web', 'Images', 'Maps', 'Shopping', 'More'].map((t, i) => (
            <span key={t} style={{ fontSize: 13, color: i === 0 ? '#c00' : '#1a0dab', cursor: 'default', paddingBottom: 4, borderBottom: i === 0 ? '3px solid #c00' : 'none' }}>{t}</span>
          ))}
        </div>
      </div>

      <div style={{ color: '#666', fontSize: 12, marginBottom: 12 }}>
        About {(Math.floor(Math.random() * 900) + 100).toLocaleString()},000,000 results (0.{Math.floor(Math.random() * 90) + 10} seconds)
      </div>

      {results.map((r, i) => (
        <div key={i} style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 18, color: '#1a0dab', marginBottom: 2, cursor: 'default' }}>{r.title}</div>
          <div style={{ fontSize: 13, color: '#006621', marginBottom: 2 }}>{r.url}</div>
          <div style={{ fontSize: 13, color: '#545454', lineHeight: 1.5 }}>{r.desc}</div>
        </div>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Google Images placeholder
// ─────────────────────────────────────────────────────────────────────────────
function GoogleImagesPage({ url }: { url: string }) {
  const q = new URLSearchParams(url.split('?')[1] ?? '').get('q') ?? ''
  const colors = [G_BLUE, G_RED, G_YELLOW, G_GREEN, '#9b59b6', '#e67e22', '#1abc9c', '#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#95a5a6']
  return (
    <div style={{ padding: 12, fontFamily: 'Arial, sans-serif' }}>
      <div style={{ fontSize: 14, color: '#666', marginBottom: 12 }}>Images for <strong>{q || 'everything'}</strong></div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {Array.from({ length: 24 }, (_, i) => (
          <div key={i} style={{
            width: 120, height: 90, background: colors[i % colors.length],
            borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 11, cursor: 'default', opacity: 0.7 + (i % 4) * 0.08,
          }}>
            {q || 'image'} {i + 1}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Generic page (any other URL)
// ─────────────────────────────────────────────────────────────────────────────
function GenericPage({ url, onNavigate }: { url: string; onNavigate(url: string): void }) {
  let hostname = url
  try { hostname = new URL(url).hostname } catch { /* ignore */ }

  // Known site stubs
  const siteContent: Record<string, { title: string; body: React.ReactNode }> = {
    'www.youtube.com': {
      title: 'YouTube - Broadcast Yourself',
      body: (
        <div style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span style={{ fontSize: 24, color: G_RED, fontWeight: 'bold', fontFamily: 'Arial' }}>You</span>
            <span style={{ background: G_RED, color: '#fff', padding: '2px 6px', borderRadius: 4, fontSize: 20, fontWeight: 'bold', fontFamily: 'Arial' }}>Tube</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {['Trending', 'Music', 'Gaming', 'News', 'Sports', 'Learning', 'Fashion', 'Podcasts'].map((cat, i) => (
              <div key={cat} style={{ background: '#f9f9f9', border: '1px solid #ddd', borderRadius: 4, overflow: 'hidden', cursor: 'default' }}>
                <div style={{ height: 80, background: ['#ff0000','#282828','#065fd4','#606060'][i % 4], display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 24 }}>
                  {['🔥','🎵','🎮','📰','⚽','📚','👗','🎙'][i]}
                </div>
                <div style={{ padding: '6px 8px', fontSize: 12, fontWeight: 'bold' }}>{cat}</div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    'mail.google.com': {
      title: 'Gmail - Inbox',
      body: (
        <div style={{ display: 'flex', height: '100%', fontFamily: 'Arial, sans-serif' }}>
          <div style={{ width: 200, padding: 12, borderRight: '1px solid #e0e0e0' }}>
            <button style={{ background: G_BLUE, color: '#fff', border: 'none', borderRadius: 20, padding: '8px 20px', fontSize: 13, cursor: 'default', marginBottom: 16 }}>+ Compose</button>
            {['Inbox (3)', 'Starred', 'Sent Mail', 'Drafts', 'All Mail', 'Spam', 'Trash'].map(l => (
              <div key={l} style={{ padding: '4px 8px', fontSize: 13, cursor: 'default', color: l.startsWith('Inbox') ? '#000' : '#444', fontWeight: l.startsWith('Inbox') ? 'bold' : 'normal' }}>{l}</div>
            ))}
          </div>
          <div style={{ flex: 1, padding: 12 }}>
            {[
              { from: 'Google Team', subject: 'Welcome to Gmail!', date: 'Jan 1' },
              { from: 'no-reply@microsoft.com', subject: 'Your Windows XP license', date: 'Dec 25' },
              { from: 'clippy@microsoft.com', subject: 'It looks like you need help', date: 'Dec 24' },
            ].map((m, i) => (
              <div key={i} style={{ display: 'flex', gap: 16, padding: '8px 4px', borderBottom: '1px solid #f0f0f0', fontSize: 13, fontWeight: i === 0 ? 'bold' : 'normal', cursor: 'default' }}>
                <span style={{ width: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.from}</span>
                <span style={{ flex: 1 }}>{m.subject}</span>
                <span style={{ color: '#666' }}>{m.date}</span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
  }

  const site = siteContent[hostname]
  if (site) {
    return (
      <div style={{ minHeight: '100%', fontFamily: 'Arial, sans-serif' }}>
        <div style={{ padding: '8px 16px', borderBottom: '1px solid #e0e0e0', fontSize: 13, color: '#666' }}>
          {site.title}
        </div>
        {site.body}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 80, fontFamily: 'Arial, sans-serif' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🌐</div>
      <div style={{ fontSize: 24, color: '#333', marginBottom: 8 }}>{hostname}</div>
      <div style={{ fontSize: 14, color: '#666', marginBottom: 24, textAlign: 'center', maxWidth: 400 }}>
        This page can't be displayed in Re:OS Internet Explorer.<br />
        The connection was not established.
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => onNavigate('https://www.google.com/')} style={{ padding: '6px 14px', background: '#4285f4', color: '#fff', border: 'none', borderRadius: 2, fontSize: 13, cursor: 'default' }}>Go to Google</button>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Chrome banner
// ─────────────────────────────────────────────────────────────────────────────
function ChromeBanner({ onDismiss }: { onDismiss(): void }) {
  return (
    <div style={{
      position: 'absolute', top: 12, right: 16, width: 220, background: '#fff',
      border: '1px solid #ccc', borderRadius: 2, padding: '10px 12px',
      boxShadow: '0 2px 6px rgba(0,0,0,0.15)', zIndex: 10, fontSize: 12,
    }}>
      <button onClick={onDismiss} style={{ position: 'absolute', top: 4, right: 6, background: 'none', border: 'none', fontSize: 14, cursor: 'default', color: '#888' }}>✕</button>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <ChromeIcon size={36} />
        <span style={{ fontSize: 12, color: '#333', lineHeight: 1.4 }}>A faster way to browse the web</span>
      </div>
      <button style={{ width: '100%', padding: '6px 0', background: '#4285f4', border: 'none', borderRadius: 2, color: '#fff', fontSize: 12, fontWeight: 'bold', cursor: 'default' }}>
        Install Google Chrome
      </button>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared small components
// ─────────────────────────────────────────────────────────────────────────────
function SearchBtn({ label, onClick }: { label: string; onClick(): void }) {
  const [hover, setHover] = useState(false)
  return (
    <button onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{
      padding: '4px 14px', fontSize: 13,
      background: hover ? '#f8f8f8' : '#f1f1f1',
      border: `1px solid ${hover ? '#c6c6c6' : '#d9d9d9'}`,
      borderRadius: 2, cursor: 'default', color: '#222',
      fontFamily: 'Arial, sans-serif',
      boxShadow: hover ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
    }}>{label}</button>
  )
}

function GoogleLogo({ small = false }: { small?: boolean }) {
  const s = small ? 0.4 : 1
  return (
    <svg width={272 * s} height={92 * s} viewBox="0 0 272 92" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="78" style={{ fontFamily: 'Arial, sans-serif', fontSize: 80, fontWeight: 'bold' }}>
        <tspan fill={G_BLUE}>G</tspan><tspan fill={G_RED}>o</tspan><tspan fill={G_YELLOW}>o</tspan>
        <tspan fill={G_BLUE}>g</tspan><tspan fill={G_GREEN}>l</tspan><tspan fill={G_RED}>e</tspan>
      </text>
    </svg>
  )
}

function ChromeIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="24" r="20" fill="#fff"/>
      <path d="M24 4A20 20 0 0 1 44 24" stroke="#ea4335" strokeWidth="8" fill="none"/>
      <path d="M44 24A20 20 0 0 1 24 44" stroke="#34a853" strokeWidth="8" fill="none"/>
      <path d="M24 44A20 20 0 0 1 4 24" stroke="#4285f4" strokeWidth="8" fill="none"/>
      <path d="M4 24A20 20 0 0 1 24 4"  stroke="#fbbc04" strokeWidth="8" fill="none"/>
      <circle cx="24" cy="24" r="10" fill="#fff"/>
      <circle cx="24" cy="24" r="7"  fill="#4285f4"/>
    </svg>
  )
}
