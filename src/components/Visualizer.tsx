import { useEffect, useRef } from 'react'

interface VisualizerProps {
  analyserNode: AnalyserNode | null
  active: boolean
}

const CANVAS_WIDTH = 520
const CANVAS_HEIGHT = 180

export function Visualizer({ analyserNode, active }: VisualizerProps) {
  const waveformRef = useRef<HTMLCanvasElement | null>(null)
  const spectrumRef = useRef<HTMLCanvasElement | null>(null)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    if (!analyserNode || !active) {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
      return undefined
    }

    const waveformCanvas = waveformRef.current
    const spectrumCanvas = spectrumRef.current
    if (!waveformCanvas || !spectrumCanvas) {
      return undefined
    }

    const waveformCtx = waveformCanvas.getContext('2d')
    const spectrumCtx = spectrumCanvas.getContext('2d')
    if (!waveformCtx || !spectrumCtx) {
      return undefined
    }

    const timeData = new Uint8Array(analyserNode.fftSize)
    const freqData = new Uint8Array(analyserNode.frequencyBinCount)

    const draw = () => {
      if (!waveformCtx || !spectrumCtx) {
        return
      }

      analyserNode.getByteTimeDomainData(timeData)
      analyserNode.getByteFrequencyData(freqData)

      waveformCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      waveformCtx.fillStyle = '#0f172a'
      waveformCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      waveformCtx.lineWidth = 2
      waveformCtx.strokeStyle = '#38bdf8'
      waveformCtx.beginPath()

      const sliceWidth = CANVAS_WIDTH / timeData.length
      let x = 0
      for (let i = 0; i < timeData.length; i += 1) {
        const v = timeData[i] / 128.0
        const y = (v * CANVAS_HEIGHT) / 2
        if (i === 0) {
          waveformCtx.moveTo(x, y)
        } else {
          waveformCtx.lineTo(x, y)
        }
        x += sliceWidth
      }
      waveformCtx.stroke()

      spectrumCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      spectrumCtx.fillStyle = '#0f172a'
      spectrumCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      const barWidth = CANVAS_WIDTH / freqData.length

      for (let i = 0; i < freqData.length; i += 1) {
        const barHeight = (freqData[i] / 255) * CANVAS_HEIGHT
        const hue = (i / freqData.length) * 240
        spectrumCtx.fillStyle = `hsl(${hue}, 85%, 65%)`
        spectrumCtx.fillRect(i * barWidth, CANVAS_HEIGHT - barHeight, barWidth, barHeight)
      }

      frameRef.current = requestAnimationFrame(draw)
    }

    frameRef.current = requestAnimationFrame(draw)

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
    }
  }, [analyserNode, active])

  return (
    <section className="grid min-w-0 grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-1">
      <div className="rounded-3xl border border-slate-200 min-w-0 bg-slate-950/90 p-3 sm:p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between text-xs sm:text-sm text-slate-300">
          <span>Oscilloscope</span>
          <span className="hidden sm:inline">{active ? 'Live' : 'Idle'}</span>
        </div>
        <canvas
          ref={waveformRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="w-full rounded-2xl bg-slate-950"
        />
      </div>
      <div className="rounded-3xl border border-slate-200 min-w-0 bg-slate-950/90 p-3 sm:p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between text-xs sm:text-sm text-slate-300">
          <span>Spectrum FFT</span>
          <span className="hidden sm:inline">{active ? 'Dynamic' : 'Static'}</span>
        </div>
        <canvas
          ref={spectrumRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="w-full rounded-2xl bg-slate-950"
        />
      </div>
    </section>
  )
}
