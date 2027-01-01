import { useRef, useState, type CSSProperties } from 'react'
import { PRESETS } from '../audio/utils'
import type { SynthConfig } from '../audio/types'
import { defaults, type DisplayOptions } from '../layout'
import { Visualizer } from './Visualizer'
import { Icon } from './Icon'

type DialProps = {
  label:string, value:number, original:number, change:(v:number)=>void,
  min?:number, max?:number, step?:number, unit?:string, curve?:number
}
function Dial({label,value,original,change,min=0,max=1,step=.01,unit='%',curve=1}:DialProps) {
  const drag = useRef<{x:number,y:number,p:number}|null>(null)
  const ratio = ((value-min)/(max-min))**(1/curve)
  const edit = (v:number) => change(+Math.min(max,Math.max(min,Math.round(v/step)*step)).toFixed(4))
  const display = unit==='%' ? Math.round(value*100)+'%' :
    unit==='s' && value<.1 ? Math.round(value*1000)+' ms' : +value.toFixed(3)+' '+unit
  return <div className="dial">
    <span>{label}</span>
    <div role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max}
      aria-valuenow={value} aria-valuetext={display} title={label + ' · Arrastrá o usá las flechas. Doble clic para restablecer.'}
      className="knob" style={{'--arc':ratio*270+'deg'} as CSSProperties}
      onPointerDown={e=>{
        if(e.button!==0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current={x:e.clientX,y:e.clientY,p:ratio}
      }}
      onPointerMove={e=>{
        const d=drag.current
        if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return
        const p=Math.max(0,Math.min(1,d.p+(d.y-e.clientY+e.clientX-d.x)/135))
        edit(min+(max-min)*p**curve)
      }}
      onLostPointerCapture={()=>{ drag.current=null }}
      onDoubleClick={()=>change(original)}
      onKeyDown={e=>{
        const delta = e.shiftKey ? step*10 : step
        const changes:Record<string,number>={ArrowRight:value+delta,ArrowUp:value+delta,ArrowLeft:value-delta,ArrowDown:value-delta,Home:min,End:max,PageUp:value+10*step,PageDown:value-10*step}
        if(Object.hasOwn(changes,e.key)){e.preventDefault(); edit(changes[e.key])}
      }}>
      <div className="face"><i /></div>
    </div>
    <output>{display}</output>
  </div>
}

const tabs = [['Sonido','sliders'],['Avanzado','tune'],['Cascada','falls'],['Analizador','wave']] as const
interface Props {
  config: SynthConfig
  original: SynthConfig
  set: (cfg:SynthConfig)=>void
  load: (cfg:SynthConfig)=>void
  save: ()=>void
  share: ()=>void
  display: DisplayOptions
  setDisplay: (d:DisplayOptions)=>void
  analyser: AnalyserNode|null
  playing: boolean
}
export function SynthControls({config:c,original:o,set,load,save,share,display,setDisplay,analyser,playing}:Props) {
  const [tab, setTab] = useState(0)
  const idx=PRESETS.findIndex(p=>p.name===o.presetName)
  const stepPreset=(delta:number)=>load(PRESETS[((idx===-1 && delta<0 ? 0 : idx)+delta+PRESETS.length)%PRESETS.length])
  function dial(key:'brightness'|'body'|'reverb'|'echo', label:string) {
    return <Dial label={label} value={c[key]} original={o[key]} change={v=>set({...c,[key]:v})}/>
  }
  function env(key:keyof SynthConfig['adsr'],label:string,max:number) {
    return <Dial label={label} value={c.adsr[key]} original={o.adsr[key]} max={max} unit={key==='sustain'?'%':'s'}
      step={key==='attack'?.001:.01} curve={key==='attack'?3:1}
      change={v=>set({...c,adsr:{...c.adsr,[key]:v}})}/>
  }
  const toggle=(key:'particles'|'labels'|'letters',name:string)=>
    <button aria-pressed={display[key]} onClick={()=>setDisplay({...display,[key]:!display[key]})}>{name}<i/></button>
  return <section className="rack" aria-label="Panel de control"
    onChange={e=>{ if(e.target instanceof HTMLSelectElement) e.target.blur() }}>
    <div className="rack-nav">
      <div className="tabs">
        {tabs.map(([name,icon],i)=><button key={name} aria-pressed={tab===i} onClick={()=>setTab(i)}><Icon name={icon} size={17}/>{name}</button>)}
      </div>
      <div className="rack-actions">
        {tab!==3 && <button title={tab===2?'Restablecer cascada':'Restablecer sonido'} onClick={()=>tab===2?setDisplay(defaults):load(o)}><Icon name="reset" size={16}/><span>Restablecer</span></button>}
        <button title="Compartir preset" aria-label="Compartir preset" onClick={share}><Icon name="share" size={16}/></button>
        <button className="accent" onClick={save}><Icon name="save" size={16}/>Guardar preset</button>
      </div>
    </div>
    {tab===0 && <div className="sound">
      <div className="selector">
        <div><strong>Preset</strong><div>
          <button aria-label="Preset anterior" onClick={()=>stepPreset(-1)}><Icon name="left" size={17}/></button>
          <button aria-label="Preset siguiente" onClick={()=>stepPreset(1)}><Icon name="right" size={17}/></button>
        </div></div>
        <label className="preset">
          <Icon name={c.model==='synth'?'wave':'piano'} size={22}/>
          <select aria-label="Preset" value={idx} onChange={e=>load(PRESETS[+e.target.value])}>
            {idx<0 && <option value="-1" disabled>{c.presetName}</option>}
            {PRESETS.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}
          </select>
          <Icon name="chevron" size={16}/>
        </label>
      </div>
      <div className="dials">
        {dial('brightness','Brillo')}{dial('body','Cuerpo')}{env('attack','Ataque',1)}
        {env('release','Liberación',4)}{dial('reverb','Reverb')}{dial('echo','Eco')}
      </div>
    </div>}
    {tab===1 && <div className="sound">
      <div className="selector">
        <label>Motor
          <select value={c.model} onChange={e=>set({...c,model:e.target.value as SynthConfig['model']})}>
            <option value="grand">Piano de cola</option><option value="felt">Fieltro</option><option value="upright">Vertical</option>
            <option value="electric">Eléctrico</option><option value="synth">Sintetizador</option>
          </select>
        </label>
        {c.model==='synth' && <label>Onda
          <select value={c.waveform} onChange={e=>set({...c,waveform:e.target.value as SynthConfig['waveform']})}>
            <option value="sine">Seno</option><option value="triangle">Triángulo</option><option value="square">Cuadrada</option><option value="sawtooth">Sierra</option>
          </select>
        </label>}
      </div>
      <div className="dials">
        {env('decay','Caída',3)}{env('sustain','Sostén',1)}
        <Dial label="Corte" min={100} max={10000} step={1} unit="Hz" curve={2} value={c.filter.cutoff} original={o.filter.cutoff} change={cutoff=>set({...c,filter:{...c.filter,cutoff}})}/>
        <Dial label="Resonancia" max={10} step={.1} unit="dB" value={c.filter.resonance} original={o.filter.resonance} change={resonance=>set({...c,filter:{...c.filter,resonance}})}/>
        <Dial label="Tiempo eco" max={.75} unit="s" value={c.delay.time} original={o.delay.time} change={time=>set({...c,delay:{...c.delay,time}})}/>
        <Dial label="Repetición" max={.95} value={c.delay.feedback} original={o.delay.feedback} change={feedback=>set({...c,delay:{...c.delay,feedback}})}/>
      </div>
    </div>}
    {tab===2 && <div className="settings">
      <label>Escena<select value={display.scene} onChange={e=>setDisplay({...display,scene:e.target.value as DisplayOptions['scene']})}>
        {['Lago','Aurora','Ocaso','Oscuro'].map(s=><option key={s}>{s}</option>)}
      </select></label>
      <label>Teclado<select value={display.range} onChange={e=>setDisplay({...display,range:e.target.value as DisplayOptions['range']})}>
        <option value="Auto">Automático</option>{['25','49','88'].map(s=><option key={s} value={s}>{s} teclas</option>)}
      </select></label>
      <Dial label="Velocidad" value={display.speed} min={.25} max={3} step={.05} unit="×" original={1} change={speed=>setDisplay({...display,speed})}/>
      <div>{toggle('particles','Partículas')}{toggle('labels','Notas en cascada')}{toggle('letters','Atajos en teclas')}</div>
    </div>}
    {tab===3 && <Visualizer analyserNode={analyser} active={playing}/>}
  </section>
}
