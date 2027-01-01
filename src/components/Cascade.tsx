import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import type { DisplayOptions, Keys } from '../layout'

export type CascadeHandle = {
  start: (note:number, velocity:number)=>void
  end: (note:number)=>void
  clear: ()=>void
}
interface Trail {
  note: number
  velocity: number
  top: number
  bottom: number
  released: boolean
}

// A still, silent example until the first real event. Positions are fractions of the view.
const example = [
  [.12,.63,.83], [.19,.21,.49], [.255,.72,1.06], [.32,0,.36], [.32,.62,.78],
  [.39,.31,.54], [.46,.77,.99], [.465,0,.18], [.55,.45,.81], [.6,.16,.36],
  [.68,0,.48], [.68,.81,1.1], [.75,.59,.76], [.82,.23,.54], [.90,.71,.92],
]
const colors = { Lago:'84,244,206', Aurora:'185,152,255', Ocaso:'255,180,100', Oscuro:'84,244,206' }
export function Cascade({ keys, options, ref }: { keys:Keys, options:DisplayOptions, ref:Ref<CascadeHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef(false)
  const trails = useRef<Trail[]>([])
  const request = useRef(()=>{})
  useImperativeHandle(ref,()=>({
    start(note,velocity) {
      live.current = true
      trails.current.push({note, velocity, top:.04, bottom:0, released:false})
      request.current()
    },
    end(note) {
      for (const bar of trails.current) if (bar.note === note) bar.released = true
      request.current()
    },
    clear() {
      trails.current.length = 0
      request.current()
    },
  }),[])

  useEffect(()=>{
    const el = canvas.current!
    const ctx = el.getContext('2d')
    if (!ctx) return
    const white = keys.filter(k=>!k.black)
    const byNote = new Map(keys.map(k=>[k.note,k]))
    const demo = example.filter((_,i)=>white.length>16 || i%2 === 1).map(([x,bottom,top])=>({
      note:white[Math.floor(x*white.length)].note, bottom, top, velocity:.76, released:bottom>0
    }))
    let frame = 0, w = 0, h = 0, last = 0, slow = 0
    const rgb = colors[options.scene]
    const ink = (a:number) => 'rgba('+rgb+','+a+')'
    const noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const draw = (now:number) => {
      frame = 0
      const delta = last ? Math.max(0,now-last) : 0
      if (delta>22) slow++
      else slow = Math.max(0,slow-1)
      const distance = delta*options.speed/3000
      last = now
      ctx.clearRect(0,0,w,h)
      const bars = live.current ? trails.current : demo
      let moving = false
      for (const b of bars) {
        if (live.current) {
          b.top = Math.min(1.1,b.top+distance)
          if (b.released) b.bottom += distance
          if (b.bottom >= 1) continue
          moving ||= b.released || b.top<1 || (options.particles && !noMotion)
        }
        const k = byNote.get(b.note)
        if (!k) continue
        const x = k.center*w
        const bw = Math.max(4, Math.min(34,k.width*w*.64))*(.76+.28*b.velocity)
        const y = h*(1-b.top), end = h*(1-b.bottom)
        const height = end-y
        const opacity = Math.min(1,1.45*(1-b.bottom))
        const fill = ctx.createLinearGradient(x,y,x,end)
        fill.addColorStop(0,ink(.20))
        fill.addColorStop(.8,ink(.85))
        fill.addColorStop(1,ink(1))
        ctx.globalAlpha = opacity
        if (slow<6 && bars.length<38) {
          const halo = ctx.createLinearGradient(x-bw*1.4,0,x+bw*1.4,0)
          halo.addColorStop(0,ink(0)); halo.addColorStop(.5,ink(.28)); halo.addColorStop(1,ink(0))
          ctx.fillStyle=halo
          ctx.fillRect(x-bw*1.4,y,bw*2.8,height)
        }
        ctx.beginPath()
        ctx.roundRect(x-bw/2,y,bw,height,Math.min(bw/4,5))
        ctx.fillStyle=fill
        ctx.fill()
        ctx.strokeStyle=ink(.85)
        ctx.lineWidth=1
        ctx.stroke()
        if (options.labels && height>20 && bw>16) {
          ctx.fillStyle='#102523'; ctx.textAlign='center'; ctx.font='bold 11px sans-serif'
          ctx.fillText(k.label,x,end-7,bw-2)
        }
        if (!b.released) {
          ctx.save()
          ctx.translate(x,h)
          ctx.scale(1,.6)
          const r = Math.max(bw*2,32)
          const light=ctx.createRadialGradient(0,0,0,0,0,r)
          light.addColorStop(0,'#fff'); light.addColorStop(.23,ink(.84)); light.addColorStop(1,ink(0))
          ctx.fillStyle=light
          ctx.fillRect(-r,-r,r*2,r)
          ctx.restore()
        }
        if (options.particles && slow<6 && bars.length<40) {
          const t = noMotion || !live.current ? 0 : now/1600
          for (let i=1;i<=(b.released?9:35);i++) {
            const age=(i*.618 + k.note*.31 + t*(1+i%4*.15))%1
            const dx=Math.sin(i*15.2+k.note)*(.38+age*1.3)*bw
            ctx.globalAlpha=opacity*(1-age)
            ctx.fillStyle=i%3 ? ink(1) : '#fff'
            const s = i%4 === 0 ? 2 : 1.3
            ctx.fillRect(x+dx,end-age*Math.min(h*.38,Math.max(55,height*1.2)),s,s)
          }
        }
        ctx.globalAlpha = 1
      }
      if (live.current) trails.current = bars.filter(b=>b.bottom<1)
      if (moving) frame=requestAnimationFrame(draw)
      else last=0
    }
    request.current = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const observer = new ResizeObserver(()=>{
      w=el.clientWidth
      h=el.clientHeight
      const ratio=Math.min(window.devicePixelRatio || 1,2)
      el.width=w*ratio
      el.height=h*ratio
      ctx.setTransform(ratio,0,0,ratio,0,0)
      request.current()
    })
    observer.observe(el)
    request.current()
    return ()=>{ observer.disconnect(); cancelAnimationFrame(frame); request.current=()=>{} }
  },[keys, options])
  return <canvas className="trails" ref={canvas} aria-hidden="true" />
}
