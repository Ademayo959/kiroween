import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface NotepadMenu {
  [key: string]: string[]
}

const MENU_ITEMS: NotepadMenu = {
  File: ['New', 'Open...', 'Save', 'Save As...', 'Page Setup...', 'Print...'],
  Edit: ['Undo', 'Cut', 'Copy', 'Paste', 'Delete', 'Select All', 'Time/Date'],
  Format: ['Word Wrap', 'Font...'],
  View: ['Status Bar'],
  Help: ['Help Topics', 'About Notepad'],
}

export default function NotepadApp() {
  const [text, setText] = useState('')
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [wordWrap, setWordWrap] = useState(true)
  const [showAbout, setShowAbout] = useState(false)

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Menu bar */}
      <div
        className="flex items-center h-[20px] border-b border-[#D4D0C8] relative"
        style={{ background: '#ECE9D8' }}
      >
        {Object.keys(MENU_ITEMS).map((menu) => (
          <div key={menu} className="relative">
            <button
              className={`px-2.5 h-[20px] text-[11px] ${
                openMenu === menu ? 'bg-[#3160C8] text-white' : 'text-black hover:bg-[#D4D0C8]'
              }`}
              onClick={() => setOpenMenu(openMenu === menu ? null : menu)}
              onMouseEnter={() => openMenu && setOpenMenu(menu)}
            >
              <span className="underline first-let:underline">{menu[0]}</span>
              <span>{menu.slice(1)}</span>
            </button>

            {openMenu === menu && (
              <motion.div
                initial={{ opacity: 0, y: -2 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute top-[20px] left-0 min-w-[160px] z-50"
                style={{
                  background: '#F5F4EA',
                  border: '1px solid #808080',
                  boxShadow: '2px 2px 4px rgba(0,0,0,0.3)',
                }}
                onMouseLeave={() => setOpenMenu(null)}
              >
                {MENU_ITEMS[menu].map((item) => (
                  <button
                    key={item}
                    className="block w-full text-left px-6 py-[3px] text-[11px] hover:bg-[#3160C8] hover:text-white whitespace-nowrap"
                    onClick={() => {
                      if (item === 'New') setText('')
                      if (item === 'About Notepad') setShowAbout(true)
                      if (item === 'Word Wrap') setWordWrap((w) => !w)
                      setOpenMenu(null)
                    }}
                  >
                    {item}
                    {item === 'Word Wrap' && wordWrap ? ' ✓' : ''}
                  </button>
                ))}
              </motion.div>
            )}
          </div>
        ))}
      </div>

      {/* Text area */}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        wrap={wordWrap ? 'soft' : 'off'}
        className="flex-1 w-full p-1 text-[12px] font-mono resize-none outline-none"
        style={{
          fontFamily: "'Lucida Console', 'Courier New', monospace",
          whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
          overflowX: wordWrap ? 'hidden' : 'auto',
          border: '1px solid #808080',
          margin: 2,
          background: '#FFFFFF',
        }}
        placeholder=""
      />

      {/* About dialog */}
      <AnimatePresence>
        {showAbout && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/20 flex items-center justify-center z-50"
            onClick={() => setShowAbout(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="p-4 rounded-sm"
              style={{
                background: '#ECE9D8',
                border: '2px solid #0A246A',
                boxShadow: '4px 4px 10px rgba(0,0,0,0.4)',
                minWidth: 280,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="px-3 py-2 mb-3 text-white font-bold text-[12px] rounded-sm"
                style={{
                  background: 'linear-gradient(180deg, #0A246A, #3B6BD4)',
                }}
              >
                About Re:OS Notepad
              </div>
              <p className="text-[11px] mb-4">
                Re:OS Notepad, a resurrection of the classic text editor with
                AI capabilities coming soon.
              </p>
              <button
                className="px-4 py-1 text-[11px] rounded-sm border border-[#808080]"
                style={{ background: 'linear-gradient(180deg, #FFFFFF, #E4E2D6)' }}
                onClick={() => setShowAbout(false)}
              >
                OK
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
