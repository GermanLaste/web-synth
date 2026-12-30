import { useCallback, useEffect, useRef, useState } from 'react'
import { KEYBOARD_MAPPING } from '../audio/utils'

export type NoteHandler = (note: number) => void
type Input = string | number

export function useKeyboard(onNoteOn: NoteHandler, onNoteOff: NoteHandler) {
  const inputs = useRef(new Map<Input, number>())
  const [held, setHeld] = useState<number[]>([])

  const press = useCallback((input: Input, note: number) => {
    const active = inputs.current
    if (active.has(input)) return
    const alreadyPlaying = [...active.values()].includes(note)
    active.set(input, note)
    if (!alreadyPlaying) {
      onNoteOn(note)
      setHeld([...active.values()])
    }
  }, [onNoteOn])

  const release = useCallback((input: Input) => {
    const active = inputs.current
    const note = active.get(input)
    if (note === undefined) return
    active.delete(input)
    if (![...active.values()].includes(note)) {
      onNoteOff(note)
      setHeld([...active.values()])
    }
  }, [onNoteOff])

  useEffect(() => {
    const handleDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return
      if (event.target instanceof HTMLElement && event.target.matches('textarea, input:not([type="range"]), [contenteditable]')) return
      const note = KEYBOARD_MAPPING[event.key.toLowerCase()]
      if (!note) return
      event.preventDefault()
      press(event.code || event.key.toLowerCase(), note)
    }
    const handleUp = (event: KeyboardEvent) => release(event.code || event.key.toLowerCase())
    const stop = () => inputs.current.forEach((_, input) => release(input))

    window.addEventListener('keydown', handleDown)
    window.addEventListener('keyup', handleUp)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('keydown', handleDown)
      window.removeEventListener('keyup', handleUp)
      window.removeEventListener('blur', stop)
      stop()
    }
  }, [press, release])

  return { held, press, release }
}
