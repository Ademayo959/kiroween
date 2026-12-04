import type { ParsedAction } from './gemini'
import { animalName } from './paintPresets'

const COLOURS: Record<string, string> = {
  red: '#E04B4B', blue: '#4F8FE8', green: '#4CAF50', yellow: '#F5D03B', orange: '#F0A04B',
  purple: '#8E5BD6', pink: '#F28DB2', brown: '#8B5A2B', black: '#222222', white: '#F2F0EC',
  gray: '#9AA0A6', grey: '#9AA0A6',
}

const DRAW_WORDS = ['draw', 'paint', 'sketch', 'doodle']
const PLAY_WORDS = ['play', 'watch', 'show', 'start', 'open', 'see', 'run']
const VIDEO_WORDS = ['video', 'videos', 'movie', 'movies', 'clip', 'clips']

const words = (text: string): string[] => text.toLowerCase().match(/[a-z]+/g) ?? []

function specificVideo(text: string): string | null {
  const t = text.toLowerCase()
  if (/rick|astley|never gonna/.test(t)) return 'rickroll'
  if (/shuttle|rocket|nasa/.test(t)) return 'shuttle'
  if (/bill gates|billgates/.test(t)) return 'billgates'
  return null
}

/**
 * The model sometimes forgets an action block or free-hands a worse drawing, so check the user's own words
 * for two clear requests and make sure they happen:
 *  - "draw <animal>" always uses the hand-drawn version of that animal
 *  - "play <a specific video>" always plays that video
 * Anything the model already did correctly is left alone.
 */
export function applyIntents(userText: string, actions: ParsedAction[]): ParsedAction[] {
  const w = words(userText)
  let result = actions

  // Drawing a known animal
  const animal = w.map(animalName).find((n): n is string => n !== null)
  if (animal && w.some((x) => DRAW_WORDS.includes(x)) && !result.some((a) => a.type === 'paint-draw' && typeof a.subject === 'string')) {
    const colour = w.map((x) => COLOURS[x]).find((c): c is string => !!c)
    result = [
      ...result.filter((a) => a.type !== 'paint-draw'),
      { type: 'paint-draw', subject: animal, ...(colour ? { color: colour } : {}) },
    ]
  }

  // Playing a video
  const wantsPlay = w.some((x) => PLAY_WORDS.includes(x))
  const mentionsVideo = w.some((x) => VIDEO_WORDS.includes(x))
  const specific = specificVideo(userText)
  if (wantsPlay && (mentionsVideo || specific)) {
    const existing = result.find((a) => a.type === 'play-video')
    if (specific && existing?.video !== specific) {
      result = [...result.filter((a) => a.type !== 'play-video'), { type: 'play-video', video: specific }]
    } else if (!specific && !existing && !result.some((a) => a.type === 'open' && a.appId === 'windows-media-player')) {
      result = [...result, { type: 'open', appId: 'windows-media-player' }]
    }
  }

  return result
}
