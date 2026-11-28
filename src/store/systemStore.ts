import { create } from 'zustand'

export type BootPhase = 'booting' | 'welcome' | 'desktop' | 'shutting-down'

interface SystemStore {
  bootPhase: BootPhase
  setBootPhase: (phase: BootPhase) => void
  startMenuOpen: boolean
  toggleStartMenu: () => void
  closeStartMenu: () => void
}

export const useSystemStore = create<SystemStore>((set) => ({
  bootPhase: 'booting',
  setBootPhase: (phase) => set({ bootPhase: phase }),
  startMenuOpen: false,
  toggleStartMenu: () => set((s) => ({ startMenuOpen: !s.startMenuOpen })),
  closeStartMenu: () => set({ startMenuOpen: false }),
}))
