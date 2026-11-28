import { useSystemStore } from '../../store/systemStore'

export default function StartButton() {
  const toggleStartMenu = useSystemStore((s) => s.toggleStartMenu)
  const startMenuOpen = useSystemStore((s) => s.startMenuOpen)

  return (
    <button
      onClick={toggleStartMenu}
      className="h-full px-3 flex items-center justify-center gap-1.5 rounded-r-[10px] rounded-l-none select-none"
      style={{
        background: startMenuOpen
          ? 'linear-gradient(180deg, #2E7A0E 0%, #3A8C15 50%, #2E7A0E 100%)'
          : 'linear-gradient(180deg, #57A118 0%, #4C9414 8%, #3F8610 45%, #357510 50%, #3A7D12 92%, #2E6B0E 100%)',
        boxShadow: startMenuOpen
          ? 'inset 1px 2px 4px rgba(0,0,0,0.5), inset -1px -1px 0 rgba(255,255,255,0.2)'
          : 'inset 0 1px 0 rgba(255,255,255,0.4), inset -1px -1px 0 rgba(0,0,0,0.2), 1px 1px 2px rgba(0,0,0,0.3)',
        marginRight: 4,
      }}
    >
      <span
        className="text-white font-bold italic text-[15px] flex items-center"
        style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}
      >
        start
      </span>
    </button>
  )
}
