import type { ADSR, DelaySettings, FilterSettings, SynthConfig, SynthExportPayload, SynthPreset, Waveform } from './types'

export const DEFAULT_CONFIG: SynthConfig = {
  waveform: 'sawtooth',
  adsr: {
    attack: 0.05,
    decay: 0.15,
    sustain: 0.75,
    release: 0.4,
  },
  filter: {
    cutoff: 1800,
    resonance: 1.8,
  },
  delay: {
    time: 0.28,
    feedback: 0.35,
  },
  masterVolume: 0.8,
  presetName: 'Custom',
}

export const PRESETS: SynthPreset[] = [
  {
    name: 'Lead 80s',
    description: 'Bright sawtooth lead with moderate delay and resonance.',
    waveform: 'sawtooth',
    adsr: {
      attack: 0.05,
      decay: 0.18,
      sustain: 0.78,
      release: 0.28,
    },
    filter: {
      cutoff: 1600,
      resonance: 2.2,
    },
    delay: {
      time: 0.24,
      feedback: 0.34,
    },
    masterVolume: 0.82,
    presetName: 'Lead 80s',
  },
  {
    name: 'Bass Sub',
    description: 'Warm low-end sub bass with soft filter and sparse delay.',
    waveform: 'sine',
    adsr: {
      attack: 0.03,
      decay: 0.2,
      sustain: 0.9,
      release: 0.3,
    },
    filter: {
      cutoff: 900,
      resonance: 1.1,
    },
    delay: {
      time: 0.18,
      feedback: 0.18,
    },
    masterVolume: 0.78,
    presetName: 'Bass Sub',
  },
  {
    name: 'Pad Suave',
    description: 'Smooth pad with gentle attack, lush filter, and ambient delay.',
    waveform: 'triangle',
    adsr: {
      attack: 0.38,
      decay: 0.45,
      sustain: 0.65,
      release: 1.05,
    },
    filter: {
      cutoff: 1300,
      resonance: 1.6,
    },
    delay: {
      time: 0.34,
      feedback: 0.4,
    },
    masterVolume: 0.72,
    presetName: 'Pad Suave',
  },
]

export const KEYBOARD_MAPPING: Record<string, number> = {
  z: 60,
  s: 61,
  x: 62,
  d: 63,
  c: 64,
  v: 65,
  g: 66,
  b: 67,
  h: 68,
  n: 69,
  j: 70,
  m: 71,
  q: 72,
  '2': 73,
  w: 74,
  '3': 75,
  e: 76,
  r: 77,
  '5': 78,
  t: 79,
  '6': 80,
  y: 81,
  '7': 82,
  u: 83,
}

export const getNoteName = (note: number) => {
  const scale = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const pitch = note % 12
  const octave = Math.floor(note / 12) - 1
  return `${scale[pitch]}${octave}`
}

export const noteToFrequency = (note: number) => 440 * Math.pow(2, (note - 69) / 12)

export const isValidSynthConfig = (value: unknown): value is SynthConfig => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>
  const waveform = candidate.waveform
  const adsr = candidate.adsr
  const filter = candidate.filter
  const delay = candidate.delay
  const masterVolume = candidate.masterVolume
  const presetName = candidate.presetName

  const waveformValues: Waveform[] = ['sine', 'square', 'sawtooth', 'triangle']

  return (
    typeof waveform === 'string' && waveformValues.includes(waveform as Waveform) &&
    isValidAdsr(adsr) &&
    isValidFilter(filter) &&
    isValidDelay(delay) &&
    typeof masterVolume === 'number' &&
    masterVolume >= 0 &&
    masterVolume <= 1 &&
    typeof presetName === 'string'
  )
}

const isValidAdsr = (value: unknown): value is ADSR => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.attack === 'number' && candidate.attack >= 0 &&
    typeof candidate.decay === 'number' && candidate.decay >= 0 &&
    typeof candidate.sustain === 'number' && candidate.sustain >= 0 && candidate.sustain <= 1 &&
    typeof candidate.release === 'number' && candidate.release >= 0
  )
}

const isValidFilter = (value: unknown): value is FilterSettings => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.cutoff === 'number' && candidate.cutoff > 0 &&
    typeof candidate.resonance === 'number' && candidate.resonance >= 0
  )
}

const isValidDelay = (value: unknown): value is DelaySettings => {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.time === 'number' && candidate.time >= 0 &&
    typeof candidate.feedback === 'number' && candidate.feedback >= 0 && candidate.feedback <= 0.95
  )
}

export const buildExportPayload = (config: SynthConfig): SynthExportPayload => ({
  version: '1.0',
  config,
})

export const parseImportPayload = (raw: string): SynthConfig => {
  const parsed = JSON.parse(raw) as unknown
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON payload')
  }

  const candidate = parsed as Record<string, unknown>
  const config = candidate.config ?? parsed

  if (!isValidSynthConfig(config)) {
    throw new Error('JSON does not match synth configuration schema')
  }

  return config
}
