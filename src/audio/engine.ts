import type { SynthConfig, VoiceState } from './types'
import { DEFAULT_CONFIG, PRESETS, noteToFrequency } from './utils'

interface VoiceNode {
  note: number
  oscillator: OscillatorNode
  gain: GainNode
  filter: BiquadFilterNode
  sendGain: GainNode
  active: boolean
  releaseTime: number
}

export class AudioEngine {
  private context: AudioContext
  private masterGain: GainNode
  private compressor: DynamicsCompressorNode
  private delay: DelayNode
  private delayFeedback: GainNode
  private delayWet: GainNode
  private analyser: AnalyserNode
  private voices: VoiceNode[] = []
  private config: SynthConfig

  constructor(initialConfig: SynthConfig = DEFAULT_CONFIG) {
    this.config = initialConfig
    this.context = new AudioContext({ latencyHint: 'interactive' })
    this.masterGain = this.context.createGain()
    this.masterGain.gain.value = this.config.masterVolume

    this.compressor = this.context.createDynamicsCompressor()
    this.compressor.threshold.value = -12
    this.compressor.ratio.value = 12
    this.compressor.attack.value = 0.002
    this.compressor.release.value = 0.25

    this.delay = this.context.createDelay(1)
    this.delay.delayTime.value = this.config.delay.time

    this.delayFeedback = this.context.createGain()
    this.delayFeedback.gain.value = Math.min(this.config.delay.feedback, 0.95)

    this.delayWet = this.context.createGain()
    this.delayWet.gain.value = 0.18

    this.analyser = this.context.createAnalyser()
    this.analyser.fftSize = 2048

    this.delay.connect(this.delayFeedback)
    this.delayFeedback.connect(this.delay)
    this.delay.connect(this.delayWet)

    this.masterGain.connect(this.compressor)
    this.compressor.connect(this.analyser)
    this.analyser.connect(this.context.destination)
    this.delayWet.connect(this.masterGain)
  }

  get analyserNode() {
    return this.analyser
  }

  get activeVoices() {
    return this.voices.filter((voice) => voice.active).length
  }

  get voiceStates(): VoiceState[] {
    return this.voices.map((voice) => ({ note: voice.note, active: voice.active }))
  }

  async resume() {
    if (this.context.state === 'suspended') {
      await this.context.resume()
    }
  }

  updateConfig(config: SynthConfig) {
    this.config = config
    this.masterGain.gain.setValueAtTime(config.masterVolume, this.context.currentTime)
    this.delay.delayTime.setValueAtTime(config.delay.time, this.context.currentTime)
    this.delayFeedback.gain.setValueAtTime(Math.min(config.delay.feedback, 0.95), this.context.currentTime)

    for (const voice of this.voices) {
      if (!voice.active) {
        continue
      }
      voice.filter.frequency.setValueAtTime(config.filter.cutoff, this.context.currentTime)
      voice.filter.Q.setValueAtTime(config.filter.resonance, this.context.currentTime)
      voice.oscillator.type = config.waveform
    }
  }

  getPresetNames() {
    return PRESETS.map((preset) => preset.name)
  }

  applyPreset(name: string) {
    const preset = PRESETS.find((item) => item.name === name)
    if (preset) {
      this.config = preset
      this.updateConfig(preset)
    }
  }

  noteOn(note: number) {
    if (this.context.state === 'suspended') {
      void this.context.resume()
    }

    const now = this.context.currentTime
    const activeCount = this.activeVoices
    if (activeCount >= 8) {
      const oldest = this.voices.find((voice) => voice.active)
      if (oldest) {
        this.releaseVoice(oldest)
      }
    }

    const voice = this.createVoice(note)
    this.voices.push(voice)
    this.startVoice(voice, now)
  }

  noteOff(note: number) {
    const voice = this.voices.find((voice) => voice.active && voice.note === note)
    if (!voice) {
      return
    }

    this.releaseVoice(voice)
  }

  dispose() {
    for (const voice of [...this.voices]) {
      this.releaseVoice(voice, true)
    }
    this.masterGain.disconnect()
    this.delay.disconnect()
    this.delayFeedback.disconnect()
    this.delayWet.disconnect()
    this.compressor.disconnect()
    this.analyser.disconnect()
    void this.context.close()
  }

  private createVoice(note: number): VoiceNode {
    const oscillator = this.context.createOscillator()
    const gain = this.context.createGain()
    const filter = this.context.createBiquadFilter()
    const sendGain = this.context.createGain()

    oscillator.type = this.config.waveform
    oscillator.frequency.value = noteToFrequency(note)

    gain.gain.value = 0.0001
    filter.type = 'lowpass'
    filter.frequency.value = this.config.filter.cutoff
    filter.Q.value = this.config.filter.resonance

    sendGain.gain.value = 0.22

    oscillator.connect(gain)
    gain.connect(filter)
    filter.connect(this.masterGain)
    filter.connect(sendGain)
    sendGain.connect(this.delay)

    return {
      note,
      oscillator,
      gain,
      filter,
      sendGain,
      active: false,
      releaseTime: 0,
    }
  }

  private startVoice(voice: VoiceNode, now: number) {
    const { attack, decay, sustain } = this.config.adsr
    const gain = voice.gain.gain

    gain.cancelScheduledValues(now)
    gain.setValueAtTime(0.0001, now)
    gain.exponentialRampToValueAtTime(1.0, now + Math.max(0.001, attack))
    gain.setTargetAtTime(Math.max(0.0001, sustain), now + attack, Math.max(0.001, decay))

    voice.active = true
    voice.oscillator.start(now)
    voice.oscillator.onended = () => {
      voice.active = false
    }
  }

  private releaseVoice(voice: VoiceNode, force = false) {
    if (!voice.active && !force) {
      return
    }

    const now = this.context.currentTime
    const { release } = this.config.adsr
    const gain = voice.gain.gain

    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.001, release))

    voice.releaseTime = now + Math.max(0.001, release)
    voice.active = false

    const stopAt = voice.releaseTime + 0.05
    voice.oscillator.stop(stopAt)
    void this.disconnectVoiceAfter(voice, stopAt)
  }

  private async disconnectVoiceAfter(voice: VoiceNode, stopAt: number) {
    const now = this.context.currentTime
    const delay = Math.max(stopAt - now, 0)
    await new Promise((resolve) => setTimeout(resolve, delay * 1000))
    voice.oscillator.disconnect()
    voice.gain.disconnect()
    voice.filter.disconnect()
    voice.sendGain.disconnect()
    const index = this.voices.indexOf(voice)
    if (index >= 0) {
      this.voices.splice(index, 1)
    }
  }
}
