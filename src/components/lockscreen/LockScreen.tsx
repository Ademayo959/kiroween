import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { useSystemStore } from '../../store/systemStore'

export default function LockScreen() {
  const setBootPhase = useSystemStore((s) => s.setBootPhase)
  const username     = useSystemStore((s) => s.username)
  const [hovered, setHovered]   = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Play the XP startup sound when the lock screen mounts
  useEffect(() => {
    const audio = new Audio('/windows-xp-startup.mp3')
    audio.volume = 1
    audioRef.current = audio
    // Small delay so the fade-in animation has started before the sound hits
    const t = setTimeout(() => { audio.play().catch(() => { /* autoplay blocked — user hasn't interacted yet */ }) }, 300)
    return () => {
      clearTimeout(t)
      audio.pause()
      audio.src = ''
    }
  }, [])

  const handleLogin = () => {
    if (loggingIn) return
    setLoggingIn(true)
    // Brief pause then go to desktop
    setTimeout(() => setBootPhase('desktop'), 800)
  }

  return (
    <motion.div
      key="lockscreen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      style={{
        position: 'fixed', inset: 0,
        background: 'linear-gradient(to bottom, #5888d8 0%, #3060c0 40%, #2050b8 100%)',
        display: 'flex', flexDirection: 'column',
        fontFamily: 'Tahoma, sans-serif',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* ── Top banner ── */}
      <TopBanner />

      {/* ── Main body ── */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 10% 0 8%',
      }}>

        {/* Left — Windows XP branding */}
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
          gap: 16,
        }}>
          {/* Logo */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <img
              src="/favicon.png"
              alt="Windows XP"
              width={80}
              height={80}
              draggable={false}
            />
            {/* "Windows xp" text */}
            <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 4 }}>
              <span style={{
                color: '#fff',
                fontSize: 36,
                fontFamily: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif',
                fontStyle: 'italic',
                fontWeight: 'bold',
                letterSpacing: '-0.02em',
                lineHeight: 1,
              }}>
                Windows
              </span>
              <span style={{
                color: '#f07010',
                fontSize: 22,
                fontFamily: '"Franklin Gothic Medium", "Arial Narrow", Arial, sans-serif',
                fontStyle: 'italic',
                fontWeight: 'bold',
                marginLeft: 4,
                lineHeight: 1,
              }}>
                xp<sup style={{ fontSize: 10, verticalAlign: 'super' }}>™</sup>
              </span>
            </div>
          </div>

          {/* Divider */}
          <div style={{
            width: 220,
            height: 1,
            background: 'linear-gradient(to right, rgba(255,255,255,0.6), rgba(255,255,255,0))',
          }} />

          {/* Tagline */}
          <p style={{
            color: '#fff',
            fontSize: 13,
            fontStyle: 'italic',
            margin: 0,
            lineHeight: 1.4,
            maxWidth: 220,
          }}>
            To begin, click your user name
          </p>
        </div>

        {/* Right — user list */}
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 4,
          minWidth: 220,
        }}>
          <UserTile
            username={username}
            avatar="/icons/user-account.png"
            hovered={hovered}
            loggingIn={loggingIn}
            onHover={setHovered}
            onClick={handleLogin}
          />
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <BottomBar />
    </motion.div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Top banner — thin dark strip with XP branding (matches reference)
// ─────────────────────────────────────────────────────────────────────────────
function TopBanner() {
  return (
    <div style={{
      height: 54,
      background: 'linear-gradient(to bottom, #1a3a90 0%, #1a3080 100%)',
      borderBottom: '3px solid #0a1a60',
      display: 'flex', alignItems: 'center',
      padding: '0 24px',
      flexShrink: 0,
    }}>
      {/* Left glow line */}
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
        background: 'linear-gradient(to bottom, #4080d0, #1040a0)',
      }} />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// User tile
// ─────────────────────────────────────────────────────────────────────────────
function UserTile({ username, avatar, hovered, loggingIn, onHover, onClick }: {
  username: string
  avatar: string
  hovered: boolean
  loggingIn: boolean
  onHover: (v: boolean) => void
  onClick: () => void
}) {
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '8px 12px',
        borderRadius: 4,
        background: hovered ? 'rgba(255,255,255,0.18)' : 'transparent',
        border: hovered ? '1px solid rgba(255,255,255,0.4)' : '1px solid transparent',
        cursor: 'default',
        transition: 'background 0.1s, border-color 0.1s',
        minWidth: 200,
      }}
    >
      {/* Avatar box */}
      <div style={{
        width: 60, height: 60, flexShrink: 0,
        background: 'linear-gradient(135deg, #8098b8, #506888)',
        border: '2px solid rgba(255,255,255,0.7)',
        borderRadius: 4,
        overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: hovered ? '0 0 8px rgba(255,255,255,0.3)' : '0 2px 4px rgba(0,0,0,0.4)',
      }}>
        <img
          src={avatar}
          alt={username}
          width={52}
          height={52}
          draggable={false}
          style={{ objectFit: 'contain' }}
        />
      </div>

      {/* Name + status */}
      <div>
        <div style={{
          color: '#fff',
          fontSize: 13,
          fontWeight: 'bold',
          textShadow: '1px 1px 2px rgba(0,0,0,0.5)',
        }}>
          {username}
        </div>
        {loggingIn && (
          <div style={{
            color: 'rgba(255,255,255,0.75)',
            fontSize: 11,
            marginTop: 2,
            fontStyle: 'italic',
          }}>
            Logging on…
          </div>
        )}
      </div>

      {/* Arrow — only on hover */}
      {hovered && !loggingIn && (
        <div style={{
          marginLeft: 'auto',
          color: '#fff',
          fontSize: 18,
          paddingRight: 4,
          textShadow: '0 0 4px rgba(255,255,255,0.5)',
        }}>
          →
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Bottom bar
// ─────────────────────────────────────────────────────────────────────────────
function BottomBar() {
  return (
    <div style={{
      height: 52,
      background: 'linear-gradient(to bottom, #1a3a90 0%, #1a3080 100%)',
      borderTop: '3px solid #0a1a60',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 20px',
      flexShrink: 0,
    }}>
      {/* Turn off computer */}
      <TurnOffBtn />

      {/* Right hint text */}
      <div style={{
        color: 'rgba(255,255,255,0.75)',
        fontSize: 10,
        fontStyle: 'italic',
        textAlign: 'right',
        maxWidth: 280,
        lineHeight: 1.4,
      }}>
        After you log on, you can add or change accounts.<br />
        Just go to Control Panel and click User Accounts.
      </div>
    </div>
  )
}

function TurnOffBtn() {
  const [hover, setHover] = useState(false)
  return (
    <button
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '5px 12px',
        background: hover ? 'rgba(255,255,255,0.15)' : 'transparent',
        border: hover ? '1px solid rgba(255,255,255,0.35)' : '1px solid transparent',
        borderRadius: 3,
        cursor: 'default',
        transition: 'background 0.1s',
      }}
    >
      {/* Power icon */}
      <div style={{
        width: 22, height: 22, borderRadius: '50%',
        background: 'linear-gradient(135deg, #e06020, #c04010)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
        boxShadow: '0 1px 3px rgba(0,0,0,0.5)',
      }}>
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
          <path d="M7 1v6" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
          <path d="M4 3.2A5 5 0 1 0 10 3.2" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
        </svg>
      </div>
      <span style={{
        color: '#fff',
        fontSize: 12,
        fontFamily: 'Tahoma, sans-serif',
        textShadow: '1px 1px 1px rgba(0,0,0,0.5)',
      }}>
        Turn off computer
      </span>
    </button>
  )
}
