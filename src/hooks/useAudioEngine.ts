import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AudioEngine } from '../audio/engine'
import { DEFAULT_CONFIG, PRESETS, buildExportPayload, parseImportPayload } from '../audio/utils'
import type { SynthConfig } from '../audio/types'

export function useAudioEngine() {
  const engineRef = useRef<AudioEngine | null>(null)
  const pending = useRef(new Map<number, symbol>())
  const initialConfigRef = useRef<SynthConfig>(DEFAULT_CONFIG)
  const [config, setConfig] = useState<SynthConfig>(DEFAULT_CONFIG)
  const [error, setError] = useState<string | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null)
  const [activeVoices, setActiveVoices] = useState(0)

  useEffect(() => {
    if (!engineRef.current) {
      engineRef.current = new AudioEngine(initialConfigRef.current)
      setAnalyserNode(engineRef.current.analyserNode)
      setActiveVoices(engineRef.current.activeVoices)
      setIsInitialized(true)
    }

    return () => {
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!engineRef.current) {
      return
    }
    engineRef.current.updateConfig(config)
  }, [config])

  const noteOn = useCallback(async (note: number) => {
    const engine = engineRef.current
    if (!engine) return
    const token = Symbol()
    pending.current.set(note, token)
    try {
      await engine.resume()
      // A quick tap can end before the browser unlocks audio.
      if (engine !== engineRef.current || pending.current.get(note) !== token) return
      engine.noteOn(note)
      setActiveVoices(engine.activeVoices)
    } catch {
      setError('Audio could not be started. Interact with the page and try again.')
    }
  }, [])

  const noteOff = useCallback((note: number) => {
    pending.current.delete(note)
    engineRef.current?.noteOff(note)
    if (engineRef.current) {
      setActiveVoices(engineRef.current.activeVoices)
    }
  }, [])

  const loadPreset = useCallback((presetName: string) => {
    const preset = PRESETS.find((item) => item.name === presetName)
    if (preset) {
      setConfig(preset)
      engineRef.current?.updateConfig(preset)
    }
  }, [])

  const exportConfig = useCallback(() => {
    const payload = buildExportPayload(config)
    return JSON.stringify(payload, null, 2)
  }, [config])

  const importConfig = useCallback((raw: string) => {
    try {
      const parsed = parseImportPayload(raw)
      setConfig(parsed)
      engineRef.current?.updateConfig(parsed)
      setError(null)
      return parsed
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid configuration format.'
      setError(message)
      throw new Error(message)
    }
  }, [])

  const presetList = useMemo(() => PRESETS, [])

  return {
    config,
    setConfig,
    noteOn,
    noteOff,
    loadPreset,
    exportConfig,
    importConfig,
    presetList,
    analyserNode,
    activeVoices,
    error,
    isInitialized,
  }
}
