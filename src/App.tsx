import { useMemo } from 'react'
import { Keyboard } from './components/Keyboard'
import { SynthControls } from './components/SynthControls'
import { Visualizer } from './components/Visualizer'
import { VoiceStatus } from './components/VoiceStatus'
import { useAudioEngine } from './hooks/useAudioEngine'
import { PRESETS } from './audio/utils'

function App() {
  const {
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
  } = useAudioEngine()

  const presetName = useMemo(() => {
    return PRESETS.some((preset) => preset.name === config.presetName)
      ? config.presetName
      : 'Custom'
  }, [config.presetName])

  const handleConfigChange = (updatedConfig: typeof config) => {
    setConfig({
      ...updatedConfig,
      presetName: PRESETS.some((preset) => preset.name === updatedConfig.presetName)
        ? updatedConfig.presetName
        : 'Custom',
    })
  }

  const handleExport = () => {
    const json = exportConfig()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'web-synth-config.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async (file: File) => {
    const text = await file.text()
    try {
      await importConfig(text)
    } catch {
      // Errors are surfaced by useAudioEngine through error state.
    }
  }

  const handleLoadPreset = (name: string) => {
    loadPreset(name)
  }

  return (
    <main className="min-h-screen px-4 py-6 text-slate-900 sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Web Synth</h1>
            <p className="mt-2 text-sm text-slate-600">
              Hold the keys below or play with your keyboard. Try Z + C + B for a C major chord.
            </p>
          </div>
          <VoiceStatus activeVoices={activeVoices} limitReached={activeVoices >= 8} />
        </header>

        <Keyboard noteOn={noteOn} noteOff={noteOff} />
        <section className="grid items-start gap-5 lg:grid-cols-[1.3fr_0.9fr]">
          <div className="min-w-0 max-lg:order-last">
            <SynthControls
              config={config}
              presets={presetList}
              activePresetName={presetName}
              onConfigChange={handleConfigChange}
              onLoadPreset={handleLoadPreset}
              onExport={handleExport}
              onImport={handleImport}
              errorMessage={error}
            />
          </div>
          <Visualizer analyserNode={analyserNode} active={activeVoices > 0} />
        </section>
      </div>
    </main>
  )
}

export default App
