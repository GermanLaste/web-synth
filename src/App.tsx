import { useEffect, useMemo, useState } from 'react'
import { DesktopWarning } from './components/DesktopWarning'
import { SynthControls } from './components/SynthControls'
import { Visualizer } from './components/Visualizer'
import { VoiceStatus } from './components/VoiceStatus'
import { useAudioEngine } from './hooks/useAudioEngine'
import { useKeyboard } from './hooks/useKeyboard'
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

  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      const mobileUserAgent = /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent)
      setIsMobile(mobileUserAgent || window.innerWidth < 820)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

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

  useKeyboard(!isMobile, noteOn, noteOff)

  return (
    <main className="min-h-screen px-4 py-6 text-slate-900 sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <header className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-lg backdrop-blur-xl">
            <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Web Synthesizer</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Desktop polyphonic synth with Web Audio and Canvas visualization
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">
              Play with a physical QWERTY keyboard, shape sound with ADSR, filter and delay,
              and visualize the waveform and FFT spectrum in real time.
            </p>
          </div>
        </header>

        <DesktopWarning visible={isMobile} />

        <section className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
          <div className="space-y-6">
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
            <VoiceStatus activeVoices={activeVoices} limitReached={activeVoices >= 8} />
          </div>
          <Visualizer analyserNode={analyserNode} active={activeVoices > 0} />
        </section>
      </div>
    </main>
  )
}

export default App
