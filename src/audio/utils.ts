import type { Instrument, SynthConfig, SynthExportPayload, SynthPreset, Waveform } from './types'

export const DEFAULT_CONFIG: SynthConfig = {
  model: 'grand',
  brightness: 0.64,
  body: 0.62,
  reverb: 0.24,
  echo: 0,
  waveform: 'sine',
  adsr: { attack: 0.004, decay: 0.38, sustain: 0.72, release: 0.52 },
  filter: { cutoff: 9600, resonance: 0 },
  delay: { time: 0.3, feedback: 0.32 },
  masterVolume: 0.75,
  presetName: 'Piano de cola',
}

function preset(name: string, description: string, settings: Partial<SynthConfig> = {}): SynthPreset {
  return { ...DEFAULT_CONFIG, ...settings, presetName: name, name, description }
}

export const PRESETS: SynthPreset[] = [
  preset(DEFAULT_CONFIG.presetName, 'Graves redondos y agudos claros en una sala amplia.'),
  preset('Piano vertical', 'Cuerdas cortas, ataque definido y una sala pequeña.', {
    model: 'upright', brightness: 0.73, body: 0.44, reverb: 0.12,
    adsr: { attack: 0.003, decay: 0.26, sustain: 0.67, release: 0.31 },
  }),
  preset('Piano de fieltro', 'Martillos suaves y un tono íntimo, con poca sala.', {
    model: 'felt', brightness: 0.32, body: 0.71, reverb: 0.16,
    adsr: { attack: 0.012, decay: 0.48, sustain: 0.76, release: 0.76 },
    filter: { cutoff: 5800, resonance: 0 },
  }),
  preset('Cola brillante', 'Ataque rápido y agudos presentes para destacar la melodía.', {
    brightness: 0.91, body: 0.39, reverb: 0.19,
    adsr: { attack: 0.002, decay: 0.29, sustain: 0.65, release: 0.42 },
  }),
  preset('Piano nocturno', 'Cuerdas cálidas, un eco sutil y una cola envolvente.', {
    brightness: 0.43, body: 0.69, reverb: 0.61, echo: 0.16,
    adsr: { attack: 0.009, decay: 0.63, sustain: 0.85, release: 1.74 },
    delay: { time: 0.42, feedback: 0.38 },
  }),
  preset('Piano eléctrico', 'Láminas metálicas con un ataque de campana y eco estéreo.', {
    model: 'electric', brightness: 0.55, body: 0.65, reverb: 0.27, echo: 0.21,
    adsr: { attack: 0.005, decay: 0.4, sustain: 0.8, release: 0.62 },
    delay: { time: 0.27, feedback: 0.24 },
  }),
  preset('Lead 80s', 'Diente de sierra brillante con resonancia y eco.', {
    model: 'synth', waveform: 'sawtooth', brightness: 0.5, body: 0.5, reverb: 0, echo: 0.08,
    adsr: { attack: 0.05, decay: 0.18, sustain: 0.78, release: 0.28 },
    filter: { cutoff: 1600, resonance: 2.2 },
    delay: { time: 0.24, feedback: 0.34 },
  }),
  preset('Bass Sub', 'Onda senoidal profunda con filtro suave.', {
    model: 'synth', waveform: 'sine', brightness: 0.5, body: 0.5, reverb: 0, echo: 0.08,
    adsr: { attack: 0.03, decay: 0.2, sustain: 0.9, release: 0.3 },
    filter: { cutoff: 900, resonance: 1.1 },
    delay: { time: 0.18, feedback: 0.18 },
  }),
  preset('Pad Suave', 'Onda triangular con ataque lento y un eco amplio.', {
    model: 'synth', waveform: 'triangle', brightness: 0.5, body: 0.5, reverb: 0, echo: 0.08,
    adsr: { attack: 0.38, decay: 0.45, sustain: 0.65, release: 1.05 },
    filter: { cutoff: 1300, resonance: 1.6 },
    delay: { time: 0.34, feedback: 0.4 },
  }),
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

const models: Instrument[] = ['grand', 'upright', 'felt', 'electric', 'synth']
const waves: Waveform[] = ['sine', 'square', 'sawtooth', 'triangle']
const within = (value: unknown, low = 0, high = 1) =>
  typeof value === 'number' && value >= low && value <= high

const legacy = { model: 'synth', brightness: 0.5, body: 0.5, reverb: 0, echo: 0.08 }

export function isValidSynthConfig(value: unknown): value is SynthConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const c = value as Partial<SynthConfig>
  return (
    typeof c.presetName === 'string' && c.presetName.trim().length > 0 &&
    c.presetName.length <= 40 && !/[\p{Cc}\p{Cf}]/u.test(c.presetName) &&
    c.model !== undefined && models.includes(c.model) &&
    c.waveform !== undefined && waves.includes(c.waveform) &&
    within(c.brightness) && within(c.body) && within(c.reverb) && within(c.echo) &&
    within(c.masterVolume) && within(c.adsr?.attack) && within(c.adsr?.decay, 0, 3) &&
    within(c.adsr?.sustain) && within(c.adsr?.release, 0, 4) &&
    within(c.filter?.cutoff, 100, 10000) && within(c.filter?.resonance, 0, 10) &&
    within(c.delay?.time, 0, 0.75) && within(c.delay?.feedback, 0, 0.95)
  )
}

// Reconstruct the public format. Keep UI metadata and arbitrary JSON out of shared presets.
function normalize(value: unknown): SynthConfig {
  if (!isValidSynthConfig(value)) throw new Error('El formato o los valores del preset no son válidos.')
  const { model, brightness, body, reverb, echo, waveform, masterVolume, presetName } = value
  const { attack, decay, sustain, release } = value.adsr
  const { cutoff, resonance } = value.filter
  const { time, feedback } = value.delay
  return {
    model, brightness, body, reverb, echo, waveform, masterVolume, presetName: presetName.trim(),
    adsr: { attack, decay, sustain, release },
    filter: { cutoff, resonance },
    delay: { time, feedback },
  }
}

export const buildExportPayload = (config: SynthConfig): SynthExportPayload => ({
  version: '2.0', config: normalize(config),
})

export function parseImportPayload(raw: string): SynthConfig {
  if (raw.length > 16384) throw new Error('El archivo es demasiado grande para un preset.')
  const input: unknown = JSON.parse(raw)
  if (!input || typeof input !== 'object') throw new Error('Se esperaba un preset de WebSynth.')
  const version = 'version' in input ? input.version : undefined
  if (version !== undefined && version !== '1.0' && version !== '2.0') {
    throw new Error('Versión de preset incompatible.')
  }
  const config = 'config' in input ? input.config : input
  if (version !== '2.0' && config && typeof config === 'object' &&
    !Object.keys(legacy).some(key => key in config)) {
    return normalize({ ...config, ...legacy })
  }
  return normalize(config)
}
