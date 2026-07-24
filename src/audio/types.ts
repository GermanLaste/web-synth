export type Waveform = 'sine' | 'square' | 'sawtooth' | 'triangle'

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
  version: '1.0'
  config: SynthConfig
}

export interface VoiceState {
  note: number
  active: boolean
}
