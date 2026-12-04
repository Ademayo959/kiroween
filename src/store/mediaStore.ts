import { create } from 'zustand'

// Map video IDs to Vite-imported asset URLs
import rickrollUrl  from '../assets/videos/YTSave.to_YouTube_Media_dQw4w9WgXcQ_Rick-Astley-Never-Gonna-Give-You-Up-Official-Video-4K-Remaster_006_360p.mp4'
import shuttleUrl   from '../assets/videos/YTSave.to_YouTube_Media_OnoNITE-CLc_Space-Shuttle-Launch-Audio-play-LOUD-no-music-HD-1080p_004_360p.mp4'
import billgatesUrl from '../assets/videos/YTSave.to_YouTube_Media_pyg-DYm7b0A_Hello-I-m-Bill-Gates-Chairman-of-Microsoft_001_480p.mp4'

export const VIDEO_MAP: Record<string, { url: string; title: string }> = {
  rickroll:  { url: rickrollUrl,  title: 'Rick Astley — Never Gonna Give You Up' },
  shuttle:   { url: shuttleUrl,   title: 'Space Shuttle Launch' },
  billgates: { url: billgatesUrl, title: "Hello, I'm Bill Gates" },
}

interface MediaStore {
  currentVideoId: string | null
  currentVideoTitle: string
  playVideo: (id: string, title: string) => void
  clearVideo: () => void
}

export const useMediaStore = create<MediaStore>((set) => ({
  currentVideoId: null,
  currentVideoTitle: '',
  playVideo: (id, title) => set({ currentVideoId: id, currentVideoTitle: title }),
  clearVideo: () => set({ currentVideoId: null, currentVideoTitle: '' }),
}))
