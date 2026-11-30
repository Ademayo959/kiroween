import { useState, useRef } from 'react'

const HOME = 'https://www.bing.com'

export default function InternetExplorerApp() {
  const [addressBar, setAddressBar] = useState(HOME)
  const [src, setSrc] = useState(HOME)
  const [loading, setLoading] = useState(true)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  function navigate(url: string) {
    let target = url.trim()
    if (!target) return
    if (!/^https?:\/\//i.test(target)) {
      target = 'https://' + target
    }
    setAddressBar(target)
    setSrc(target)
    setLoading(true)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') navigate(addressBar)
  }

  function handleBack() {
    iframeRef.current?.contentWindow?.history.back()
  }

  function handleForward() {
    iframeRef.current?.contentWindow?.history.forward()
  }

  function handleRefresh() {
    setSrc('')
    setTimeout(() => setSrc(addressBar), 0)
    setLoading(true)
  }

  function handleHome() {
    navigate(HOME)
  }

  return (
    <div className="flex flex-col h-full w-full overflow-hidden" style={{ background: '#ECE9D8' }}>
      {/* Toolbar */}
      <div
        className="flex items-center gap-1 px-2 py-1 shrink-0"
        style={{
          background: 'linear-gradient(to bottom, #EAE8D9 0%, #D4D0C8 100%)',
          borderBottom: '1px solid #ACA899',
        }}
      >
        {/* Nav buttons */}
        {[
          { label: '◀', title: 'Back', onClick: handleBack },
          { label: '▶', title: 'Forward', onClick: handleForward },
          { label: '✕', title: 'Stop', onClick: () => setLoading(false) },
          { label: '↻', title: 'Refresh', onClick: handleRefresh },
          { label: '⌂', title: 'Home', onClick: handleHome },
        ].map(({ label, title, onClick }) => (
          <button
            key={title}
            title={title}
            onClick={onClick}
            className="text-sm font-bold px-2 py-0.5 select-none"
            style={{
              background: 'linear-gradient(to bottom, #FDFCFB 0%, #DDD9CE 100%)',
              border: '1px solid #ACA899',
              borderRadius: 2,
              cursor: 'pointer',
              minWidth: 26,
            }}
          >
            {label}
          </button>
        ))}

        {/* Address bar */}
        <span className="text-xs ml-2 mr-1 select-none" style={{ color: '#444' }}>Address:</span>
        <input
          type="text"
          value={addressBar}
          onChange={(e) => setAddressBar(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 text-xs px-1 py-0.5"
          style={{
            border: '1px solid #7B9EBD',
            background: '#FFFFFF',
            outline: 'none',
            fontFamily: 'Arial, sans-serif',
          }}
          spellCheck={false}
        />
        <button
          onClick={() => navigate(addressBar)}
          className="text-xs px-2 py-0.5 ml-1 select-none"
          style={{
            background: 'linear-gradient(to bottom, #FDFCFB 0%, #DDD9CE 100%)',
            border: '1px solid #ACA899',
            borderRadius: 2,
            cursor: 'pointer',
          }}
        >
          Go
        </button>
      </div>

      {/* Loading bar */}
      {loading && (
        <div style={{ height: 2, background: '#3160C8', animation: 'ie-loading 1.2s linear infinite' }} />
      )}

      {/* iframe */}
      <iframe
        ref={iframeRef}
        src={src}
        title="Internet Explorer"
        className="flex-1 w-full"
        style={{ border: 'none' }}
        onLoad={() => setLoading(false)}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
      />

      {/* Status bar */}
      <div
        className="shrink-0 px-2 text-xs select-none"
        style={{
          background: '#D4D0C8',
          borderTop: '1px solid #ACA899',
          color: '#333',
          lineHeight: '18px',
        }}
      >
        {loading ? 'Loading...' : 'Done'}
      </div>

      <style>{`
        @keyframes ie-loading {
          0%   { transform: scaleX(0); transform-origin: left; }
          50%  { transform: scaleX(1); transform-origin: left; }
          51%  { transform: scaleX(1); transform-origin: right; }
          100% { transform: scaleX(0); transform-origin: right; }
        }
      `}</style>
    </div>
  )
}
