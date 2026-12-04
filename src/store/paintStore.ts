import { create } from 'zustand'

export interface DrawCommand {
  type: 'line' | 'rect' | 'circle' | 'text' | 'clear'
  x?: number; y?: number; x2?: number; y2?: number
  color?: string; size?: number; text?: string
  fill?: boolean
}

interface PaintStore {
  pendingCommand: DrawCommand | null
  pushCommand: (cmd: DrawCommand) => void
  clearCommand: () => void
}

export const usePaintStore = create<PaintStore>((set) => ({
  pendingCommand: null,
  pushCommand: (cmd) => set({ pendingCommand: cmd }),
  clearCommand: () => set({ pendingCommand: null }),
}))
