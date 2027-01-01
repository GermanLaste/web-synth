import { useCallback, useEffect, useRef, useState } from 'react'
import { AudioEngine } from '../audio/engine'
import type { SynthConfig } from '../audio/types'
import { DEFAULT_CONFIG } from '../audio/utils'

export function useAudioEngine() {
  const engine = useRef<AudioEngine | null>(null)
  const latest = useRef(DEFAULT_CONFIG)
  const [config, setCurrent] = useState(DEFAULT_CONFIG)
  const [error, setError] = useState<string | null>(null)
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null)
  const [activeVoices, setActiveVoices] = useState(0)

  useEffect(() => () => {
    engine.current?.dispose()
    engine.current = null
  }, [])

  const setConfig = useCallback((next: SynthConfig) => {
    latest.current = next
    engine.current?.updateConfig(next)
    setCurrent(next)
  }, [])

  // Create audio only in response to a gesture. Scheduling directly on the context
  // keeps note-on and note-off ordered even while resume() is still pending.
  const unlock = useCallback(() => {
    const failed = () => setError('No se pudo iniciar el audio. Volvé a tocar una tecla.')
    try {
      if (!engine.current) {
        engine.current = new AudioEngine(latest.current, setActiveVoices)
        setAnalyserNode(engine.current.analyserNode)
      }
      const audio = engine.current
      void audio.resume().then(
        () => { if (audio === engine.current) setError(null) },
        () => { if (audio === engine.current) failed() },
      )
    } catch {
      failed()
    }
  }, [])

  const noteOn = useCallback((pitch: number, velocity?: number) => {
    unlock()
    engine.current?.noteOn(pitch, velocity)
  }, [unlock])

  const noteOff = useCallback((pitch: number) => engine.current?.noteOff(pitch), [])
  const panic = useCallback(() => engine.current?.panic(), [])

  return { config, setConfig, noteOn, noteOff, panic, unlock, analyserNode, error, activeVoices }
}
