import { useSystemStore } from '../../store/systemStore'



export default function StartButton() {
  const toggleStartMenu = useSystemStore((s) => s.toggleStartMenu)
  const startMenuOpen = useSystemStore((s) => s.startMenuOpen)
  const isActive = startMenuOpen

  return (
    <button
      onClick={toggleStartMenu}
      className="xp-start-btn"
      style={{
        /* Sizing & shape — square left, rounded right */
        width: 99,
        height: 30,
        flexShrink: 0,
        borderRadius: '0 12px 12px 0',
        border: 'none',
        padding: '0 10px 0 6px',

        /* Gradient */
        background: isActive ? 'var(--start-active)' : 'var(--start)',

        /* Bevel: top highlight + right edge shadow */
        boxShadow: isActive
          ? 'inset 0 2px 3px rgba(0,0,0,0.5), inset 1px 0 2px rgba(0,0,0,0.3)'
          : 'inset 0 1px 0 rgba(255,255,255,0.25), inset -1px 0 1px rgba(0,0,0,0.3)',

        /* Top & bottom border colours */
        outline: 'none',
        cursor: 'default',

        display: 'flex',
        alignItems: 'center',
        gap: 5,
        position: 'relative',
      }}
    >
      {/* 1px dark top edge */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '0 12px 12px 0',
          boxShadow: isActive
            ? 'inset 0 -1px 0 #166117, inset 0 1px 0 #0d380e'
            : 'inset 0 1px 0 #0d380e, inset 0 -1px 0 #166117',
          pointerEvents: 'none',
        }}
      />

      <img src="/favicon.png" alt="" width={22} height={22} draggable={false} style={{ flexShrink: 0 }} />

      <span
        style={{
          color: '#ffffff',
          fontFamily: '"Franklin Gothic Medium", "Trebuchet MS", sans-serif',
          fontWeight: 'bold',
          fontStyle: 'italic',
          fontSize: 22,
          lineHeight: 1,
          textShadow: '1px 1px 1px #0c3d0c',
          letterSpacing: '0.01em',
          position: 'relative', /* above the inset overlay */
        }}
      >
        start
      </span>
    </button>
  )
}
