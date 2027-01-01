export type Waveform = 'sine' | 'square' | 'sawtooth' | 'triangle'
export type Instrument = 'grand' | 'upright' | 'felt' | 'electric' | 'synth'

export interface ADSR {
  attack: number
  decay: number
  sustain: number
  release: number
}

export interface FilterSettings {
  cutoff: number
  resonance: number
}

export interface DelaySettings {
  time: number
  feedback: number
}

export interface SynthConfig {
  model: Instrument
  brightness: number
  body: number
  reverb: number
  echo: number
  waveform: Waveform
  adsr: ADSR
  filter: FilterSettings
  delay: DelaySettings
  masterVolume: number
  presetName: string
}

export interface SynthPreset extends SynthConfig {
  name: string
  description: string
}

export interface SynthExportPayload {
  version: '2.0'
  config: SynthConfig
}
