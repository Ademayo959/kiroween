import { useRef, useState, useEffect } from 'react'
import { useMediaStore, VIDEO_MAP } from '../store/mediaStore'

const PLAYLIST = [
  { id: 'rickroll',  title: 'Rick Astley — Never Gonna Give You Up', duration: '3:33' },
  { id: 'shuttle',   title: 'Space Shuttle Launch',                  duration: '4:12' },
  { id: 'billgates', title: "Hello, I'm Bill Gates",                 duration: '2:48' },
]

export default function WindowsMediaPlayerApp() {
  const videoRef  = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying]       = useState(false)
  const [progress, setProgress]     = useState(0)
  const [duration, setDuration]     = useState(0)
  const [elapsed,  setElapsed]      = useState(0)
  const [volume,   setVolume]       = useState(0.8)
  const [muted,    setMuted]        = useState(false)
  const [fullArea, setFullArea]     = useState(false)
  const [trackIdx, setTrackIdx]     = useState(0)

  // Sync from media store (file explorer double-click)
  const { currentVideoId, playVideo } = useMediaStore()
  useEffect(() => {
    if (!currentVideoId) return
    const idx = PLAYLIST.findIndex((p) => p.id === currentVideoId)
    if (idx !== -1) { setTrackIdx(idx); setPlaying(true) }
  }, [currentVideoId])

  const current = PLAYLIST[trackIdx]
  const videoData = VIDEO_MAP[current.id]

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.src = videoData.url
    if (playing) v.play().catch(() => setPlaying(false))
    else v.pause()
  }, [trackIdx]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (playing) v.play().catch(() => setPlaying(false))
    else v.pause()
  }, [playing])

  useEffect(() => {
    if (videoRef.current) videoRef.current.volume = muted ? 0 : volume
  }, [volume, muted])

  const handleTimeUpdate = () => {
    const v = videoRef.current
    if (!v || !v.duration) return
    setElapsed(v.currentTime)
    setDuration(v.duration)
    setProgress((v.currentTime / v.duration) * 100)
  }

  const handleEnded = () => {
    setPlaying(false)
    setProgress(0)
    setElapsed(0)
  }

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current
    if (!v || !v.duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pct  = (e.clientX - rect.left) / rect.width
    v.currentTime = pct * v.duration
  }

  const prev = () => { setTrackIdx((i) => (i - 1 + PLAYLIST.length) % PLAYLIST.length); setPlaying(true) }
  const next = () => { setTrackIdx((i) => (i + 1) % PLAYLIST.length); setPlaying(true) }

  const fmt = (s: number) => {
    if (!s || isNaN(s)) return '0:00'
    const m = Math.floor(s / 60)
    const sc = Math.floor(s % 60)
    return `${m}:${sc.toString().padStart(2, '0')}`
  }

  const CtrlBtn = ({ children, onClick, active = false, title = '' }: { children: React.ReactNode; onClick: () => void; active?: boolean; title?: string }) => (
    <button onClick={onClick} title={title}
      className="flex items-center justify-center transition-all"
      style={{
        width: 28, height: 28, borderRadius: 4, border: 'none', cursor: 'pointer',
        background: active
          ? 'linear-gradient(180deg, #2060C0 0%, #1040A0 100%)'
          : 'linear-gradient(180deg, #3A3A4A 0%, #22222E 100%)',
        color: active ? '#80D0FF' : '#C0C8D8',
        boxShadow: active
          ? 'inset 0 1px 0 rgba(255,255,255,0.2), 0 0 6px rgba(40,120,255,0.4)'
          : 'inset 0 1px 0 rgba(255,255,255,0.1)',
        fontSize: 12,
      }}
    >{children}</button>
  )

  return (
    <div className="flex flex-col h-full select-none" style={{ background: '#1A1A28', fontFamily: 'Tahoma, sans-serif' }}>

      {/* ── Menu bar ── */}
      <div className="flex items-center h-[20px] px-2 gap-4 flex-shrink-0"
        style={{ background: '#141420', borderBottom: '1px solid #2A2A3A' }}>
        {['File', 'View', 'Play', 'Tools', 'Help'].map((m) => (
          <button key={m} className="text-[11px] transition-colors px-1"
            style={{ color: '#C0C8D8', background: 'transparent', border: 'none', cursor: 'default' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#316AC5'; e.currentTarget.style.color = '#fff' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#C0C8D8' }}
          >{m}</button>
        ))}
      </div>

      {/* ── Main area ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Video / visualiser panel */}
        <div className="flex-1 flex flex-col" style={{ background: '#0A0A14' }}>
          {/* Video */}
          <div
            className="flex-1 flex items-center justify-center relative cursor-pointer"
            style={{ background: '#000000' }}
            onClick={() => setFullArea((v) => !v)}
          >
            <video
              ref={videoRef}
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleEnded}
              onLoadedMetadata={() => setDuration(videoRef.current?.duration ?? 0)}
              className="max-w-full max-h-full"
              style={{ display: 'block' }}
            />
            {!playing && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="rounded-full flex items-center justify-center"
                  style={{ width: 60, height: 60, background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(4px)' }}>
                  <span style={{ color: 'white', fontSize: 24, marginLeft: 4 }}>▶</span>
                </div>
              </div>
            )}
          </div>

          {/* Now playing label */}
          <div className="flex items-center px-3 py-1 flex-shrink-0"
            style={{ background: '#141420', borderTop: '1px solid #2A2A3A' }}>
            <div className="flex-1 overflow-hidden">
              <div className="text-[11px] font-bold truncate" style={{ color: '#6ABAFF' }}>
                {current.title}
              </div>
              <div className="text-[10px]" style={{ color: '#6070A0' }}>
                {fmt(elapsed)} / {fmt(duration || 0)}
              </div>
            </div>
            <img src="/icons/windows-media-player.svg" width={24} height={24} alt="" />
          </div>
        </div>

        {/* Playlist panel */}
        <div className="flex flex-col flex-shrink-0 overflow-hidden"
          style={{ width: 200, borderLeft: '1px solid #2A2A3A', background: '#141420' }}>
          <div className="px-2 py-1 text-[10px] font-bold flex-shrink-0"
            style={{ color: '#6ABAFF', borderBottom: '1px solid #2A2A3A', background: '#0E0E1C' }}>
            Now Playing
          </div>
          <div className="flex-1 overflow-y-auto">
            {PLAYLIST.map((track, i) => (
              <div key={track.id}
                onDoubleClick={() => { setTrackIdx(i); setPlaying(true); playVideo(track.id, track.title) }}
                onClick={() => setTrackIdx(i)}
                className="flex items-center gap-2 px-2 py-2 cursor-pointer"
                style={{
                  background: i === trackIdx ? '#1A3060' : i % 2 === 0 ? '#141420' : '#181828',
                  borderBottom: '1px solid #1A1A2A',
                }}
              >
                <span style={{ color: i === trackIdx ? '#6ABAFF' : '#5060A0', fontSize: 10, width: 14 }}>{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] truncate" style={{ color: i === trackIdx ? '#A0D0FF' : '#8090C0' }}>
                    {track.title}
                  </div>
                  <div className="text-[9px]" style={{ color: '#4050A0' }}>{track.duration}</div>
                </div>
                {i === trackIdx && playing && (
                  <span style={{ color: '#6ABAFF', fontSize: 10 }}>♪</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Progress bar ── */}
      <div className="flex-shrink-0 px-3 py-1" style={{ background: '#141420' }}>
        <div
          className="relative h-[8px] rounded-sm cursor-pointer"
          style={{ background: '#0A0A18', border: '1px solid #2A2A4A' }}
          onClick={seek}
        >
          <div style={{
            height: '100%', width: `${progress}%`,
            background: 'linear-gradient(90deg, #1848C0, #60A0FF)',
            borderRadius: 2, transition: 'width 0.3s linear',
          }} />
          <div style={{
            position: 'absolute', top: -2,
            left: `calc(${progress}% - 5px)`,
            width: 10, height: 12, background: '#80C0FF', borderRadius: 2,
          }} />
        </div>
      </div>

      {/* ── Controls ── */}
      <div className="flex-shrink-0 px-3 pb-2 flex items-center gap-2"
        style={{ background: '#141420', borderTop: '1px solid #0A0A18' }}>
        <CtrlBtn onClick={prev} title="Previous">⏮</CtrlBtn>
        <CtrlBtn onClick={() => setPlaying((p) => !p)} active={playing} title={playing ? 'Pause' : 'Play'}>
          {playing ? '⏸' : '▶'}
        </CtrlBtn>
        <CtrlBtn onClick={() => { setPlaying(false); if (videoRef.current) { videoRef.current.currentTime = 0 }; setProgress(0); setElapsed(0) }} title="Stop">⏹</CtrlBtn>
        <CtrlBtn onClick={next} title="Next">⏭</CtrlBtn>

        <div className="flex-1" />

        {/* Volume */}
        <CtrlBtn onClick={() => setMuted((m) => !m)} title={muted ? 'Unmute' : 'Mute'}>
          {muted ? '🔇' : '🔊'}
        </CtrlBtn>
        <input type="range" min={0} max={1} step={0.01} value={muted ? 0 : volume}
          onChange={(e) => { setVolume(Number(e.target.value)); setMuted(false) }}
          className="w-20 h-[4px] cursor-pointer"
          style={{ accentColor: '#3060C0' }}
        />
      </div>
    </div>
  )
}
