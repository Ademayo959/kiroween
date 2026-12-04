import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useMediaStore, VIDEO_MAP } from '../store/mediaStore'
import { useWindowStore } from '../store/windowStore'

// Colours taken from the Windows Media Player logo (windows-media-player.svg)
const RED = '#E72F00'
const GREEN = '#71A928'
const GREEN_LIGHT = '#A0EA50'
const BLUE = '#2E5BCC'
const BLUE_LIGHT = '#5CA7FF'
const YELLOW = '#E9D000'
const INK = '#2B2A29'
const TRIANGLE = '#42444C'

const SILVER_BAR = 'linear-gradient(#F6F6F7 0%, #DADCE0 45%, #B9BCC3 55%, #D6D8DC 100%)'
const SILVER_HEADER = 'linear-gradient(#F4F5F7 0%, #D4D4D4 55%, #B4B7BD 100%)'
const QUADRANT_STRIPE = `linear-gradient(90deg, ${RED} 0 25%, ${GREEN} 25% 50%, ${BLUE} 50% 75%, ${YELLOW} 75% 100%)`

interface Track { id: string; title: string }

const TRACKS: Track[] = [
  { id: 'rickroll', title: 'Never Gonna Give You Up' },
  { id: 'shuttle', title: 'Space Shuttle Launch' },
  { id: 'billgates', title: "Hello, I'm Bill Gates" },
]

type GlyphName = 'play' | 'pause' | 'stop' | 'prev' | 'next' | 'volume' | 'mute'

const GLYPHS: Record<GlyphName, ReactNode> = {
  play: <path d="M4.5 2.5 L13 8 L4.5 13.5 Z" />,
  pause: <><rect x="3.5" y="2.5" width="3.2" height="11" /><rect x="9.3" y="2.5" width="3.2" height="11" /></>,
  stop: <rect x="3.5" y="3.5" width="9" height="9" />,
  prev: <><rect x="2.5" y="2.5" width="2.2" height="11" /><path d="M13.5 2.5 L5.5 8 L13.5 13.5 Z" /></>,
  next: <><path d="M2.5 2.5 L10.5 8 L2.5 13.5 Z" /><rect x="11.3" y="2.5" width="2.2" height="11" /></>,
  volume: <>
    <path d="M1.5 6 H4.5 L8.5 2.5 V13.5 L4.5 10 H1.5 Z" />
    <path d="M10.5 5.5 Q12.5 8 10.5 10.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M12.3 3.6 Q15.3 8 12.3 12.4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </>,
  mute: <>
    <path d="M1.5 6 H4.5 L8.5 2.5 V13.5 L4.5 10 H1.5 Z" />
    <path d="M10.5 6 L14.5 10 M14.5 6 L10.5 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </>,
}

function Glyph({ name, size = 14 }: { name: GlyphName; size?: number }) {
  return <svg viewBox="0 0 16 16" width={size} height={size} fill="currentColor" aria-hidden="true">{GLYPHS[name]}</svg>
}

/** The Play/Pause button: the four-colour logo ring around a white centre. */
function LogoOrb({ playing, onClick, size = 46 }: { playing: boolean; onClick: () => void; size?: number }) {
  return (
    <button
      title={playing ? 'Pause' : 'Play'}
      aria-label={playing ? 'Pause' : 'Play'}
      onClick={onClick}
      className="flex-shrink-0 active:brightness-90"
      style={{
        position: 'relative', width: size, height: size, borderRadius: '50%', padding: 0, cursor: 'default',
        border: `1px solid ${INK}`,
        background: `radial-gradient(circle at 30% 22%, rgba(255,255,255,0.5), rgba(255,255,255,0) 55%), conic-gradient(from 0deg, ${GREEN} 0 25%, ${YELLOW} 25% 50%, ${BLUE} 50% 75%, ${RED} 75% 100%)`,
        boxShadow: 'inset 0 0 0 3px rgba(255,255,255,0.35), 0 2px 4px rgba(0,0,0,0.5)',
      }}
    >
      <span
        className="flex items-center justify-center"
        style={{
          position: 'absolute', inset: Math.round(size * 0.2), borderRadius: '50%', color: TRIANGLE,
          background: 'radial-gradient(circle at 35% 30%, #FFFFFF, #D4D4D4 70%, #9C9C9C)',
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.3)',
        }}
      >
        <Glyph name={playing ? 'pause' : 'play'} size={Math.round(size * 0.34)} />
      </span>
    </button>
  )
}

/** Small round silver control button, like the logo's rim. */
function SilverOrb({ name, title, onClick, size = 28 }: { name: GlyphName; title: string; onClick: () => void; size?: number }) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex items-center justify-center flex-shrink-0 active:brightness-90"
      style={{
        width: size, height: size, borderRadius: '50%', padding: 0, cursor: 'default', color: INK,
        background: 'radial-gradient(circle at 35% 28%, #FFFFFF 0%, #D4D4D4 45%, #9C9C9C 100%)',
        border: '1px solid #6E7077',
        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.9), 0 1px 2px rgba(0,0,0,0.45)',
      }}
    >
      <Glyph name={name} size={Math.round(size * 0.5)} />
    </button>
  )
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

const MENUS: Record<string, string[]> = {
  File: ['Open...', 'Exit'],
  View: ['Now Playing', 'Media Library', 'Full Screen'],
  Play: ['Play / Pause', 'Stop', 'Previous', 'Next'],
  Help: ['About Windows Media Player'],
}

const selectedRow: CSSProperties = { background: `linear-gradient(${BLUE_LIGHT}, ${BLUE})`, color: '#FFFFFF' }

export default function WindowsMediaPlayerApp() {
  const videoRef = useRef<HTMLVideoElement>(null)

  // A play request may already be waiting when this window opens (e.g. double-click in Explorer or Clippy)
  const [trackIdx, setTrackIdx] = useState(() => {
    const { currentVideoId, requestId } = useMediaStore.getState()
    const i = TRACKS.findIndex((t) => t.id === currentVideoId)
    return requestId > 0 && i >= 0 ? i : 0
  })
  const autoplay = useRef(useMediaStore.getState().requestId > 0)
  const lastRequest = useRef(useMediaStore.getState().requestId)
  const trackIdxRef = useRef(trackIdx)

  const [view, setView] = useState<'now' | 'library'>('now')
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [about, setAbout] = useState(false)

  const track = TRACKS[trackIdx]

  useEffect(() => { trackIdxRef.current = trackIdx }, [trackIdx])

  // React to play requests that arrive while the player is already open
  useEffect(() => {
    return useMediaStore.subscribe((state) => {
      if (state.requestId === lastRequest.current) return
      lastRequest.current = state.requestId
      const idx = TRACKS.findIndex((t) => t.id === state.currentVideoId)
      if (idx < 0) return
      setView('now')
      if (idx === trackIdxRef.current) {
        void videoRef.current?.play().catch(() => { /* blocked */ })
      } else {
        autoplay.current = true
        setTrackIdx(idx)
      }
    })
  }, [])

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.volume = volume
    v.muted = muted
  }, [volume, muted])

  const choose = (i: number) => {
    setView('now')
    autoplay.current = true
    if (i === trackIdx) {
      void videoRef.current?.play().catch(() => { /* blocked */ })
      autoplay.current = false
    } else {
      setTrackIdx(i)
    }
  }

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) void v.play().catch(() => { /* blocked */ })
    else v.pause()
  }

  const stop = () => {
    const v = videoRef.current
    if (!v) return
    v.pause()
    v.currentTime = 0
    setStarted(false)
    setElapsed(0)
  }

  const step = (delta: number) => choose((trackIdx + delta + TRACKS.length) % TRACKS.length)

  const fullScreen = () => { void videoRef.current?.requestFullscreen?.() }

  const runMenu = (menu: string, item: string) => {
    setOpenMenu(null)
    if (menu === 'File' && item === 'Open...') useWindowStore.getState().openWindow('my-documents')
    else if (menu === 'File' && item === 'Exit') {
      const win = useWindowStore.getState().windows.find((w) => w.appId === 'windows-media-player')
      if (win) useWindowStore.getState().closeWindow(win.id)
    }
    else if (item === 'Now Playing') setView('now')
    else if (item === 'Media Library') setView('library')
    else if (item === 'Full Screen') fullScreen()
    else if (item === 'Play / Pause') togglePlay()
    else if (item === 'Stop') stop()
    else if (item === 'Previous') step(-1)
    else if (item === 'Next') step(1)
    else if (menu === 'Help') setAbout(true)
  }

  const status = playing ? 'Playing' : started ? 'Paused' : 'Stopped'
  const statusColour = playing ? GREEN_LIGHT : started ? YELLOW : RED

  const tab = (id: 'now' | 'library', label: string, icon: string, accent: string) => (
    <button
      key={id}
      onClick={() => setView(id)}
      className="flex items-center gap-2 text-left text-[11px]"
      style={{
        padding: '9px 10px', color: '#F2F2F2', cursor: 'default',
        background: view === id ? 'linear-gradient(90deg, rgba(255,255,255,0.22), rgba(255,255,255,0.02))' : 'transparent',
        borderLeft: `4px solid ${view === id ? accent : 'transparent'}`,
      }}
    >
      <img src={icon} width={16} height={16} alt="" draggable={false} />
      {label}
    </button>
  )

  const headerCell = (label: string) => (
    <th key={label} className="text-left font-bold" style={{ padding: '5px 12px', background: SILVER_HEADER, color: INK, borderRight: '1px solid #9C9C9C' }}>{label}</th>
  )

  return (
    <div className="relative flex flex-col h-full select-none" style={{ background: '#23262B', fontFamily: 'Tahoma, sans-serif' }}>

      {/* Menu bar */}
      <div className="relative flex items-center flex-shrink-0 z-20" style={{ height: 22, padding: '0 4px', background: 'linear-gradient(#F7F7F8, #DADCE0)', borderBottom: '1px solid #9C9C9C' }} onMouseLeave={() => setOpenMenu(null)}>
        {Object.keys(MENUS).map((menu) => (
          <div key={menu} className="relative h-full">
            <button
              onClick={() => setOpenMenu(openMenu === menu ? null : menu)}
              className={`h-full text-[11px] ${openMenu === menu ? 'text-white' : 'hover:bg-[#2E5BCC] hover:text-white'}`}
              style={{ padding: '0 10px', cursor: 'default', background: openMenu === menu ? BLUE : undefined, color: openMenu === menu ? '#FFFFFF' : INK }}
            >{menu}</button>
            {openMenu === menu && (
              <div className="absolute left-0 top-full" style={{ minWidth: 178, padding: '3px 0', background: '#F4F4F5', border: '1px solid #7A7C82', boxShadow: '2px 2px 4px rgba(0,0,0,0.4)' }}>
                {MENUS[menu].map((item) => (
                  <button key={item} onClick={() => runMenu(menu, item)} className="block w-full text-left text-[11px] whitespace-nowrap hover:bg-[#2E5BCC] hover:text-white" style={{ padding: '4px 24px', cursor: 'default', color: INK }}>
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-1 min-h-0">

        {/* Features taskbar */}
        <div className="flex flex-col flex-shrink-0" style={{ width: 124, paddingTop: 8, background: 'linear-gradient(180deg, #4A4E57 0%, #2E3138 60%, #1F2227 100%)', borderRight: '1px solid #0E0F12' }}>
          {tab('now', 'Now Playing', '/icons/windows-media-player.svg', GREEN_LIGHT)}
          {tab('library', 'Media Library', '/icons/my-music.png', BLUE_LIGHT)}
          <button
            onClick={() => useWindowStore.getState().openWindow('internet-explorer')}
            className="flex items-center gap-2 text-left text-[11px]"
            style={{ padding: '9px 10px', color: '#F2F2F2', cursor: 'default', borderLeft: '4px solid transparent' }}
          >
            <img src="/icons/internet-explorer.png" width={16} height={16} alt="" draggable={false} />
            Media Guide
          </button>
          <div className="flex-1" />
          <div className="flex justify-center" style={{ padding: '12px 0' }}>
            <img src="/icons/windows-media-player.svg" width={58} height={58} alt="" draggable={false} style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.6))' }} />
          </div>
        </div>

        {/* Main area */}
        <div className="flex flex-col flex-1 min-w-0">
          <div className="flex items-center flex-shrink-0" style={{ height: 30, padding: '0 12px', gap: 10, background: SILVER_HEADER }}>
            <span className="text-[12px] font-bold" style={{ color: INK }}>{view === 'now' ? 'Now Playing' : 'Media Library'}</span>
            {view === 'now' && <span className="text-[11px] truncate" style={{ color: TRIANGLE }}>{track.title}</span>}
          </div>
          <div className="flex-shrink-0" style={{ height: 3, background: QUADRANT_STRIPE }} />

          {/* The video stays mounted so playback continues when switching views */}
          <div className="flex flex-1 min-h-0">
            <div className="relative flex-1 min-w-0" style={{ background: '#000000', display: view === 'now' ? 'block' : 'none' }}>
              <video
                ref={videoRef}
                src={VIDEO_MAP[track.id].url}
                className="absolute inset-0 w-full h-full"
                style={{ objectFit: 'contain' }}
                onCanPlay={() => {
                  // Start only when a play was requested; the flag is consumed here, once the video is ready
                  if (!autoplay.current) return
                  autoplay.current = false
                  void videoRef.current?.play().catch(() => { /* the browser blocked autoplay; the user can press Play */ })
                }}
                onClick={togglePlay}
                onDoubleClick={fullScreen}
                onPlay={() => { setPlaying(true); setStarted(true) }}
                onPause={() => setPlaying(false)}
                onLoadStart={() => { setStarted(false); setElapsed(0); setDuration(0) }}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
                onEnded={() => { if (trackIdx < TRACKS.length - 1) step(1); else stop() }}
              />
              {!started && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
                  style={{
                    background: `radial-gradient(circle at 0% 0%, rgba(231,47,0,0.38), transparent 45%), radial-gradient(circle at 100% 0%, rgba(113,169,40,0.38), transparent 45%), radial-gradient(circle at 0% 100%, rgba(46,91,204,0.45), transparent 45%), radial-gradient(circle at 100% 100%, rgba(233,208,0,0.32), transparent 45%), #15171B`,
                  }}
                >
                  <img src="/icons/windows-media-player.svg" width={104} height={104} alt="" draggable={false} style={{ filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.6))' }} />
                  <div className="text-[17px]" style={{ marginTop: 14, color: '#FFFFFF', textShadow: '1px 1px 2px #000' }}>Windows Media Player</div>
                  <div className="text-[11px]" style={{ marginTop: 4, color: '#C7C7C7' }}>Press Play to start {track.title}</div>
                </div>
              )}
            </div>

            {/* Playlist */}
            {view === 'now' && (
              <div className="flex flex-col flex-shrink-0" style={{ width: 190, background: '#25282D', borderLeft: '1px solid #0E0F12' }}>
                <div className="text-[11px] font-bold" style={{ padding: '7px 10px', color: INK, background: SILVER_HEADER, borderBottom: '1px solid #9C9C9C' }}>Playlist</div>
                <div className="flex-1 overflow-y-auto">
                  {TRACKS.map((t, i) => (
                    <button
                      key={t.id}
                      onClick={() => choose(i)}
                      className="flex w-full items-center gap-2 text-left text-[11px]"
                      style={{ padding: '7px 10px', cursor: 'default', borderBottom: '1px solid #33363C', color: '#D6D8DC', ...(i === trackIdx ? selectedRow : {}) }}
                    >
                      <span style={{ width: 12, opacity: 0.75 }}>{i + 1}</span>
                      <span className="truncate flex-1">{t.title}</span>
                      {i === trackIdx && playing && <span style={{ color: GREEN_LIGHT }}><Glyph name="play" size={10} /></span>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Library */}
            {view === 'library' && (
              <div className="flex-1 min-w-0 overflow-auto" style={{ background: '#25282D' }}>
                <table className="w-full text-[11px]" style={{ borderCollapse: 'collapse', color: '#E1E3E6' }}>
                  <thead><tr>{['Title', 'Type', 'Location'].map(headerCell)}</tr></thead>
                  <tbody>
                    {TRACKS.map((t, i) => (
                      <tr key={t.id} onDoubleClick={() => choose(i)} onClick={() => setTrackIdx(i)} style={{ cursor: 'default', background: i % 2 ? '#2B2E34' : 'transparent', ...(i === trackIdx ? selectedRow : {}) }}>
                        <td style={{ padding: '6px 12px' }}>{t.title}</td>
                        <td style={{ padding: '6px 12px' }}>MPEG-4 Video</td>
                        <td style={{ padding: '6px 12px' }}>My Videos</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="text-[11px]" style={{ padding: '10px 12px', color: '#9AA0A8' }}>Double-click an item to play it.</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Seek bar */}
      <div className="flex items-center flex-shrink-0" style={{ height: 22, padding: '0 12px', background: 'linear-gradient(#C9CCD2, #A9ADB5)', borderTop: '1px solid #EBEBEB' }}>
        <input
          type="range" min={0} max={1000} aria-label="Seek"
          value={duration > 0 ? Math.round((elapsed / duration) * 1000) : 0}
          disabled={duration === 0}
          onChange={(e) => { const v = videoRef.current; if (v && duration > 0) v.currentTime = (Number(e.target.value) / 1000) * duration }}
          className="w-full"
          style={{ accentColor: GREEN, height: 6 }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center flex-shrink-0" style={{ height: 58, padding: '0 14px', gap: 8, background: SILVER_BAR, borderTop: '1px solid #FFFFFF', borderBottom: '1px solid #8C8F96' }}>
        <SilverOrb name="stop" title="Stop" onClick={stop} />
        <SilverOrb name="prev" title="Previous" onClick={() => step(-1)} />
        <LogoOrb playing={playing} onClick={togglePlay} />
        <SilverOrb name="next" title="Next" onClick={() => step(1)} />

        <div className="text-[12px]" style={{ marginLeft: 10, padding: '4px 10px', minWidth: 104, textAlign: 'center', background: '#14171B', border: '1px solid #6E7077', boxShadow: 'inset 1px 1px 3px #000', color: GREEN_LIGHT, fontFamily: "'Lucida Console', monospace" }}>
          {formatTime(elapsed)} / {formatTime(duration)}
        </div>

        <div className="flex-1" />

        <SilverOrb name={muted || volume === 0 ? 'mute' : 'volume'} title={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted((m) => !m)} size={26} />
        <input
          type="range" min={0} max={1} step={0.01} aria-label="Volume"
          value={muted ? 0 : volume}
          onChange={(e) => { setVolume(Number(e.target.value)); setMuted(false) }}
          style={{ width: 80, accentColor: BLUE }}
        />
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-between flex-shrink-0 text-[10px]" style={{ height: 20, padding: '0 12px', background: '#1B1D21', color: '#B9BCC3' }}>
        <span className="flex items-center gap-2">
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: statusColour, boxShadow: `0 0 4px ${statusColour}` }} />
          {status}
        </span>
        <span className="truncate" style={{ marginLeft: 16 }}>{track.title}</span>
      </div>

      {about && (
        <div className="absolute inset-0 grid place-items-center z-30" style={{ background: 'rgba(0,0,0,0.45)' }} onClick={() => setAbout(false)}>
          <div className="text-[11px]" style={{ width: 300, padding: 14, background: '#ECE9D8', border: '1px solid #0A246A', boxShadow: '2px 3px 8px rgba(0,0,0,0.5)' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center" style={{ gap: 14 }}>
              <img src="/icons/windows-media-player.svg" width={56} height={56} alt="" />
              <div><b>Windows Media Player</b><br />Re:OS edition</div>
            </div>
            <div style={{ marginTop: 14, textAlign: 'right' }}>
              <button onClick={() => setAbout(false)} style={{ padding: '3px 22px', background: 'linear-gradient(#fff, #d4d0c8)', border: '1px solid #777' }}>OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
