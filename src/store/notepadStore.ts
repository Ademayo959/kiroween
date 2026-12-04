import { create } from 'zustand'

interface NotepadStore {
  content: string
  currentFileId: string | null
  currentFileName: string
  setContent: (text: string) => void
  appendContent: (text: string) => void
  clearContent: () => void
  openFile: (id: string, name: string, content: string) => void
}

export const useNotepadStore = create<NotepadStore>((set) => ({
  content: '',
  currentFileId: null,
  currentFileName: 'Untitled',
  setContent: (text) => set({ content: text }),
  appendContent: (text) => set((s) => ({ content: s.content + text })),
  clearContent: () => set({ content: '', currentFileId: null, currentFileName: 'Untitled' }),
  openFile: (id, name, content) => set({ content, currentFileId: id, currentFileName: name }),
}))

/** Returns the video key if content is a video reference, else null */
export function getVideoKey(content: string): string | null {
  if (content.startsWith('__VIDEO__:')) return content.slice(10)
  return null
}

