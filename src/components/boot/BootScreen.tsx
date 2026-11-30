import { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'

interface BootScreenProps {
  onComplete: () => void
}

export default function BootScreen({ onComplete }: BootScreenProps) {
  const [phase, setPhase] = useState<'boot' | 'fadeout'>('boot')

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('fadeout'), 5000)
    const t2 = setTimeout(() => onComplete(), 5800)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [onComplete])

  return (
    <motion.div
      key="boot"
      initial={{ opacity: 0 }}
      animate={{ opacity: phase === 'boot' ? 1 : 0 }}
      transition={{ duration: phase === 'boot' ? 0.5 : 0.8 }}
      style={{
        position: 'fixed', inset: 0,
        background: '#000',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* ── Logo + text, centered slightly above mid ── */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        marginTop: -60,
      }}>
        {/* Static XP logo image */}
        <img
          src="/favicon.png"
          alt="Windows XP"
          width={160}
          height={160}
          draggable={false}
          style={{ imageRendering: 'auto' }}
        />

        {/* Text block */}
        <div style={{ marginTop: 16, textAlign: 'left', lineHeight: 1 }}>
          {/* "Microsoft®" */}
          <div style={{
            color: '#fff',
            fontSize: 13,
            fontFamily: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif',
            fontWeight: 'normal',
            letterSpacing: '0.03em',
            marginBottom: 0,
            paddingLeft: 2,
          }}>
            Microsoft<sup style={{ fontSize: 8, verticalAlign: 'super' }}>®</sup>
          </div>

          {/* "Windows xp™" on one line */}
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span style={{
              color: '#fff',
              fontSize: 68,
              fontFamily: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif',
              fontStyle: 'italic',
              fontWeight: 'bold',
              letterSpacing: '-0.02em',
              lineHeight: 0.95,
            }}>
              Windows
            </span>
            <span style={{
              color: '#f07010',
              fontSize: 40,
              fontFamily: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif',
              fontStyle: 'italic',
              fontWeight: 'bold',
              marginLeft: 6,
              lineHeight: 0.95,
            }}>
              xp
              <sup style={{ fontSize: 12, verticalAlign: 'super', color: '#f07010' }}>™</sup>
            </span>
          </div>
        </div>
      </div>

      {/* ── Progress bar — fixed ~65% down ── */}
      <div style={{ position: 'absolute', top: '67%', left: '50%', transform: 'translateX(-50%)' }}>
        <XPProgressBar />
      </div>

      {/* ── Bottom-left copyright ── */}
      <div style={{
        position: 'absolute', bottom: 20, left: 28,
        color: 'rgba(255,255,255,0.72)',
        fontSize: 11,
        fontFamily: 'Arial, sans-serif',
      }}>
        Copyright © Microsoft Corporation
      </div>

      {/* ── Bottom-right Microsoft wordmark ── */}
      <div style={{
        position: 'absolute', bottom: 18, right: 28,
        color: '#fff',
        fontSize: 15,
        fontFamily: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif',
        fontStyle: 'italic',
        fontWeight: 'bold',
      }}>
        Microsoft
      </div>
    </motion.div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// XP progress bar — 3 blue blocks sliding left-to-right inside a rounded rect
// ─────────────────────────────────────────────────────────────────────────────
function XPProgressBar() {
  const [offset, setOffset] = useState(0)
  const rafRef   = useRef<number | null>(null)
  const startRef = useRef<number | null>(null)

  const TRACK_W = 178
  const BLOCK_W = 14
  const BLOCK_H = 10
  const GAP     = 5
  const GROUP_W = 3 * BLOCK_W + 2 * GAP  // 52px

  useEffect(() => {
    const animate = (ts: number) => {
      if (startRef.current === null) startRef.current = ts
      const elapsed = ts - startRef.current
      const cycle   = 1100  // ms per full pass
      const travel  = TRACK_W + GROUP_W
      const pos     = ((elapsed % cycle) / cycle) * travel - GROUP_W
      setOffset(pos)
      rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current) }
  }, [])

  return (
    <div style={{
      width: 182,
      height: 16,
      border: '1px solid rgba(255,255,255,0.5)',
      borderRadius: 8,
      overflow: 'hidden',
      position: 'relative',
      background: 'transparent',
      boxSizing: 'border-box',
    }}>
      {/* inner clip area */}
      <div style={{ position: 'absolute', inset: 2, overflow: 'hidden', borderRadius: 5 }}>
        {[0, 1, 2].map(i => (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: '50%',
              transform: 'translateY(-50%)',
              left: offset + i * (BLOCK_W + GAP),
              width: BLOCK_W,
              height: BLOCK_H,
              borderRadius: 2,
              background: 'linear-gradient(to bottom, #7898e0 0%, #3858c0 50%, #2040a8 100%)',
              boxShadow: '0 0 4px rgba(60,100,220,0.7)',
            }}
          />
        ))}
      </div>
    </div>
  )
}
