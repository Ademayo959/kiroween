import { create } from 'zustand'
import { useWindowStore } from './windowStore'

export type BootPhase = 'booting' | 'welcome' | 'desktop' | 'shutting-down'

interface SystemStore {
  bootPhase: BootPhase
  setBootPhase: (phase: BootPhase) => void
  startMenuOpen: boolean
  toggleStartMenu: () => void
  closeStartMenu: () => void
  username: string
  logOff: () => void
}

export const useSystemStore = create<SystemStore>((set) => ({
  bootPhase: 'booting',
  setBootPhase: (phase) => set({ bootPhase: phase }),
  startMenuOpen: false,
  toggleStartMenu: () => set((s) => ({ startMenuOpen: !s.startMenuOpen })),
  closeStartMenu: () => set({ startMenuOpen: false }),
  username: 'Administrator',
  logOff: () => {
    // Close all open windows then return to the lock screen
    useWindowStore.setState({ windows: [], topZIndex: 10 })
    set({ bootPhase: 'welcome', startMenuOpen: false })
  },
}))
