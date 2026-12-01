import { create } from 'zustand'

interface NotepadStore {
  content: string
  setContent: (text: string) => void
  appendContent: (text: string) => void
  clearContent: () => void
}

export const useNotepadStore = create<NotepadStore>((set) => ({
  content: '',
  setContent: (text) => set({ content: text }),
  appendContent: (text) => set((s) => ({ content: s.content + text })),
  clearContent: () => set({ content: '' }),
}))
