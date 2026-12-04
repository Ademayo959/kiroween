import { create } from 'zustand'
import { getNode, updateFile } from './fileSystem'

interface NotepadStore {
  content: string
  fileId: string | null
  currentFileName: string
  setContent: (text: string) => void
  openFile: (id: string) => void
  newFile: () => void
  save: () => void
  appendContent: (text: string) => void
  clearContent: () => void
}

export const useNotepadStore = create<NotepadStore>((set) => ({
  content: '',
  fileId: null,
  currentFileName: 'Untitled',
  setContent: (text) => set({ content: text }),
  openFile: (id) => set({ fileId: id, content: getNode(id)?.content ?? '', currentFileName: getNode(id)?.name ?? 'Untitled' }),
  newFile: () => set({ fileId: null, content: '', currentFileName: 'Untitled' }),
  save: () => {
    const state = useNotepadStore.getState()
    if (state.fileId) updateFile(state.fileId, state.content)
  },
  appendContent: (text) => set((s) => ({ content: s.content + text })),
  clearContent: () => set({ content: '', fileId: null, currentFileName: 'Untitled' }),
}))
