import { create } from 'zustand'

export const CANVAS_W = 560
export const CANVAS_H = 380

/** A shape request, e.g. from Clippy. Every field is validated in drawShape before use. */
export type Shape = { type: string; [key: string]: unknown }

interface PaintStore {
  queue: Shape[]
  enqueue: (shapes: Shape[]) => void
  /** Take everything currently queued and empty the queue. */
  drain: () => Shape[]
}

export const usePaintStore = create<PaintStore>((set, get) => ({
  queue: [],
  enqueue: (shapes) => set((s) => ({ queue: [...s.queue, ...shapes] })),
  drain: () => {
    const q = get().queue
    if (q.length) set({ queue: [] })
    return q
  },
}))
