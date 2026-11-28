import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function BootScreen({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'logo' | 'loading' | 'welcome'>('logo')

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('loading'), 1800)
    const t2 = setTimeout(() => setPhase('welcome'), 4600)
    const t3 = setTimeout(() => onComplete(), 6400)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [onComplete])

  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden">
      {/* XP Logo Phase */}
      <AnimatePresence mode="wait">
        {phase === 'logo' && (
          <motion.div
            key="logo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center"
          >
            <div className="text-white text-center">
              <div className="flex items-end justify-center gap-1 mb-2">
                <span className="text-2xl font-bold italic" style={{ color: '#F65314' }}>Re:</span>
                <span className="text-4xl font-bold" style={{ color: '#FFFFFF' }}>OS</span>
              </div>
              <div className="text-sm tracking-wide" style={{ color: '#B0B0B0' }}>
                Resurrecting the desktop experience
              </div>
              <div className="mt-6 text-xs italic" style={{ color: '#5A5A5A' }}>
                Microsoft Windows XP inspired
              </div>
            </div>
          </motion.div>
        )}

        {/* Loading Bar Phase */}
        {phase === 'loading' && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center"
          >
            <div className="mb-10 flex items-end justify-center gap-1">
              <span className="text-3xl font-bold italic" style={{ color: '#F65314' }}>Re:</span>
              <span className="text-5xl font-bold text-white">OS</span>
            </div>
            <div className="text-white text-sm mb-8" style={{ color: '#DDDDDD' }}>
              Professional
            </div>
            {/* XP-style loading bar */}
            <div
              className="w-200 h-4 rounded-sm overflow-hidden relative"
              style={{ width: 200 }}
            >
              <div
                className="w-full h-full rounded"
                style={{
                  background: 'linear-gradient(90deg, #0A246A 0%, #2B5DD8 30%, #7BA2E8 50%, #2B5DD8 70%, #0A246A 100%)',
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.3)',
                }}
              />
            </div>
            <motion.div
              className="absolute"
              style={{ top: 0, left: 0, width: '100%', height: '100%' }}
            >
              {/* Progress blocks sliding across */}
              <motion.div
                className="flex gap-1"
                initial={{ x: -300 }}
                animate={{ x: 500 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              >
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="w-3 h-4 rounded-[1px] bg-[#7BA2E8]"
                    style={{ boxShadow: '0 0 4px #7BA2E8' }}
                  />
                ))}
              </motion.div>
            </motion.div>
          </motion.div>
        )}

        {/* Welcome Phase */}
        {phase === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center"
          >
            <div
              className="text-4xl font-bold text-white italic"
              style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.6)' }}
            >
              welcome
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
