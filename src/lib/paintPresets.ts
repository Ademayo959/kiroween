import type { Shape } from '../store/paintStore'

// Hand-authored drawings for common animals, so Clippy can draw them reliably.
// Each is a list of shapes in the same format Clippy sends, for the 560 x 380 canvas.

const INK = '#2B1B0E'
const PINK = '#F7A8B8'

/** Lighten (amount > 0) or darken (amount < 0) a #rrggbb colour. Other colour formats are returned unchanged. */
function shade(hex: string, amount: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const mix = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount)
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => mix(c).toString(16).padStart(2, '0')).join('')
}

const scene = (sky: string, ground?: string): Shape[] => [
  { type: 'clear', color: sky },
  { type: 'ellipse', cx: 495, cy: 62, r: 30, color: '#FFE14D', fill: true, outline: '#E0B800', width: 2 },
  ...(ground ? [{ type: 'rect', x: 0, y: 300, w: 560, h: 80, color: ground, fill: true }] : []),
]

/** An eye with a coloured iris, pupil and a small highlight. */
const eye = (cx: number, cy: number, rx: number, ry: number, iris: string): Shape[] => [
  { type: 'ellipse', cx, cy, rx, ry, color: '#FFFFFF', fill: true, outline: INK, width: 2 },
  { type: 'ellipse', cx, cy, rx: rx * 0.72, ry: ry * 0.9, color: iris, fill: true },
  { type: 'ellipse', cx, cy, rx: rx * 0.3, ry: ry * 0.78, color: '#000000', fill: true },
  { type: 'circle', cx: cx - rx * 0.25, cy: cy - ry * 0.3, r: Math.max(2, rx * 0.2), color: '#FFFFFF', fill: true },
]

/** A simple round black eye with a highlight. */
const dot = (cx: number, cy: number, r: number): Shape[] => [
  { type: 'circle', cx, cy, r, color: '#111111', fill: true },
  { type: 'circle', cx: cx - r * 0.3, cy: cy - r * 0.3, r: Math.max(1.5, r * 0.32), color: '#FFFFFF', fill: true },
]

const outlined = (type: string, props: Record<string, unknown>, color: string, width = 3): Shape => ({ type, ...props, color, fill: true, outline: INK, width })

const cat = (body = '#F0A04B'): Shape[] => {
  const dark = shade(body, -0.4)
  const light = shade(body, 0.6)
  return [
    ...scene('#CFE9FF', '#8ACB6B'),
    { type: 'curve', x1: 350, y1: 332, cx: 485, cy: 345, x2: 458, y2: 222, color: INK, width: 23 },
    { type: 'curve', x1: 350, y1: 332, cx: 485, cy: 345, x2: 458, y2: 222, color: body, width: 16 },
    outlined('ellipse', { cx: 280, cy: 305, rx: 88, ry: 72 }, body),
    { type: 'ellipse', cx: 280, cy: 322, rx: 50, ry: 42, color: light, fill: true },
    outlined('ellipse', { cx: 238, cy: 368, rx: 27, ry: 13 }, body),
    outlined('ellipse', { cx: 322, cy: 368, rx: 27, ry: 13 }, body),
    outlined('polygon', { points: [[198, 152], [204, 56], [264, 112]] }, body),
    outlined('polygon', { points: [[362, 152], [356, 56], [296, 112]] }, body),
    { type: 'polygon', points: [[212, 130], [215, 84], [248, 112]], color: PINK, fill: true },
    { type: 'polygon', points: [[348, 130], [345, 84], [312, 112]], color: PINK, fill: true },
    outlined('ellipse', { cx: 280, cy: 186, rx: 94, ry: 78 }, body),
    { type: 'line', x1: 280, y1: 112, x2: 280, y2: 138, color: dark, width: 5 },
    { type: 'line', x1: 254, y1: 118, x2: 262, y2: 140, color: dark, width: 5 },
    { type: 'line', x1: 306, y1: 118, x2: 298, y2: 140, color: dark, width: 5 },
    { type: 'ellipse', cx: 280, cy: 218, rx: 36, ry: 25, color: light, fill: true },
    ...eye(240, 176, 17, 16, '#5DBB63'),
    ...eye(320, 176, 17, 16, '#5DBB63'),
    { type: 'polygon', points: [[268, 203], [292, 203], [280, 217]], color: '#E8788C', fill: true, outline: INK, width: 2 },
    { type: 'curve', x1: 280, y1: 217, cx: 270, cy: 236, x2: 258, y2: 228, color: INK, width: 3 },
    { type: 'curve', x1: 280, y1: 217, cx: 290, cy: 236, x2: 302, y2: 228, color: INK, width: 3 },
    { type: 'line', x1: 244, y1: 214, x2: 176, y2: 200, color: INK, width: 2 },
    { type: 'line', x1: 244, y1: 222, x2: 172, y2: 224, color: INK, width: 2 },
    { type: 'line', x1: 246, y1: 230, x2: 178, y2: 248, color: INK, width: 2 },
    { type: 'line', x1: 316, y1: 214, x2: 384, y2: 200, color: INK, width: 2 },
    { type: 'line', x1: 316, y1: 222, x2: 388, y2: 224, color: INK, width: 2 },
    { type: 'line', x1: 314, y1: 230, x2: 382, y2: 248, color: INK, width: 2 },
  ]
}

const dog = (body = '#C68E4A'): Shape[] => {
  const dark = shade(body, -0.45)
  return [
    ...scene('#CFE9FF', '#8ACB6B'),
    { type: 'curve', x1: 352, y1: 322, cx: 430, cy: 300, x2: 418, y2: 228, color: INK, width: 20 },
    { type: 'curve', x1: 352, y1: 322, cx: 430, cy: 300, x2: 418, y2: 228, color: body, width: 13 },
    outlined('ellipse', { cx: 280, cy: 308, rx: 84, ry: 70 }, body),
    { type: 'ellipse', cx: 280, cy: 326, rx: 46, ry: 40, color: '#F5E1BC', fill: true },
    outlined('ellipse', { cx: 240, cy: 368, rx: 28, ry: 13 }, body),
    outlined('ellipse', { cx: 320, cy: 368, rx: 28, ry: 13 }, body),
    outlined('ellipse', { cx: 196, cy: 208, rx: 30, ry: 62 }, dark),
    outlined('ellipse', { cx: 364, cy: 208, rx: 30, ry: 62 }, dark),
    outlined('ellipse', { cx: 280, cy: 190, rx: 86, ry: 76 }, body),
    { type: 'ellipse', cx: 322, cy: 172, rx: 24, ry: 22, color: dark, fill: true },
    outlined('ellipse', { cx: 280, cy: 226, rx: 48, ry: 36 }, '#F5E1BC'),
    ...dot(246, 172, 10),
    ...dot(322, 172, 10),
    { type: 'line', x1: 228, y1: 150, x2: 262, y2: 156, color: dark, width: 4 },
    { type: 'line', x1: 332, y1: 156, x2: 366, y2: 150, color: dark, width: 4 },
    { type: 'ellipse', cx: 280, cy: 207, rx: 18, ry: 11, color: '#1A1A1A', fill: true },
    { type: 'circle', cx: 274, cy: 204, r: 3, color: '#FFFFFF', fill: true },
    { type: 'line', x1: 280, y1: 217, x2: 280, y2: 232, color: INK, width: 3 },
    { type: 'curve', x1: 280, y1: 232, cx: 262, cy: 250, x2: 250, y2: 228, color: INK, width: 3 },
    { type: 'curve', x1: 280, y1: 232, cx: 298, cy: 250, x2: 310, y2: 228, color: INK, width: 3 },
    outlined('ellipse', { cx: 280, cy: 252, rx: 11, ry: 15 }, '#F06A86', 2),
    { type: 'line', x1: 280, y1: 240, x2: 280, y2: 262, color: '#C84860', width: 2 },
  ]
}

const fish = (body = '#FF9A3C'): Shape[] => {
  const dark = shade(body, -0.35)
  return [
    { type: 'clear', color: '#7FD1F0' },
    { type: 'rect', x: 0, y: 318, w: 560, h: 62, color: '#E8D28A', fill: true },
    { type: 'polyline', points: [[60, 330], [50, 290], [66, 260], [52, 228]], color: '#3E9B4A', width: 7 },
    { type: 'polyline', points: [[90, 332], [100, 296], [86, 268]], color: '#4FB35A', width: 6 },
    { type: 'polyline', points: [[490, 332], [500, 290], [484, 258], [498, 226]], color: '#3E9B4A', width: 7 },
    outlined('polygon', { points: [[118, 192], [34, 120], [58, 192], [34, 264]] }, dark),
    outlined('polygon', { points: [[208, 120], [262, 52], [322, 124]] }, dark),
    outlined('polygon', { points: [[232, 262], [262, 318], [312, 258]] }, dark),
    outlined('ellipse', { cx: 258, cy: 192, rx: 144, ry: 88 }, body),
    { type: 'ellipse', cx: 268, cy: 226, rx: 100, ry: 40, color: shade(body, 0.55), fill: true },
    { type: 'curve', x1: 168, y1: 150, cx: 188, cy: 160, x2: 200, y2: 150, color: dark, width: 3 },
    { type: 'curve', x1: 200, y1: 190, cx: 220, cy: 200, x2: 232, y2: 190, color: dark, width: 3 },
    { type: 'curve', x1: 168, y1: 214, cx: 188, cy: 224, x2: 200, y2: 214, color: dark, width: 3 },
    { type: 'curve', x1: 236, y1: 150, cx: 256, cy: 160, x2: 268, y2: 150, color: dark, width: 3 },
    { type: 'curve', x1: 238, y1: 232, cx: 258, cy: 242, x2: 270, y2: 232, color: dark, width: 3 },
    { type: 'curve', x1: 336, y1: 128, cx: 312, cy: 192, x2: 336, y2: 256, color: dark, width: 4 },
    { type: 'circle', cx: 366, cy: 170, r: 17, color: '#FFFFFF', fill: true, outline: INK, width: 2 },
    { type: 'circle', cx: 371, cy: 171, r: 8, color: '#000000', fill: true },
    { type: 'circle', cx: 368, cy: 167, r: 3, color: '#FFFFFF', fill: true },
    { type: 'curve', x1: 396, y1: 214, cx: 382, cy: 226, x2: 366, y2: 218, color: INK, width: 3 },
    { type: 'circle', cx: 440, cy: 130, r: 11, color: '#FFFFFF', outline: '#FFFFFF', width: 2 },
    { type: 'circle', cx: 462, cy: 96, r: 8, color: '#FFFFFF', width: 2 },
    { type: 'circle', cx: 448, cy: 62, r: 5, color: '#FFFFFF', width: 2 },
  ]
}

const bird = (body = '#4FA3E8'): Shape[] => {
  const dark = shade(body, -0.3)
  return [
    ...scene('#D8EEFF'),
    { type: 'line', x1: 50, y1: 336, x2: 510, y2: 324, color: INK, width: 18 },
    { type: 'line', x1: 50, y1: 336, x2: 510, y2: 324, color: '#8A5A2B', width: 12 },
    { type: 'ellipse', cx: 470, cy: 300, rx: 24, ry: 11, color: '#4FB35A', fill: true, outline: INK, width: 2 },
    { type: 'ellipse', cx: 84, cy: 316, rx: 22, ry: 10, color: '#4FB35A', fill: true, outline: INK, width: 2 },
    outlined('polygon', { points: [[336, 236], [478, 276], [462, 312], [326, 292]] }, dark),
    outlined('ellipse', { cx: 272, cy: 234, rx: 102, ry: 78 }, body),
    { type: 'ellipse', cx: 252, cy: 258, rx: 70, ry: 50, color: shade(body, 0.8), fill: true },
    outlined('ellipse', { cx: 306, cy: 228, rx: 64, ry: 40 }, dark),
    { type: 'curve', x1: 262, y1: 222, cx: 300, cy: 214, x2: 350, y2: 226, color: shade(dark, 0.35), width: 3 },
    outlined('circle', { cx: 190, cy: 158, r: 54 }, body),
    outlined('polygon', { points: [[188, 108], [182, 76], [204, 102]] }, dark, 2),
    outlined('polygon', { points: [[204, 106], [210, 72], [224, 104]] }, dark, 2),
    outlined('polygon', { points: [[146, 150], [94, 170], [146, 184]] }, '#FFA51A', 2),
    ...dot(172, 148, 9),
    { type: 'line', x1: 242, y1: 308, x2: 242, y2: 330, color: '#E8861A', width: 5 },
    { type: 'line', x1: 280, y1: 310, x2: 280, y2: 328, color: '#E8861A', width: 5 },
    { type: 'polyline', points: [[230, 334], [242, 330], [254, 334]], color: '#E8861A', width: 3 },
    { type: 'polyline', points: [[268, 332], [280, 328], [292, 332]], color: '#E8861A', width: 3 },
  ]
}

const rabbit = (body = '#F2F0EC'): Shape[] => {
  const inner = '#F7B6C4'
  return [
    ...scene('#CFE9FF', '#8ACB6B'),
    outlined('ellipse', { cx: 280, cy: 306, rx: 88, ry: 72 }, body),
    outlined('circle', { cx: 378, cy: 336, r: 24 }, '#FFFFFF'),
    outlined('ellipse', { cx: 244, cy: 84, rx: 27, ry: 72 }, body),
    outlined('ellipse', { cx: 316, cy: 84, rx: 27, ry: 72 }, body),
    { type: 'ellipse', cx: 244, cy: 90, rx: 13, ry: 54, color: inner, fill: true },
    { type: 'ellipse', cx: 316, cy: 90, rx: 13, ry: 54, color: inner, fill: true },
    outlined('ellipse', { cx: 280, cy: 198, rx: 74, ry: 64 }, body),
    outlined('ellipse', { cx: 244, cy: 366, rx: 26, ry: 13 }, body),
    outlined('ellipse', { cx: 316, cy: 366, rx: 26, ry: 13 }, body),
    { type: 'ellipse', cx: 232, cy: 222, rx: 16, ry: 10, color: '#FFC1CC', fill: true },
    { type: 'ellipse', cx: 328, cy: 222, rx: 16, ry: 10, color: '#FFC1CC', fill: true },
    ...dot(250, 188, 9),
    ...dot(310, 188, 9),
    { type: 'ellipse', cx: 280, cy: 208, rx: 10, ry: 7, color: '#E8788C', fill: true, outline: INK, width: 2 },
    { type: 'line', x1: 280, y1: 215, x2: 280, y2: 226, color: INK, width: 2 },
    { type: 'curve', x1: 280, y1: 226, cx: 268, cy: 238, x2: 258, y2: 226, color: INK, width: 2.5 },
    { type: 'curve', x1: 280, y1: 226, cx: 292, cy: 238, x2: 302, y2: 226, color: INK, width: 2.5 },
    outlined('rect', { x: 273, y: 230, w: 14, h: 14 }, '#FFFFFF', 2),
    { type: 'line', x1: 280, y1: 230, x2: 280, y2: 244, color: INK, width: 1.5 },
    { type: 'line', x1: 232, y1: 208, x2: 188, y2: 198, color: INK, width: 2 },
    { type: 'line', x1: 232, y1: 214, x2: 186, y2: 216, color: INK, width: 2 },
    { type: 'line', x1: 328, y1: 208, x2: 372, y2: 198, color: INK, width: 2 },
    { type: 'line', x1: 328, y1: 214, x2: 374, y2: 216, color: INK, width: 2 },
  ]
}

const duck = (body = '#FFD83A'): Shape[] => {
  const dark = shade(body, -0.18)
  return [
    ...scene('#CFE9FF'),
    { type: 'ellipse', cx: 280, cy: 322, rx: 270, ry: 62, color: '#5BB7E8', fill: true },
    outlined('polygon', { points: [[358, 236], [440, 196], [404, 266]] }, body),
    outlined('ellipse', { cx: 272, cy: 262, rx: 112, ry: 68 }, body),
    outlined('ellipse', { cx: 204, cy: 218, rx: 40, ry: 54 }, body),
    outlined('circle', { cx: 188, cy: 168, r: 50 }, body),
    outlined('ellipse', { cx: 280, cy: 262, rx: 64, ry: 38 }, dark),
    { type: 'curve', x1: 236, y1: 258, cx: 280, cy: 250, x2: 330, y2: 262, color: shade(dark, -0.3), width: 3 },
    outlined('ellipse', { cx: 128, cy: 188, rx: 42, ry: 15 }, '#FF8A1F', 2),
    { type: 'line', x1: 92, y1: 188, x2: 166, y2: 188, color: INK, width: 2 },
    ...dot(172, 154, 8),
    { type: 'ellipse', cx: 280, cy: 322, rx: 134, ry: 14, color: '#FFFFFF', width: 3 },
    { type: 'ellipse', cx: 280, cy: 336, rx: 176, ry: 18, color: '#FFFFFF', width: 2 },
  ]
}

const ANIMALS: Record<string, (body?: string) => Shape[]> = { cat, dog, fish, bird, rabbit, duck }

const ALIASES: Record<string, string> = {
  kitten: 'cat', kitty: 'cat', kitties: 'cat', cats: 'cat',
  puppy: 'dog', doggy: 'dog', doggo: 'dog', dogs: 'dog',
  fishes: 'fish', goldfish: 'fish',
  birds: 'bird', birdie: 'bird', parrot: 'bird', bluebird: 'bird',
  bunny: 'rabbit', bunnies: 'rabbit', rabbits: 'rabbit', hare: 'rabbit',
  ducks: 'duck', duckling: 'duck',
}

export const ANIMAL_NAMES = Object.keys(ANIMALS)

/** Resolve a word such as "kitten" or "Puppy" to a known animal name, or null. */
export function animalName(word: string): string | null {
  const w = word.trim().toLowerCase()
  if (w in ANIMALS) return w
  return ALIASES[w] ?? null
}

/** The shapes for a named animal, optionally in a different body colour. */
export function animalShapes(subject: string, bodyColor?: string): Shape[] | null {
  const name = animalName(subject)
  if (!name) return null
  return ANIMALS[name](bodyColor && bodyColor.trim() ? bodyColor.trim() : undefined)
}
