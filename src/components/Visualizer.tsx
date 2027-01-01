import {useEffect,useRef} from 'react'

export function Visualizer({analyserNode,active}:{analyserNode:AnalyserNode|null,active:boolean}) {
  const wave = useRef<HTMLCanvasElement>(null)
  const spectrum = useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const a=wave.current!.getContext('2d'), b=spectrum.current!.getContext('2d')
    if(!a || !b) return
    a.strokeStyle='#5be5c1'
    b.fillStyle='#5be5c1'
    a.lineWidth=2
    const time = new Uint8Array(analyserNode?.fftSize??2048)
    const fft = new Uint8Array(time.length/2)
    time.fill(128)
    let frame=0
    function draw(){
      if(!a || !b) return
      analyserNode?.getByteTimeDomainData(time)
      analyserNode?.getByteFrequencyData(fft)
      // Voices leave the active list at key-up, before their release and effects fade.
      const running = active || fft.some(value => value > 0) ||
        time.some(value => Math.abs(value - 128) > 1)
      a.clearRect(0,0,800,130)
      b.clearRect(0,0,800,130)
      a.beginPath()
      if (running) {
        for(let i=0;i<time.length;i+=2) a.lineTo(i/time.length*800,65+(time[i]-128)*1.5)
      } else {
        a.moveTo(0,65)
        a.lineTo(800,65)
      }
      a.stroke()
      for(let i=0;i<100;i++){
        const from = Math.floor((i/100)**2 * fft.length)
        const to = Math.ceil(((i+1)/100)**2 * fft.length)
        let peak=0
        for(let j=from;j<to;j++) peak=Math.max(peak,fft[j])
        b.fillRect(i*8,130,5,-peak/2-2)
      }
      if(running) frame=requestAnimationFrame(draw)
    }
    draw()
    return ()=>cancelAnimationFrame(frame)
  },[analyserNode,active])
  return <div className="scopes">
    <div>Onda<canvas ref={wave} width="800" height="130"/></div>
    <div>Espectro de frecuencias<canvas ref={spectrum} width="800" height="130"/></div>
  </div>
}
