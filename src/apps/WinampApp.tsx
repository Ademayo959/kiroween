import { useRef, useState } from 'react'

type Track = { name: string; url: string; duration: number }
const fmt = (seconds: number) => `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.floor(Math.max(0, seconds) % 60)).padStart(2, '0')}`

export default function WinampApp() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [tracks, setTracks] = useState<Track[]>([])
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(72)
  const [muted, setMuted] = useState(false)
  const [showPlaylist, setShowPlaylist] = useState(true)
  const [showEq, setShowEq] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const active = tracks[index]

  const selectTrack = (next: number, autoplay = true) => {
    if (!tracks.length) return
    const bounded = (next + tracks.length) % tracks.length
    setIndex(bounded); setElapsed(0); setPlaying(autoplay)
  }
  const play = () => { if (!active) { fileRef.current?.click(); return } setPlaying(true); void audioRef.current?.play() }
  const pause = () => { setPlaying(false); audioRef.current?.pause() }
  const stop = () => { setPlaying(false); audioRef.current?.pause(); if (audioRef.current) audioRef.current.currentTime = 0; setElapsed(0) }
  const addFiles = (files: FileList | null) => {
    if (!files?.length) return
    const additions = Array.from(files).filter((file) => file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name)).map((file) => ({ name: file.name, url: URL.createObjectURL(file), duration: 0 }))
    if (!additions.length) return
    const start = tracks.length
    setTracks((old) => [...old, ...additions])
    if (!active) { setIndex(start); setElapsed(0); setPlaying(true) }
  }
  const seek = (percent: number) => { const at = Math.max(0, Math.min(100, percent)) * duration / 100; if (audioRef.current) audioRef.current.currentTime = at; setElapsed(at) }

  const button = (label: string, action: () => void, title: string, width = 22) => <button title={title} aria-label={title} onClick={action} className="wa-button" style={{ width }}>{label}</button>

  return <div className="wa-shell" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files) }}>
    <audio ref={audioRef} src={active?.url} preload="metadata" onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)} onLoadedMetadata={(e) => { const length = e.currentTarget.duration || 0; setDuration(length); setTracks((old) => old.map((t,i) => i === index ? { ...t, duration: length } : t)); if (playing) void e.currentTarget.play() }} onEnded={() => {
      if (repeat) { if (audioRef.current) { audioRef.current.currentTime = 0; void audioRef.current.play() }; return }
      if (index < tracks.length - 1 || shuffle) selectTrack(shuffle ? Math.floor(Math.random() * tracks.length) : index + 1)
      else { setPlaying(false); setElapsed(duration) }
    }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    <input ref={fileRef} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.currentTarget.value = '' }} />

    {/* Winamp 2.x main module */}
    <div className="wa-main">
      <div className="wa-title"><img src="/icons/winamp.png" alt="" /><span>WINAMP</span><span className="wa-version">2.91</span><span className="wa-title-spacer" />{button('—', () => setShowPlaylist(false), 'Minimize playlist')}{button('×', () => setShowPlaylist((v) => !v), 'Toggle playlist')}</div>
      <div className="wa-display-row">
        <div className="wa-time"><span className={playing ? 'wa-led on' : 'wa-led'}>▶</span>{fmt(elapsed)}</div>
        <div className="wa-track-screen"><div className="wa-trackline">{active ? `${String(index + 1).padStart(2, '0')}. ${active.name}` : 'Drag audio files here or click OPEN'}</div><div className="wa-info">{active ? (playing ? 'PLAYING' : 'PAUSED') : 'WINAMP 2.91'}</div></div>
        <div className="wa-stereo"><b>STEREO</b><span className={playing ? 'lit' : ''} /><span className={playing ? 'lit' : ''} /></div>
      </div>
      <div className="wa-spectrum" aria-label="Audio visualizer"><div className="wa-spectrum-bars" data-playing={playing}>{Array.from({ length: 20 }, (_, i) => <i key={i} style={{ '--n': i } as React.CSSProperties} />)}</div><div className="wa-visual-label">{playing ? 'SPECTRUM ANALYZER' : 'WINAMP'}</div><div className="wa-bitrate">{active ? '128' : '---'}<small>kbps</small></div></div>
      <div className="wa-seek-row"><span>{fmt(elapsed)}</span><input aria-label="Track position" type="range" min="0" max="100" value={duration ? elapsed / duration * 100 : 0} onChange={(e) => seek(Number(e.target.value))} /><span>{active ? fmt(duration || active.duration) : '0:00'}</span></div>
      <div className="wa-control-row">
        <div className="wa-transport">{button('◀', () => selectTrack(index - 1), 'Previous track')}{button(playing ? 'Ⅱ' : '▶', playing ? pause : play, playing ? 'Pause' : 'Play')}{button('■', stop, 'Stop')}{button('▶', () => selectTrack(index + 1), 'Next track')}{button('⏏', () => fileRef.current?.click(), 'Open audio files')}</div>
        <button className={`wa-toggle ${shuffle ? 'active' : ''}`} onClick={() => setShuffle((v) => !v)} title="Shuffle">SHF</button><button className={`wa-toggle ${repeat ? 'active' : ''}`} onClick={() => setRepeat((v) => !v)} title="Repeat">RPT</button>
      </div>
      <div className="wa-mix-row"><span>VOL</span><input aria-label="Volume" type="range" min="0" max="100" value={volume} onChange={(e) => { const value = Number(e.target.value); setVolume(value); if (audioRef.current) audioRef.current.volume = value / 100 }} /><button className={`wa-toggle ${muted ? 'active' : ''}`} onClick={() => { setMuted((v) => !v); if (audioRef.current) audioRef.current.muted = !muted }}>M</button><span>BAL</span><input aria-label="Balance" type="range" min="0" max="100" defaultValue="50" /><button className={`wa-toggle ${showEq ? 'active' : ''}`} onClick={() => setShowEq((v) => !v)}>EQ</button><button className={`wa-toggle ${showPlaylist ? 'active' : ''}`} onClick={() => setShowPlaylist((v) => !v)}>PL</button></div>
    </div>

    {showEq && <div className="wa-eq"><div className="wa-subtitle">EQUALIZER <button onClick={() => setShowEq(false)}>×</button></div><div className="wa-eq-controls"><label><input type="checkbox" defaultChecked /> ON</label><label>PRESETS <select defaultValue="Flat"><option>Flat</option><option>Rock</option><option>Pop</option><option>Jazz</option><option>Classical</option></select></label></div><div className="wa-eq-sliders">{['60','170','310','600','1K','3K','6K','12K','14K','16K'].map((freq) => <label key={freq}><input aria-label={`${freq} Hz`} type="range" min="0" max="100" defaultValue="50" /><span>{freq}</span></label>)}</div></div>}

    {showPlaylist && <div className="wa-playlist"><div className="wa-subtitle"><span>PLAYLIST EDITOR</span><span>{tracks.length} TRACK{tracks.length === 1 ? '' : 'S'}</span></div><div className="wa-track-list">{tracks.length ? tracks.map((track, i) => <button key={track.url} className={`wa-track ${i === index ? 'selected' : ''}`} onClick={() => selectTrack(i)} onDoubleClick={() => selectTrack(i)}><span>{String(i + 1).padStart(2, '0')}.</span><span className="name">{track.name}</span><span>{fmt(track.duration)}</span></button>) : <div className="wa-empty">No files loaded<br />Click OPEN or drop audio files into Winamp</div>}</div><div className="wa-playlist-tools">{button('ADD', () => fileRef.current?.click(), 'Add audio files', 34)}{button('REM', () => { if (tracks.length) { const next = tracks.filter((_, i) => i !== index); setTracks(next); setIndex(Math.min(index, next.length - 1)); setPlaying(false) } }, 'Remove selected track', 34)}{button('CLR', () => { setTracks([]); setIndex(0); stop() }, 'Clear playlist', 34)}<span />{button('↑', () => setTracks((t) => { if (index <= 0) return t; const n = [...t]; [n[index - 1], n[index]] = [n[index], n[index - 1]]; setIndex(index - 1); return n }), 'Move track up')}{button('↓', () => setTracks((t) => { if (index >= t.length - 1) return t; const n = [...t]; [n[index + 1], n[index]] = [n[index], n[index + 1]]; setIndex(index + 1); return n }), 'Move track down')}</div></div>}
    <style>{`
      .wa-shell{height:100%;overflow:auto;background:#252525;padding:4px;box-sizing:border-box;color:#c5c5c5;font:10px Arial,sans-serif;user-select:none}
      .wa-main,.wa-eq,.wa-playlist{width:100%;box-sizing:border-box;background:linear-gradient(110deg,#626262,#393939 28%,#505050 50%,#303030);border:1px solid #858585;box-shadow:inset 1px 1px #b0b0b0,inset -1px -1px #171717;padding:3px}
      .wa-title{height:17px;display:flex;align-items:center;gap:4px;padding:0 3px;background:linear-gradient(#525252,#303030);border:1px solid #222;color:#eee;font-weight:bold;font-size:10px;letter-spacing:1px;text-shadow:1px 1px #000}.wa-title img{width:13px;height:13px;object-fit:contain}.wa-version{font-size:8px;color:#aaa;letter-spacing:0}.wa-title-spacer{flex:1}.wa-title .wa-button{width:14px!important;height:13px;font-size:10px}
      .wa-button{height:17px;border:1px solid #111;border-radius:2px;background:linear-gradient(135deg,#9a9a9a,#5f5f5f 40%,#353535 72%,#747474);box-shadow:inset 1px 1px #bdbdbd,inset -1px -1px #202020;color:#111;font:bold 10px Arial;line-height:12px;padding:0;cursor:pointer;text-shadow:0 1px #aaa}.wa-button:active{background:linear-gradient(#444,#777);box-shadow:inset 1px 1px #222;color:#ddd}
      .wa-display-row{display:flex;align-items:stretch;gap:5px;height:35px;padding:5px 2px 3px}.wa-time{width:78px;background:#080b05;border:1px solid #171b12;color:#8cff22;font:24px/31px 'Courier New',monospace;letter-spacing:-2px;text-shadow:0 0 4px #6f0;display:flex;align-items:center}.wa-led{font:9px Arial;color:#333;margin:0 4px}.wa-led.on{color:#80f523;text-shadow:0 0 5px #7f0}.wa-track-screen{flex:1;min-width:0;background:#090c06;border:1px solid #161a11;padding:3px 4px;color:#a0ef46;overflow:hidden;font:9px 'Courier New',monospace}.wa-trackline{white-space:nowrap;overflow:hidden;text-overflow:clip}.wa-info{color:#4c8732;font-size:8px;margin-top:3px}.wa-stereo{width:39px;display:flex;align-items:center;justify-content:center;gap:2px;flex-wrap:wrap;font-size:7px;color:#777}.wa-stereo b{width:100%;text-align:center}.wa-stereo span{width:12px;height:5px;background:#262626;border:1px solid #555}.wa-stereo .lit{background:#42c61c;box-shadow:0 0 4px #4f3}
      .wa-spectrum{height:30px;position:relative;margin:0 2px;background:#090b08;border:1px solid #191d15;overflow:hidden}.wa-spectrum-bars{height:22px;display:flex;align-items:end;gap:2px;padding:0 4px}.wa-spectrum-bars i{display:block;width:4px;height:3px;background:linear-gradient(to top,#1d680c,#59ef26);box-shadow:0 0 2px #3f2}.wa-spectrum-bars[data-playing=true] i{animation:wa-bars .45s ease-in-out infinite alternate;animation-delay:calc(var(--n)*-37ms)}@keyframes wa-bars{from{height:3px}to{height:calc(5px + (var(--n)%5)*3px)}}.wa-visual-label{position:absolute;bottom:1px;left:5px;color:#579b2f;font:7px 'Courier New'}.wa-bitrate{position:absolute;right:4px;top:2px;color:#67b53a;font:10px 'Courier New'}.wa-bitrate small{font-size:6px}
      .wa-seek-row,.wa-mix-row{height:18px;display:flex;align-items:center;gap:5px;padding:0 3px;color:#111;font-size:8px}.wa-seek-row span{color:#b5b5b5;font:9px 'Courier New';width:27px}.wa-seek-row input{flex:1}.wa-seek-row input,.wa-mix-row input{height:9px;accent-color:#6ec836}.wa-control-row{height:25px;display:flex;align-items:center;gap:3px;padding:0 2px}.wa-transport{display:flex;gap:2px}.wa-transport .wa-button{height:19px;width:23px!important}.wa-transport .wa-button:nth-child(2){width:27px!important}.wa-toggle{border:1px solid #222;border-radius:2px;background:linear-gradient(#777,#393939);color:#aaa;font:bold 8px Arial;padding:2px 3px;height:15px;cursor:pointer}.wa-toggle.active{color:#d9ff86;text-shadow:0 0 3px #8f4;background:linear-gradient(#424d35,#252b20)}.wa-mix-row span{font:bold 8px Arial;color:#222}.wa-mix-row input{flex:1;min-width:20px}.wa-mix-row .wa-toggle{font-size:7px}
      .wa-subtitle{height:16px;display:flex;align-items:center;justify-content:space-between;padding:0 4px;background:#303030;color:#ddd;font:bold 9px Arial;letter-spacing:.6px;border:1px solid #1b1b1b}.wa-subtitle button{background:transparent;border:0;color:#ddd;cursor:pointer}.wa-playlist{margin-top:3px;padding:3px}.wa-track-list{height:122px;overflow:auto;background:#080b07;border:1px solid #111}.wa-track{width:100%;height:17px;display:flex;align-items:center;gap:5px;padding:0 4px;border:0;background:transparent;color:#b2cc83;font:10px 'Courier New';text-align:left;cursor:pointer}.wa-track:hover{background:#263322}.wa-track.selected{background:#263d68;color:#fff}.wa-track .name{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wa-empty{height:100%;display:grid;place-content:center;text-align:center;color:#637256;font:10px/16px 'Courier New'}.wa-playlist-tools{height:21px;display:flex;align-items:end;gap:3px}.wa-playlist-tools>span{flex:1}.wa-playlist-tools .wa-button{height:16px;font-size:8px}.wa-eq{margin-top:3px}.wa-eq-controls{height:24px;display:flex;align-items:center;justify-content:space-between;padding:0 4px;font-size:8px}.wa-eq-controls select{font-size:8px;background:#222;color:#ccc;border:1px solid #111}.wa-eq-sliders{display:flex;justify-content:space-around;height:76px;background:#12150f;border:1px solid #222;padding:4px}.wa-eq-sliders label{display:flex;flex-direction:column;align-items:center;justify-content:space-between;color:#aacc82;font:7px 'Courier New'}.wa-eq-sliders input{height:56px;writing-mode:vertical-lr;direction:rtl;accent-color:#b9cc78;width:12px}
    `}</style>
  </div>
}
