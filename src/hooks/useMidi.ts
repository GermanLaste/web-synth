import { useCallback, useEffect, useRef, useState } from 'react'

type Status = 'off' | 'connecting' | 'waiting' | 'connected' | 'error' | 'unsupported'
type Receiver = (port: string, data: Uint8Array) => void

/** Open inputs only on demand. A port disappearing must not silence other devices. */
export function useMidi(unlock: () => void, receive: Receiver, detach: (port: string) => void) {
  const [midiStatus, setStatus] = useState<Status>('off')
  const [midiName, setName] = useState('')
  const [midiError, setError] = useState('')
  const disconnect = useRef<(() => void) | null>(null)

  useEffect(() => () => disconnect.current?.(), [])

  const toggleMidi = useCallback(async () => {
    setError('')
    setName('')
    if (disconnect.current) {
      disconnect.current()
      setStatus('off')
      return
    }
    if (!navigator.requestMIDIAccess) {
      setStatus('unsupported')
      setError('Para conectar MIDI, abrí WebSynth en Chrome o Edge con HTTPS.')
      return
    }

    setStatus('connecting')
    const ports = new Map<string, MIDIInput>()
    let access: MIDIAccess | undefined

    function remove(input: MIDIInput) {
      ports.delete(input.id)
      input.onmidimessage = null
      detach(input.id)
      void input.close?.().catch(() => {})
    }

    function close() {
      disconnect.current = null
      if (access) access.onstatechange = null
      ports.forEach(remove)
    }

    function sync() {
      if (!access || disconnect.current !== close) return
      const available = new Map<string, MIDIInput>()
      access.inputs.forEach(input => {
        if (input.state !== 'disconnected') available.set(input.id, input)
      })
      ports.forEach(input => {
        if (available.get(input.id) !== input) remove(input)
      })
      available.forEach(input => {
        if (ports.has(input.id)) return
        ports.set(input.id, input)
        // Setting onmidimessage implicitly opens the port in Web MIDI.
        input.onmidimessage = event => {
          if (event.data) receive(input.id, event.data)
        }
      })
      setStatus(ports.size ? 'connected' : 'waiting')
      setName([...ports.values()].map(input => input.name || 'Entrada MIDI').join(', '))
    }

    disconnect.current = close
    try {
      unlock()
      const result = await navigator.requestMIDIAccess({ sysex: false })
      // The permission prompt can outlive a cancel, retry or unmount.
      if (disconnect.current !== close) return
      access = result
      access.onstatechange = sync
      sync()
    } catch {
      if (disconnect.current !== close) return
      close()
      setStatus('error')
      setError('No se pudo conectar MIDI. Revisá el permiso del navegador y volvé a intentar.')
    }
  }, [unlock, receive, detach])

  return { midiStatus, midiName, midiError, toggleMidi }
}
