import type { Keys } from '../layout'

type Props = {
  keys: Keys
  held: number[]
  letters: boolean
  press: (input:number,note:number,velocity?:number)=>void
  slide: (input:number,note?:number)=>void
  release: (input:number)=>void
}
export function Keyboard({ keys, held, letters, press, slide, release }:Props) {
  const focusId = -99
  return <div className="piano" role="group" aria-label="Teclado de piano"
    onContextMenu={e => e.preventDefault()}
    onPointerMove={e => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
      const button = document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLButtonElement>('[data-note]')
      slide(e.pointerId, button && e.currentTarget.contains(button) ? Number(button.dataset.note) : undefined)
    }}
    onPointerUp={e => release(e.pointerId)} onPointerCancel={e => release(e.pointerId)}
    onLostPointerCapture={e => release(e.pointerId)}>
    {keys.map(({ note, label, center, width, black, letter }) =>
      <button key={note} className={black ? 'black key' : 'white key'}
        style={{ left: (100*(center-width/2))+'%', width: width*100+'%' }}
        data-note={note} aria-label={label} aria-keyshortcuts={letter} aria-pressed={held.includes(note)}
        onPointerDown={e => {
          if (e.button !== 0) return
          e.preventDefault()
          e.currentTarget.parentElement!.setPointerCapture(e.pointerId)
          press(e.pointerId, note, e.pointerType === 'pen' ? Math.max(.15,e.pressure) : .78)
        }}
        onKeyDown={e => {
          if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(focusId,note) }
        }}
        onKeyUp={e => { if (e.key === 'Enter') release(focusId) }}
        onBlur={() => release(focusId)}>
        {label.startsWith('C') && !black && <small>{label}</small>}
        {letters && letter && <span>{letter}</span>}
      </button>
    )}
  </div>
}
