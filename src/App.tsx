import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useAudioEngine } from './hooks/useAudioEngine'
import { useKeyboard } from './hooks/useKeyboard'
import { Keyboard } from './components/Keyboard'
import { SynthControls } from './components/SynthControls'
import { Cascade, type CascadeHandle } from './components/Cascade'
import { Icon } from './components/Icon'
import { Library } from './components/Library'
import { Help } from './components/Help'
import { defaults, pianoKeys } from './layout'
import type { SynthConfig } from './audio/types'
import { getNoteName } from './audio/utils'

type Session = { mode: 'browse' | 'save' | 'share', sound:SynthConfig }
const media = window.matchMedia('(max-width: 760px)')
export default function App() {
  const audio = useAudioEngine()
  const {config,setConfig} = audio
  const [original,setOriginal] = useState(config)
  const [octave,setOctave] = useState(0)
  const [small,setSmall] = useState(media.matches)
  const [display,setDisplay] = useState(defaults)
  const [help,setHelp] = useState(false)
  const [session,setSession] = useState<Session|null>(null)
  const [full,setFull] = useState(false)
  const [solo,setSolo] = useState(false)
  const [dismissed,setDismissed] = useState(false)
  const savedVolume = useRef(.75)
  const waterfall = useRef<CascadeHandle>(null)
  const inputs = useKeyboard({
    octave, blocked:!!session || help, unlock:audio.unlock,
    noteOn(note,v) { audio.noteOn(note,v); waterfall.current?.start(note,v) },
    noteOff(note) { audio.noteOff(note); waterfall.current?.end(note) },
    panic() { audio.panic(); waterfall.current?.clear() },
  })
  const {midiStatus:status,midiName,midiError,held} = inputs
  const midi = status==='connected'
  const waiting = status==='waiting' || status==='connecting'
  const range = display.range==='Auto' ? (midi ? 88 : small ? 25 : 49) : Number(display.range)
  const shift = range===88 ? Math.min(2,octave) : octave
  const keys = useMemo(()=>pianoKeys(shift,range),[shift,range])
  const volume = config.masterVolume
  const warning = audio.error || midiError
  const outOfRange = held.filter(n=> n<keys[0].note || n>keys[keys.length-1].note)
  const midiText = midi ? midiName : status==='waiting' ? 'Esperando MIDI' : waiting ? 'Conectando…' : 'Conectar MIDI'
  useEffect(()=>{
    const resize=()=>setSmall(media.matches)
    const update=()=>setFull(!!document.fullscreenElement)
    const exit=(e:KeyboardEvent)=>{if(e.key==='Escape') setSolo(false)}
    document.addEventListener('fullscreenchange', update)
    media.addEventListener('change',resize)
    resize()
    window.addEventListener('keydown',exit)
    return ()=>{
      document.removeEventListener('fullscreenchange', update)
      media.removeEventListener('change',resize)
      window.removeEventListener('keydown',exit)
    }
  },[])
  useEffect(()=>{ if(shift!==octave) setOctave(shift) },[shift,octave])
  useEffect(()=>{setDismissed(false)},[warning])
  async function fullscreen() {
    if (solo) return setSolo(false)
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { setSolo(true) }
  }
  function load(sound:SynthConfig) {
    inputs.stop()
    const next = {...sound, masterVolume:volume}
    setOriginal(next)
    setConfig(next)
  }
  function setVolume(v:number) {
    if (v>0) savedVolume.current=v
    setConfig({...config,masterVolume:v})
  }
  function library(mode:Session['mode']) { setSession({mode,sound:config}) }
  return <main className={solo?'instrument solo':'instrument'} data-scene={display.scene}>
    <header className="top">
      <h1><img src="/favicon.svg" width="34" height="34" alt=""/>WebSynth</h1>
      <button className="books" title="Biblioteca de sonidos" aria-label="Biblioteca de sonidos" onClick={()=>library('browse')}>
        <Icon name="book" size={19}/><span>Biblioteca</span>
      </button>
      <div className="tools">
        <button className="midi" title={midi||waiting?'Desconectar MIDI · '+midiText:midiText}
          aria-pressed={midi || waiting} onClick={()=>{setDismissed(false);void inputs.toggleMidi()}}>
          <Icon name="midi" size={19}/><span>{midiText}</span><b>MIDI</b>{(waiting || midi) && <i/>}
        </button>
        <div className="volume">
          <button title={volume?'Silenciar':'Activar sonido'} onClick={()=>setVolume(volume ? 0 : savedVolume.current)}>
            <Icon name={volume?'volume':'muted'} size={20}/>
          </button>
          <input type="range" min="0" max="1" step=".01" aria-label="Volumen" value={volume}
            style={{'--vol':volume*100+'%'} as CSSProperties} onChange={e=>setVolume(+e.target.value)} />
          <output>{Math.round(volume*100)}%</output>
        </div>
        <button title="Cómo tocar" aria-label="Cómo tocar" className="help" onClick={()=>setHelp(true)}><Icon name="question" size={21}/></button>
        <a className="github-profile" href="https://github.com/GermanLaste" target="_blank" rel="noopener noreferrer"
          title="Germán Laste en GitHub" aria-label="@GermanLaste en GitHub (se abre en otra pestaña)">
          <Icon name="github" size={21}/><span>@GermanLaste</span>
        </a>
      </div>
    </header>

    <div className="stage">
      <section className="view" aria-label="Cascada de notas">
        <div className="mountains"/>
        <div className="gridlines" style={{backgroundSize:(keys.find(k=>!k.black)!.width*100)+'% 100%'}}/>
        <Cascade ref={waterfall} keys={keys} options={display}/>
        <div className="overlay">
          <div className="octaves glass">
            <button aria-label="Bajar octava" disabled={shift<=-3} onClick={()=>setOctave(shift-1)}><Icon name="minus" size={16}/></button>
            <span>Octava <b>{shift>0?'+':''}{shift}</b></span>
            <button aria-label="Subir octava" disabled={shift>=(range===88?2:3)} onClick={()=>setOctave(shift+1)}><Icon name="plus" size={16}/></button>
          </div>
          <button className="glass sustain" aria-pressed={inputs.sustain} title="Pedal de sustain · Espacio" onClick={inputs.toggleSustain}>
            <i/>Sustain
          </button>
          <button className="glass letters" aria-pressed={display.letters} aria-label="Mostrar atajos" title="Mostrar atajos"
            onClick={()=>setDisplay({...display,letters:!display.letters})}><Icon name="keys" size={19}/></button>
          <button className="glass" title={full||solo?'Salir de pantalla completa':'Pantalla completa'} onClick={fullscreen}>
            <Icon name={full||solo?'shrink':'full'}/>
          </button>
        </div>
        {warning && !dismissed && <button className="notice" role="alert" onClick={()=>setDismissed(true)}>{warning}<Icon name="close"/></button>}
        {outOfRange.length>0 && <output className="outside">{outOfRange.map(getNoteName).join(' · ')} fuera de vista</output>}
      </section>
      <Keyboard keys={keys} held={held} letters={display.letters} press={inputs.press} slide={inputs.slide} release={inputs.release}/>
    </div>
    <SynthControls config={session?.sound??config} original={original} set={setConfig} load={load} save={()=>library('save')}
      share={()=>library('share')} display={display} setDisplay={setDisplay} analyser={audio.analyserNode} playing={audio.activeVoices>0}/>
    {session && <Library mode={session.mode} config={session.sound} onClose={()=>setSession(null)} onLoad={load}
      onPreview={sound=>{
        setConfig({...sound,masterVolume:session.sound.masterVolume})
        for(const note of [60,64,67]) audio.noteOn(note,.65)
      }}
      onStopPreview={()=>{audio.panic();setConfig(session.sound)}}/>}
    {help && <Help close={()=>setHelp(false)} />}
  </main>
}
