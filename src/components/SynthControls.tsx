import type { ChangeEvent } from 'react'
import type { SynthConfig, SynthPreset } from '../audio/types'

interface SynthControlsProps {
  config: SynthConfig
  presets: SynthPreset[]
  activePresetName: string
  onConfigChange: (config: SynthConfig) => void
  onLoadPreset: (name: string) => void
  onExport: () => void
  onImport: (file: File) => Promise<void>
  errorMessage: string | null
}

export function SynthControls({
  config,
  presets,
  activePresetName,
  onConfigChange,
  onLoadPreset,
  onExport,
  onImport,
  errorMessage,
}: SynthControlsProps) {
  const handleInput = <K extends keyof SynthConfig>(key: K, value: SynthConfig[K]) => {
    onConfigChange({
      ...config,
      [key]: value,
      presetName: 'Custom',
    })
  }

  const handleAdsR = (field: keyof SynthConfig['adsr'], value: number) => {
    onConfigChange({
      ...config,
      adsr: {
        ...config.adsr,
        [field]: value,
      },
      presetName: 'Custom',
    })
  }

  const handleFilter = (field: keyof SynthConfig['filter'], value: number) => {
    onConfigChange({
      ...config,
      filter: {
        ...config.filter,
        [field]: value,
      },
      presetName: 'Custom',
    })
  }

  const handleDelay = (field: keyof SynthConfig['delay'], value: number) => {
    onConfigChange({
      ...config,
      delay: {
        ...config.delay,
        [field]: value,
      },
      presetName: 'Custom',
    })
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    await onImport(file)
    event.target.value = ''
  }

  return (
    <section className="space-y-6 rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-lg backdrop-blur-xl">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Preset</p>
          <h2 className="text-2xl font-semibold text-slate-900">Synth Profile</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={activePresetName}
            onChange={(event) => onLoadPreset(event.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-400"
          >
            <option value="Custom">Custom</option>
            {presets.map((preset) => (
              <option key={preset.name} value={preset.name}>
                {preset.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onExport}
            className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Export JSON
          </button>
          <label className="cursor-pointer rounded-2xl bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100">
            Import JSON
            <input type="file" accept="application/json" className="sr-only" onChange={handleFile} />
          </label>
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">Waveform</label>
            <select
              value={config.waveform}
              onChange={(event) => handleInput('waveform', event.target.value as SynthConfig['waveform'])}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 shadow-sm outline-none focus:border-sky-400"
            >
              <option value="sine">Sine</option>
              <option value="square">Square</option>
              <option value="sawtooth">Sawtooth</option>
              <option value="triangle">Triangle</option>
            </select>
          </div>
          <div className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">ADSR Envelope</p>
            {(['attack', 'decay', 'sustain', 'release'] as const).map((field) => (
              <div key={field} className="space-y-2">
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>{field.toUpperCase()}</span>
                  <span>{config.adsr[field].toFixed(2)}s</span>
                </div>
                <input
                  type="range"
                  min={field === 'sustain' ? 0 : 0}
                  max={field === 'sustain' ? 1 : 1}
                  step={0.01}
                  value={config.adsr[field]}
                  onChange={(event) => handleAdsR(field, Number(event.target.value))}
                  className="w-full accent-sky-500"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Filter</p>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Cutoff</span>
                <span>{Math.round(config.filter.cutoff)} Hz</span>
              </div>
              <input
                type="range"
                min="100"
                max="10000"
                step="1"
                value={config.filter.cutoff}
                onChange={(event) => handleFilter('cutoff', Number(event.target.value))}
                className="w-full accent-sky-500"
              />
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Resonance</span>
                <span>{config.filter.resonance.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="10"
                step="0.1"
                value={config.filter.resonance}
                onChange={(event) => handleFilter('resonance', Number(event.target.value))}
                className="w-full accent-sky-500"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Delay</p>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Time</span>
                <span>{config.delay.time.toFixed(2)}s</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.75"
                step="0.01"
                value={config.delay.time}
                onChange={(event) => handleDelay('time', Number(event.target.value))}
                className="w-full accent-sky-500"
              />
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Feedback</span>
                <span>{config.delay.feedback.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="0.95"
                step="0.01"
                value={config.delay.feedback}
                onChange={(event) => handleDelay('feedback', Number(event.target.value))}
                className="w-full accent-sky-500"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>Master volume</span>
          <span>{Math.round(config.masterVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={config.masterVolume}
          onChange={(event) => handleInput('masterVolume', Number(event.target.value))}
          className="w-full accent-sky-500"
        />
      </div>

      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <h3 className="text-sm font-semibold text-slate-900">Keyboard mapping</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Use the QWERTY row and adjacent keys to play notes. Common mapping includes `Z S X D C V G B H N J M` for a single octave, and `Q 2 W 3 E R 5 T 6 Y 7 U` for a higher octave.
        </p>
      </div>
    </section>
  )
}
