import { useRef,useEffect } from 'react'
import { Icon } from './Icon'
export function Help({close}:{close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={dialog} className="instructions" aria-label="Cómo tocar" onCancel={close}
    onClick={e=>{if(e.target===dialog.current) close()}}>
    <article>
      <button aria-label="Cerrar" onClick={close}><Icon name="close"/></button>
      <h2>Cómo tocar</h2>
      <p>Probá un do mayor con <kbd>Z</kbd> + <kbd>C</kbd> + <kbd>B</kbd>. También podés deslizar el dedo o el mouse sobre el piano.</p>
      <p>Las teclas <b>Z a M</b> y <b>Q a U</b> cubren dos octavas. Las letras y los números de arriba tocan las teclas negras. Usá + y − en la pantalla para cambiar de octava.</p>
      <p>Mantené <kbd>Espacio</kbd> para sostener las notas o activá <b>Sustain</b>. <kbd>Esc</kbd> silencia todas las voces y el pedal.</p>
      <p>Para usar un controlador, elegí <b>Conectar MIDI</b> y permití el acceso. En modo automático se muestran 88 teclas al conectarlo.</p>
      <p>Arrastrá las perillas hacia arriba o abajo. Doble clic restablece su valor. En <b>Biblioteca</b> podés probar sonidos, importar archivos y compartir tus presets.</p>
    </article>
  </dialog>
}
