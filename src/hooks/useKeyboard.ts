import { useEffect, useMemo } from 'react'
import { KEYBOARD_MAPPING } from '../audio/utils'

export type NoteHandler = (note: number) => void

export function useKeyboard(enabled: boolean, onNoteOn: NoteHandler, onNoteOff: NoteHandler) {
  const lowerKeyMap = useMemo(() => {
    return Object.keys(KEYBOARD_MAPPING).reduce<Record<string, number>>((map, key) => {
      map[key.toLowerCase()] = KEYBOARD_MAPPING[key]
      return map
    }, {})
  }, [])

  useEffect(() => {
    if (!enabled) {
      return undefined
    }

    const activeKeys = new Set<string>()

    const handleDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return
      }

      const key = event.key.toLowerCase()
      const note = lowerKeyMap[key]
      if (!note) {
        return
      }

      activeKeys.add(key)
      event.preventDefault()
      onNoteOn(note)
    }

    const handleUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const note = lowerKeyMap[key]
      if (!note) {
        return
      }

      activeKeys.delete(key)
      event.preventDefault()
      onNoteOff(note)
    }

    window.addEventListener('keydown', handleDown)
    window.addEventListener('keyup', handleUp)

    return () => {
      window.removeEventListener('keydown', handleDown)
      window.removeEventListener('keyup', handleUp)
      activeKeys.clear()
    }
  }, [enabled, lowerKeyMap, onNoteOff, onNoteOn])
}
