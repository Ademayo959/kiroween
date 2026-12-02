import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'

interface Track {
  title: string
  artist: string
  duration: string
  url?: string
}

const PLAYLIST: Track[] = [
  { title: 'Bliss (Theme)', artist: 'Re:OS Soundtrack', duration: '3:42' },
  { title: 'Chasing Cars', artist: 'Snow Patrol', duration: '4:27' },
  { title: 'Numb', artist: 'Linkin Park', duration: '3:05' },
  { title: 'In The End', artist: 'Linkin Park', duration: '3:36' },
  { title: 'Somewhere I Belong', artist: 'Linkin Park', duration: '3:33' },
  { title: 'Mr. Brightside', artist: 'The Killers', duration: '3:42' },
  { title: 'Take Me Out', artist: 'Franz Ferdinand', duration: '3:57' },
  { title: 'Float On', artist: 'Modest Mouse', duration: '3:28' },
  { title: 'Seven Nation Army', artist: 'The White Stripes', duration: '3:51' },
  { title: 'Are You Gonna Be My Girl', artist: 'Jet', duration: '3:33' },
]

function EqBar({ height, delay }: { height: number; delay: number }) {
  return (
    <motion.div
      className="w-[3px] rounded-sm"
      style={{ background: 'linear-gradient(180deg, #60FF60 0%, #20C020 60%, #008000 100%)' }}
      animate={{ height: [height * 0.3, height, height * 0.5, height * 0.8, height * 0.2, height] }}
      transition={{ duration: 1.4, repeat: Infinity, delay, ease: 'easeInOut' }}
    />
  )
}

export default function WinampApp() {
  const [playing, setPlaying] = useState(false)
  const [currentTrack, setCurrentTrack] = useState(0)
  const [progress, setProgress] = useState(0)
  const [volume, setVolume] = useState(75)
  const [showPlaylist, setShowPlaylist] = useState(true)
  const [elapsed, setElapsed] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const track = PLAYLIST[currentTrack]

  // Simulate playback progress
  useEffect(() => {
    if (playing) {
      intervalRef.current = setInterval(() => {
        setElapsed((e) => {
          const max = 240
          if (e >= max) { setPlaying(false); return 0 }
          setProgress(((e + 1) / max) * 100)
          return e + 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [playing])

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  const prev = () => { setCurrentTrack((t) => (t - 1 + PLAYLIST.length) % PLAYLIST.length); setElapsed(0); setProgress(0) }
  const next = () => { setCurrentTrack((t) => (t + 1) % PLAYLIST.length); setElapsed(0); setProgress(0) }
  const stop = () => { setPlaying(false); setElapsed(0); setProgress(0) }

  const ctrlBtn = (label: string, onClick: () => void, wide = false) => (
    <button
      onClick={onClick}
      className="flex items-center justify-center text-[9px] font-bold active:brightness-75 select-none"
      style={{
        width: wide ? 36 : 22,
        height: 18,
        background: 'linear-gradient(180deg, #4A4A4A 0%, #2A2A2A 100%)',
        border: '1px solid #666',
        borderRadius: 2,
        color: '#C8C8C8',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15)',
        cursor: 'pointer',
        fontFamily: 'Tahoma, sans-serif',
      }}
    >
      {label}
    </button>
  )

  return (
    <div className="flex flex-col h-full select-none" style={{ background: '#1A1A1A', fontFamily: 'Tahoma, sans-serif' }}>

      {/* ── Main player panel ── */}
      <div style={{ background: 'linear-gradient(180deg, #2A2A2A, #1A1A1A)', padding: '6px 6px 4px' }}>

        {/* Track display */}
        <div
          className="mb-2 px-2 py-1 overflow-hidden relative"
          style={{ background: '#000000', border: '1px solid #333', borderRadius: 2, height: 28 }}
        >
          <motion.div
            className="whitespace-nowrap text-[11px] font-bold absolute"
            style={{ color: '#20E820', fontFamily: 'monospace', top: 7 }}
            animate={{ x: ['100%', '-100%'] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          >
            {currentTrack + 1}. {track.artist} — {track.title}
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
          </motion.div>
        </div>

        {/* Time display + EQ bars */}
        <div className="flex items-end justify-between mb-2">
          <div style={{ background: '#000', border: '1px solid #333', borderRadius: 2, padding: '2px 6px' }}>
            <span className="font-mono text-[14px] font-bold" style={{ color: '#20E820', letterSpacing: 2 }}>
              {formatTime(elapsed)}
            </span>
          </div>

          {/* EQ visualiser */}
          <div className="flex items-end gap-[2px]" style={{ height: 24 }}>
            {playing
              ? [16, 20, 14, 22, 18, 12, 20, 16, 24, 14].map((h, i) => (
                  <EqBar key={i} height={h} delay={i * 0.08} />
                ))
              : Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="w-[3px] rounded-sm" style={{ height: 3, background: '#20C020' }} />
                ))
            }
          </div>

          <div style={{ background: '#000', border: '1px solid #333', borderRadius: 2, padding: '2px 6px' }}>
            <span className="font-mono text-[11px]" style={{ color: '#20E820' }}>
              {track.duration}
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div
          className="mb-2 cursor-pointer"
          style={{ background: '#000', border: '1px solid #444', borderRadius: 2, height: 8, position: 'relative' }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const pct = (e.clientX - rect.left) / rect.width
            setElapsed(Math.floor(pct * 240))
            setProgress(pct * 100)
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #20C020, #60FF60)',
              borderRadius: 2,
              transition: 'width 0.5s linear',
            }}
          />
          {/* Seek handle */}
          <div
            style={{
              position: 'absolute',
              top: -1,
              left: `calc(${progress}% - 4px)`,
              width: 8,
              height: 10,
              background: '#E8E820',
              borderRadius: 1,
            }}
          />
        </div>

        {/* Volume + Balance */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[9px]" style={{ color: '#888', width: 32 }}>VOL</span>
          <input
            type="range" min={0} max={100} value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1 h-[6px] cursor-pointer"
            style={{ accentColor: '#20C020' }}
          />
          <span className="text-[9px] font-mono" style={{ color: '#20E820', width: 28 }}>{volume}%</span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1">
          {ctrlBtn('|◀◀', prev)}
          {ctrlBtn('▶', () => setPlaying(true))}
          {ctrlBtn('⏸', () => setPlaying((p) => !p))}
          {ctrlBtn('■', stop)}
          {ctrlBtn('▶▶|', next)}
          <div className="flex-1" />
          {ctrlBtn(showPlaylist ? 'PL ▾' : 'PL ▸', () => setShowPlaylist((v) => !v), true)}
        </div>
      </div>

      {/* ── Playlist ── */}
      {showPlaylist && (
        <div className="flex-1 overflow-hidden flex flex-col" style={{ borderTop: '1px solid #333' }}>
          <div
            className="flex items-center justify-between px-2 py-1 flex-shrink-0"
            style={{ background: '#222', borderBottom: '1px solid #333' }}
          >
            <span className="text-[10px] font-bold" style={{ color: '#E8A020' }}>PLAYLIST EDITOR</span>
            <span className="text-[9px]" style={{ color: '#666' }}>{PLAYLIST.length} tracks</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {PLAYLIST.map((t, i) => (
              <div
                key={i}
                className="flex items-center px-2 py-[3px] cursor-pointer"
                style={{
                  background: i === currentTrack ? '#1A3A6A' : i % 2 === 0 ? '#1A1A1A' : '#202020',
                  borderBottom: '1px solid #2A2A2A',
                }}
                onDoubleClick={() => { setCurrentTrack(i); setElapsed(0); setProgress(0); setPlaying(true) }}
                onClick={() => setCurrentTrack(i)}
              >
                <span className="text-[9px] mr-2 font-mono" style={{ color: '#555', width: 14 }}>{i + 1}.</span>
                <span className="flex-1 text-[10px] truncate" style={{ color: i === currentTrack ? '#6ABAFF' : '#C0C0C0' }}>
                  {t.artist} — {t.title}
                </span>
                <span className="text-[9px] font-mono" style={{ color: '#666' }}>{t.duration}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
