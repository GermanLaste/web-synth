import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { KEYBOARD_MAPPING } from '../audio/utils'
import { useMidi } from './useMidi'

interface KeyboardOptions {
  noteOn: (note: number, velocity: number) => void
  noteOff: (note: number) => void
  panic: () => void
  unlock: () => void
  octave: number
  blocked: boolean
}

type Key = number | string
interface Contact {
  note: number
  scope: string
  down: boolean
}

function createControls(
  options: { current: KeyboardOptions },
  setHeld: (held: number[]) => void,
  setSustain: (sustain: boolean) => void,
) {
  // Several contacts may share a voice. Keep ownership even after key-up
  // while a pedal is holding the note, so disconnections release only their notes.
  const contacts = new Map<Key, Contact>()
  // A drag may leave the keyboard and come back, but must never resume after panic.
  const gestures = new Set<number>()
  const pedals = new Set<string>()
  const sustained = (scope: string) => pedals.has('latch') || pedals.has('space') || pedals.has(scope)
  const canPlay = () => !options.current.blocked && !document.hidden
  const updateHeld = () => {
    const held = new Set<number>()
    for (const key of contacts.values()) if (key.down) held.add(key.note)
    setHeld([...held])
  }

  function remove(input: Key, note: number) {
    contacts.delete(input)
    for (const key of contacts.values()) if (key.note === note) return
    options.current.noteOff(note)
  }

  function release(input: Key) {
    const key = contacts.get(input)
    if (!key) return
    // A pointer can move on to a different note before the pedal comes up.
    if (sustained(key.scope)) {
      contacts.delete(input)
      key.down = false
      contacts.set(`sustain/${key.scope}${key.note}`, key)
    } else remove(input, key.note)
    updateHeld()
  }

  function press(input: Key, note: number, velocity = 0.8, scope = '') {
    if (!canPlay() || !Number.isInteger(note) || note < 0 || note > 127) return
    const previous = contacts.get(input)
    if (previous) {
      if (previous.note === note && !scope) return
      release(input)
    }
    // A new strike should sound even if the previous one is ringing under the pedal.
    let playing = false
    let ringing = false
    for (const key of contacts.values()) {
      if (key.note !== note) continue
      if (key.down) playing = true
      else ringing = true
    }
    contacts.set(input, { note, scope, down: true })
    if (!playing) {
      if (ringing) options.current.noteOff(note)
      options.current.noteOn(note, velocity)
    }
    updateHeld()
  }

  function pedal(scope: string, active: boolean) {
    if (active === pedals.has(scope) || (active && !canPlay())) return
    if (active) pedals.add(scope)
    else {
      pedals.delete(scope)
      contacts.forEach((key, id) => {
        if (!key.down && !sustained(key.scope)) remove(id, key.note)
      })
    }
    setSustain(pedals.size > 0)
  }

  function stop() {
    gestures.clear()
    contacts.clear()
    pedals.clear()
    setHeld([])
    setSustain(false)
    options.current.panic()
  }

  function clearScope(prefix: string) {
    for (const scope of pedals) if (scope.startsWith(prefix)) pedals.delete(scope)
    contacts.forEach((key, id) => {
      if (key.scope.startsWith(prefix)) remove(id, key.note)
    })
    setSustain(pedals.size > 0)
    updateHeld()
  }

  // A trailing slash keeps channel 1 distinct from channel 10.
  const portPrefix = (port: string) => `midi/${encodeURIComponent(port)}/`
  const detach = (port: string) => clearScope(portPrefix(port))
  function receive(port: string, data: Uint8Array) {
    if (!canPlay() || data.length < 3) return
    const [status, key, value] = data
    if (key > 127 || value > 127) return
    const command = status & 0xf0
    const scope = `${portPrefix(port)}${status & 0x0f}/`
    if (command === 0x90 && value) press(scope + key, key, value / 127, scope)
    else if (command === 0x80 || command === 0x90) release(scope + key)
    else if (command === 0xb0) {
      if (key === 64) pedal(scope, value >= 64)
      if (key === 121) pedal(scope, false)
      if (key === 120 || key === 123) clearScope(scope)
    }
  }

  const keyId = (event: KeyboardEvent) => event.code || event.key.toLowerCase()
  function keyDown(event: KeyboardEvent) {
    if (!canPlay() || event.ctrlKey || event.metaKey || event.altKey ||
        event.defaultPrevented || event.isComposing) return
    if (event.target instanceof HTMLElement &&
        event.target.closest('textarea, input:not([type="range"]), [contenteditable], dialog')) return
    if (event.key === 'Escape') {
      if (!event.repeat) stop()
      return
    }
    if (event.target instanceof HTMLSelectElement) return
    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) pedal('space', true)
      return
    }
    const note = KEYBOARD_MAPPING[event.key.toLowerCase()]
    if (note === undefined) return
    event.preventDefault()
    if (!event.repeat) press(keyId(event), note + options.current.octave * 12)
  }

  function keyUp(event: KeyboardEvent) {
    if (event.code === 'Space' || event.key === ' ') pedal('space', false)
    release(keyId(event))
  }

  return {
    press(id: number, note: number, velocity?: number) {
      if (!canPlay()) return
      gestures.add(id)
      press(id, note, velocity)
    },
    slide(id: number, note?: number) {
      if (!gestures.has(id)) return
      if (note === undefined) release(id)
      else press(id, note)
    },
    release(id: number) {
      gestures.delete(id)
      release(id)
    },
    stop, keyDown, keyUp, receive, detach,
    toggleSustain: () => pedal('latch', !pedals.has('latch')),
    unlock: () => options.current.unlock(),
  }
}

export function useKeyboard(options: KeyboardOptions) {
  const latest = useRef(options)
  const [held, setHeld] = useState<number[]>([])
  const [sustain, setSustain] = useState(false)
  const controls = useMemo(() => createControls(latest, setHeld, setSustain), [])
  const { press, slide, release, toggleSustain, stop, keyDown, keyUp, receive, detach, unlock } = controls
  const midi = useMidi(unlock, receive, detach)

  useLayoutEffect(() => {
    const enteringDialog = !latest.current.blocked && options.blocked
    latest.current = options
    if (enteringDialog) stop()
  }, [options, stop])

  useEffect(() => {
    const checkVisibility = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', checkVisibility)
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', stop)
    window.addEventListener('pagehide', stop)
    return () => {
      document.removeEventListener('visibilitychange', checkVisibility)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', stop)
      window.removeEventListener('pagehide', stop)
      stop()
    }
  }, [keyDown, keyUp, stop])

  return { held, press, slide, release, sustain, toggleSustain, stop, ...midi }
}
