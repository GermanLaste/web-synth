import { KEYBOARD_MAPPING, getNoteName } from './audio/utils'

export type DisplayOptions = {
  scene: 'Lago' | 'Aurora' | 'Ocaso' | 'Oscuro'
  speed: number
  particles: boolean
  labels: boolean
  range: 'Auto' | '25' | '49' | '88'
  letters: boolean
}
export const defaults: DisplayOptions = { scene:'Lago', speed:1, particles:true, labels:false, range:'Auto', letters:true }
export function pianoKeys(octave:number, range:number) {
  // At +3 a 49-key view would run past MIDI 127. End on G9 instead.
  const start = range === 88 ? 21 : Math.min(128 - range, (range === 49 ? 48 : 60) + 12 * octave)
  const letters = new Map(Object.entries(KEYBOARD_MAPPING).map(([letter, n]) => [n + octave*12, letter.toUpperCase()]))
  const whites = range === 88 ? 52 : range === 49 ? 29 : 15
  let count = 0
  return Array.from({length:range}, (_, i) => {
    const note = start + i
    const label = getNoteName(note)
    const black = label.includes('#')
    const center = (count + (black ? 0 : .5)) / whites
    const width = (black ? .59 : 1) / whites
    if (!black) count++
    return { note, label, black, center, width, letter: letters.get(note) }
  })
}
export type Keys = ReturnType<typeof pianoKeys>
