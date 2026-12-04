import { create } from 'zustand'

export type AppId =
  | 'notepad'
  | 'internet-explorer'
  | 'my-computer'
  | 'recycle-bin'
  | 'my-documents'
  | 'clippy'
  | 'calculator'
  | 'file-explorer'
  | 'winamp'
  | 'solitaire'
  | 'windows-media-player'
  | 'clippy-game'
  | 'paint'
  | 'cmd'
  | 'kiro'

export interface WindowState {
  id: string
  appId: AppId
  title: string
  x: number
  y: number
  width: number
  height: number
  minWidth: number
  minHeight: number
  isMinimized: boolean
  isMaximized: boolean
  zIndex: number
  icon: string
}

interface WindowStore {
  windows: WindowState[]
  topZIndex: number
  openWindow: (appId: AppId) => void
  closeWindow: (id: string) => void
  minimizeWindow: (id: string) => void
  maximizeWindow: (id: string) => void
  restoreWindow: (id: string) => void
  focusWindow: (id: string) => void
  updatePosition: (id: string, x: number, y: number) => void
  updateSize: (id: string, width: number, height: number) => void
}

const APP_DEFAULTS: Record<AppId, Omit<WindowState, 'id' | 'zIndex' | 'isMinimized' | 'isMaximized'>> = {
  notepad: {
    appId: 'notepad',
    title: 'Untitled - Notepad',
    x: 100,
    y: 80,
    width: 520,
    height: 380,
    minWidth: 300,
    minHeight: 200,
    icon: '/icons/notepad.png',
  },
  'internet-explorer': {
    appId: 'internet-explorer',
    title: 'Internet Explorer',
    x: 160,
    y: 60,
    width: 760,
    height: 520,
    minWidth: 400,
    minHeight: 300,
    icon: '/icons/internet-explorer.png',
  },
  'my-computer': {
    appId: 'my-computer',
    title: 'My Computer',
    x: 120,
    y: 80,
    width: 580,
    height: 400,
    minWidth: 300,
    minHeight: 240,
    icon: '/icons/my-computer.png',
  },
  'recycle-bin': {
    appId: 'recycle-bin',
    title: 'Recycle Bin',
    x: 140,
    y: 100,
    width: 480,
    height: 360,
    minWidth: 300,
    minHeight: 240,
    icon: '/icons/recycle-bin.png',
  },
  'my-documents': {
    appId: 'my-documents',
    title: 'My Documents',
    x: 130,
    y: 70,
    width: 580,
    height: 420,
    minWidth: 300,
    minHeight: 240,
    icon: '/icons/my-documents.png',
  },
  clippy: {
    appId: 'clippy',
    title: 'Clippy - AI Assistant',
    x: 200,
    y: 100,
    width: 320,
    height: 420,
    minWidth: 280,
    minHeight: 300,
    icon: '/icons/clippy.png',
  },
  calculator: {
    appId: 'calculator',
    title: 'Calculator',
    x: 300,
    y: 120,
    width: 240,
    height: 320,
    minWidth: 240,
    minHeight: 320,
    icon: '/icons/calculator.png',
  },
  'file-explorer': {
    appId: 'file-explorer',
    title: 'My Documents',
    x: 150,
    y: 80,
    width: 640,
    height: 460,
    minWidth: 400,
    minHeight: 300,
    icon: '/icons/file-explorer.png',
  },
  winamp: {
    appId: 'winamp',
    title: 'Winamp',
    x: 420,
    y: 80,
    width: 340,
    height: 400,
    minWidth: 300,
    minHeight: 220,
    icon: '/icons/winamp.png',
  },
  solitaire: {
    appId: 'solitaire',
    title: 'Solitaire',
    x: 180,
    y: 60,
    width: 680,
    height: 500,
    minWidth: 580,
    minHeight: 420,
    icon: '/icons/solitaire.png',
  },
  'windows-media-player': {
    appId: 'windows-media-player',
    title: 'Windows Media Player',
    x: 160,
    y: 60,
    width: 660,
    height: 480,
    minWidth: 480,
    minHeight: 360,
    icon: '/icons/windows-media-player.svg',
  },
  'clippy-game': {
    appId: 'clippy-game',
    title: 'Clippy\'s Quiz Challenge',
    x: 200,
    y: 80,
    width: 420,
    height: 500,
    minWidth: 380,
    minHeight: 440,
    icon: '/icons/clippy.png',
  },
  paint: {
    appId: 'paint',
    title: 'Paint',
    x: 140,
    y: 70,
    width: 640,
    height: 500,
    minWidth: 400,
    minHeight: 320,
    icon: '/icons/paint.png',
  },
  cmd: {
    appId: 'cmd',
    title: 'Command Prompt',
    x: 220,
    y: 90,
    width: 650,
    height: 440,
    minWidth: 380,
    minHeight: 260,
    icon: '/icons/command-prompt.png',
  },

  kiro: {
    appId: 'kiro',
    title: 'Kiro Studio',
    x: 90,
    y: 40,
    width: 860,
    height: 580,
    minWidth: 640,
    minHeight: 420,
    icon: '/icons/kiro.svg',
  },
}

export const APP_IDS = Object.keys(APP_DEFAULTS) as AppId[]

let windowCounter = 0

export const useWindowStore = create<WindowStore>((set, get) => ({
  windows: [],
  topZIndex: 10,

  openWindow: (appId: AppId) => {
    const { windows, topZIndex } = get()
    const existing = windows.find((w) => w.appId === appId)
    if (existing) {
      get().focusWindow(existing.id)
      if (existing.isMinimized) get().restoreWindow(existing.id)
      return
    }

    const defaults = APP_DEFAULTS[appId]
    const newZ = topZIndex + 1
    const id = `${appId}-${++windowCounter}`
    const offset = windows.length * 20

    set((state) => ({
      topZIndex: newZ,
      windows: [
        ...state.windows,
        {
          ...defaults,
          id,
          zIndex: newZ,
          isMinimized: false,
          isMaximized: false,
          x: defaults.x + offset,
          y: defaults.y + offset,
        },
      ],
    }))
  },

  closeWindow: (id: string) => {
    set((state) => ({ windows: state.windows.filter((w) => w.id !== id) }))
  },

  minimizeWindow: (id: string) => {
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, isMinimized: true } : w)),
    }))
  },

  maximizeWindow: (id: string) => {
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, isMaximized: true } : w)),
    }))
  },

  restoreWindow: (id: string) => {
    const { topZIndex } = get()
    const newZ = topZIndex + 1
    set((state) => ({
      topZIndex: newZ,
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, isMinimized: false, isMaximized: false, zIndex: newZ } : w
      ),
    }))
  },

  focusWindow: (id: string) => {
    const { topZIndex } = get()
    const newZ = topZIndex + 1
    set((state) => ({
      topZIndex: newZ,
      windows: state.windows.map((w) => (w.id === id ? { ...w, zIndex: newZ } : w)),
    }))
  },

  updatePosition: (id: string, x: number, y: number) => {
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, x, y } : w)),
    }))
  },

  updateSize: (id: string, width: number, height: number) => {
    set((state) => ({
      windows: state.windows.map((w) => (w.id === id ? { ...w, width, height } : w)),
    }))
  },
}))
