import type { Instrument, SynthConfig } from './types'
import { DEFAULT_CONFIG, noteToFrequency } from './utils'

export const POLYPHONY = 24

interface Voice {
  pitch: number
  primary: OscillatorNode
  envelope: GainNode
  sources: AudioScheduledSourceNode[]
  nodes: AudioNode[]
  peakAt: number
  piano: boolean
}

interface Model {
  partials: number[]
  stiffness: number
  spread: number
  ring: number
  hammer: number
}

// Relative amplitudes at the hammer strike. A tine has a strong, short metallic overtone.
const models: Record<Exclude<Instrument, 'synth'>, Model> = {
  grand: {
    partials: [1, .67, .46, .34, .23, .13, .055, .024, .064, .078, .055, .03, .024, .014],
    stiffness: .00026, spread: 1.45, ring: 12, hammer: .33,
  },
  upright: {
    partials: [.84, .8, .47, .24, .08, .03, .14, .18, .08, .05, .012, .04],
    stiffness: .00054, spread: 3.1, ring: 8.4, hammer: .47,
  },
  felt: {
    partials: [1, .46, .25, .09, .045, .026, .012, .006],
    stiffness: .00032, spread: 1.2, ring: 9.6, hammer: .16,
  },
  electric: {
    partials: [1, .16, .24, .055, .038, .021, .013],
    stiffness: .00003, spread: 0, ring: 10.4, hammer: .04,
  },
}

// Short excitation for the hammers and a diffuse stereo room impulse, generated once.
function noise(ctx: AudioContext, room: boolean) {
  const frames = Math.floor(ctx.sampleRate * (room ? 2.2 : .045))
  const buffer = ctx.createBuffer(room ? 2 : 1, frames, ctx.sampleRate)
  const start = room ? Math.floor(ctx.sampleRate * .016) : 0
  const falloff = Math.exp(-7 / frames)
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const samples = buffer.getChannelData(ch)
    let tail = 1
    let last = 0
    for (let i = start; i < frames; i++) {
      const random = Math.random() * 2 - 1
      last = room ? .67 * last + .33 * random : random
      samples[i] = last * tail
      tail *= falloff
    }
  }
  return buffer
}

function disconnect(nodes: AudioNode[]) {
  for (const node of nodes) node.disconnect()
}

export class AudioEngine {
  private context = new AudioContext({ latencyHint: 'interactive' })
  private filter = this.context.createBiquadFilter()
  private body = this.context.createBiquadFilter()
  private treble = this.context.createBiquadFilter()
  private bus = this.context.createGain()
  private limiter = this.context.createWaveShaper()
  private master = this.context.createGain()
  readonly analyserNode = this.context.createAnalyser()
  private impulse = noise(this.context, true)
  private hammer = noise(this.context, false)
  private reverb = this.context.createConvolver()
  private roomSend = this.context.createGain()
  private delay = this.context.createDelay(1)
  private feedback = this.context.createGain()
  private delaySend = this.context.createGain()
  private active = new Map<number, Voice>()
  private tails = new Set<Voice>()
  private config: SynthConfig
  private onChange: (count: number) => void

  constructor(initial = DEFAULT_CONFIG, onChange: (count: number) => void = () => {}) {
    this.config = initial
    this.onChange = onChange
    this.body.type = 'lowshelf'
    this.body.frequency.value = 430
    this.treble.type = 'highshelf'
    this.treble.frequency.value = 1750
    this.filter.connect(this.body).connect(this.treble)
    this.treble.connect(this.bus)
    this.treble.connect(this.roomSend)
    this.treble.connect(this.delaySend)
    this.connectEffects()

    // Keep the normal playing range linear. The soft knee catches stacked peaks
    // without adding compressor look-ahead or altering the first hammer transient.
    this.bus.gain.value = .4
    this.limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const input = (i - 1024) / 256
      if (Math.abs(input) <= .42) return input
      return Math.sign(input) * (.42 + .54 * Math.tanh((Math.abs(input) - .42) / .54))
    })
    this.bus.connect(this.limiter).connect(this.master)
    this.master.connect(this.analyserNode).connect(this.context.destination)
    this.updateConfig(initial, true)
  }

  private connectEffects() {
    this.reverb.buffer = this.impulse
    this.roomSend.connect(this.reverb).connect(this.bus)
    this.delaySend.connect(this.delay).connect(this.feedback).connect(this.delay)
    this.delay.connect(this.bus)
  }

  async resume() {
    if (this.context.state !== 'running') await this.context.resume()
  }

  get activeVoices() {
    return this.active.size
  }

  updateConfig(config: SynthConfig, initial = false) {
    const change = (param: AudioParam, value: number) => {
      if (initial) param.value = value
      else param.setTargetAtTime(value, this.context.currentTime, .012)
    }
    change(this.master.gain, config.masterVolume)
    change(this.filter.frequency, config.filter.cutoff)
    change(this.filter.Q, config.filter.resonance)
    change(this.body.gain, (config.body - .5) * 16)
    change(this.treble.gain, (config.brightness - .5) * 24)
    change(this.roomSend.gain, config.reverb * 1.25)
    change(this.delay.delayTime, config.delay.time)
    change(this.feedback.gain, config.delay.feedback)
    change(this.delaySend.gain, config.delay.time > 0 ? config.echo * .5 : 0)

    if (config.model === 'synth' && this.config.waveform !== config.waveform) {
      for (const voice of this.active.values()) {
        if (!voice.piano) voice.primary.type = config.waveform
      }
    }
    this.config = config
  }

  noteOn(pitch: number, velocity = .78) {
    if (!Number.isInteger(pitch) || pitch < 0 || pitch > 127 || !Number.isFinite(velocity)) return
    if (velocity <= 0) return this.noteOff(pitch)
    const ctx = this.context
    const frequency = noteToFrequency(pitch)
    if (frequency >= ctx.sampleRate * .48) return
    const now = ctx.currentTime
    if (this.active.has(pitch)) this.release(pitch, .025)
    if (this.active.size >= POLYPHONY) {
      const oldest = this.active.keys().next().value
      if (oldest !== undefined) this.release(oldest, .015)
    }

    const { adsr, model, waveform } = this.config
    const primary = ctx.createOscillator()
    primary.frequency.value = frequency
    const envelope = ctx.createGain()
    const pan = ctx.createStereoPanner()
    const piano = model !== 'synth'
    pan.pan.value = piano ? Math.max(-.44, Math.min(.44, (pitch - 60) / 96)) : 0
    envelope.connect(pan).connect(this.filter)
    const peakAt = now + Math.max(adsr.attack, .001)
    const voice: Voice = {
      pitch, primary, envelope, sources: [primary], nodes: [envelope, pan], peakAt, piano,
    }
    const intensity = Math.min(velocity, 1)
    const peak = (piano ? .166 : .205) * intensity ** 1.25
    envelope.gain.setValueAtTime(0, now)
    envelope.gain.linearRampToValueAtTime(peak, peakAt)
    envelope.gain.setTargetAtTime(peak * adsr.sustain, peakAt, Math.max(.001, adsr.decay))

    if (model === 'synth') {
      primary.type = waveform
      primary.connect(envelope)
      primary.start(now)
    } else {
      this.strike(voice, model, frequency, intensity, now)
    }
    primary.onended = () => this.forget(voice)
    this.active.set(pitch, voice)
    this.onChange(this.active.size)
  }

  private strike(voice: Voice, model: Exclude<Instrument, 'synth'>, f: number, velocity: number, now: number) {
    const ctx = this.context
    const spec = models[model]
    const { pitch, primary, peakAt, envelope } = voice
    const bass = Math.max(0, (55 - pitch) / 36)
    const treble = Math.max(0, (pitch - 60) / 48)
    const stiffness = spec.stiffness * (1 + 4 * bass ** 2 + 9 * treble ** 3)
    const ring = Math.max(1.2, spec.ring * 2 ** ((60 - pitch) / 22))
    const end = peakAt + Math.min(21, ring)
    const partial = (hz: number, level: number, duration: number, osc?: OscillatorNode) => {
      if (hz >= ctx.sampleRate * .48) return
      const source = osc ?? ctx.createOscillator()
      if (!osc) voice.sources.push(source)
      const amp = ctx.createGain()
      voice.nodes.push(amp)
      source.frequency.value = hz
      amp.gain.value = level
      amp.gain.setValueAtTime(level, peakAt)
      const stopAt = Math.min(end, peakAt + duration)
      amp.gain.exponentialRampToValueAtTime(.000001, stopAt)
      source.connect(amp).connect(envelope)
      source.start(now)
      source.stop(osc ? end : stopAt)
    }

    // A stiff string stretches the upper modes. Normalize to keep the first one in tune.
    const spread = pitch < 34 ? 0 : spec.spread
    spec.partials.forEach((amplitude, index) => {
      const k = index + 1
      const hz = f * k * Math.sqrt((1 + stiffness * k * k) / (1 + stiffness))
      const level = amplitude * (1 + bass * Math.min(1, index * .45)) *
        (.42 + velocity * .8) ** Math.min(3, index * .65)
      const lifetime = ring / (1 + .38 * index ** 1.28)
      if (spread && k <= 2) {
        // Slightly detuned neighbours take over as the struck string dies away.
        partial(hz, level * .60, lifetime * .7, index === 0 ? primary : undefined)
        partial(hz * 2 ** (spread / 1200), level * .25, lifetime)
        partial(hz * 2 ** (-spread * .82 / 1200), level * .15, lifetime * .94)
      } else {
        partial(hz, level, lifetime, index === 0 ? primary : undefined)
      }
    })
    if (model === 'electric') partial(f * 4.16, .68 * velocity ** 2, 1.16)
    const hit = ctx.createBufferSource()
    const band = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    hit.buffer = this.hammer
    band.type = 'bandpass'
    band.frequency.value = Math.min(7400, 700 + 2.6 * f + 1700 * velocity)
    gain.gain.value = spec.hammer * velocity
    hit.connect(band).connect(gain).connect(envelope)
    hit.start(peakAt - .001)
    voice.sources.push(hit)
    voice.nodes.push(band, gain)
  }

  noteOff(pitch: number) {
    this.release(pitch, this.config.adsr.release)
  }

  private release(pitch: number, duration: number) {
    const voice = this.active.get(pitch)
    if (!voice) return
    this.active.delete(pitch)
    // Bound release tails independently of held notes, including rapid retriggers.
    const oldestTail = this.tails.values().next().value
    if (this.tails.size >= POLYPHONY && oldestTail) this.forget(oldestTail)
    this.tails.add(voice)
    const now = this.context.currentTime
    // A short tap may begin and end in the same audio quantum during startup.
    const releaseAt = Math.max(now, Math.min(voice.peakAt, now + .008))
    const gain = voice.envelope.gain
    if (typeof gain.cancelAndHoldAtTime === 'function') {
      gain.cancelAndHoldAtTime(releaseAt)
    } else {
      const level = gain.value
      gain.cancelScheduledValues(now)
      gain.setValueAtTime(level, now)
    }
    const fade = Math.max(.012, duration)
    gain.setTargetAtTime(0, releaseAt, fade / 7)
    voice.primary.stop(releaseAt + fade)
    this.onChange(this.active.size)
  }

  private forget(voice: Voice) {
    voice.primary.onended = null
    if (this.active.get(voice.pitch) === voice) {
      this.active.delete(voice.pitch)
      this.onChange(this.active.size)
    }
    this.tails.delete(voice)
    for (const source of voice.sources) source.stop()
    disconnect(voice.sources)
    disconnect(voice.nodes)
  }

  private stopAll() {
    for (const voice of [...this.active.values(), ...this.tails]) this.forget(voice)
  }

  panic() {
    this.stopAll()
    // Discard echoes and the room's history without closing the unlocked AudioContext.
    disconnect([this.roomSend, this.delaySend, this.feedback, this.reverb, this.delay])
    this.reverb = this.context.createConvolver()
    this.delay = this.context.createDelay(1)
    this.delay.delayTime.value = this.config.delay.time
    this.connectEffects()
  }

  dispose() {
    this.onChange = () => {}
    this.stopAll()
    disconnect([this.filter, this.body, this.treble, this.roomSend, this.delaySend, this.reverb,
      this.delay, this.feedback, this.bus, this.limiter, this.master, this.analyserNode])
    void this.context.close()
  }
}
