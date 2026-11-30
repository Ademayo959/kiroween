import { useCallback } from 'react'
import { AnimatePresence } from 'framer-motion'
import BootScreen from './components/boot/BootScreen'
import LockScreen from './components/lockscreen/LockScreen'
import Desktop from './components/desktop/Desktop'
import DesktopIcons from './components/desktop/DesktopIcons'
import Taskbar from './components/taskbar/Taskbar'
import XPWindow from './components/windows/XPWindow'
import AppRouter from './apps/AppRouter'
import { useSystemStore } from './store/systemStore'
import { useWindowStore } from './store/windowStore'

export default function App() {
  const bootPhase   = useSystemStore((s) => s.bootPhase)
  const setBootPhase = useSystemStore((s) => s.setBootPhase)
  const { windows } = useWindowStore()

  const handleBootComplete = useCallback(() => {
    setBootPhase('welcome')
  }, [setBootPhase])

  return (
    <div className="w-screen h-screen relative overflow-hidden">
      <AnimatePresence mode="wait">

        {bootPhase === 'booting' && (
          <BootScreen key="boot" onComplete={handleBootComplete} />
        )}

        {bootPhase === 'welcome' && (
          <LockScreen key="lockscreen" />
        )}

        {bootPhase === 'desktop' && (
          <Desktop key="desktop">
            <DesktopIcons />

            {windows.map((win) => (
              <XPWindow key={win.id} windowData={win}>
                <AppRouter appId={win.appId} />
              </XPWindow>
            ))}

            <Taskbar />
          </Desktop>
        )}

      </AnimatePresence>
    </div>
  )
}
