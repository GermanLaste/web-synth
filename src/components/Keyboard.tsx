import { KEYBOARD_MAPPING } from '../audio/utils'
import { useKeyboard, type NoteHandler } from '../hooks/useKeyboard'

const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const keys = Object.entries(KEYBOARD_MAPPING).sort((a, b) => a[1] - b[1])

export function Keyboard({ noteOn, noteOff }: { noteOn: NoteHandler; noteOff: NoteHandler }) {
  const { held, press, release } = useKeyboard(noteOn, noteOff)

  return (
    <div role="group" aria-label="Piano" className="flex select-none flex-col gap-2 rounded-2xl bg-slate-900 p-2 sm:flex-row sm:gap-0.5 sm:p-3">
      {[0, 1].map(octave => (
        <div key={octave} className="relative flex flex-1 gap-0.5">
          {keys.slice(octave * 12, octave * 12 + 12).map(([key, note], i) => {
            const sharp = notes[i].includes('♯')
            const label = notes[i] + (octave + 4)
            const down = held.includes(note)
            const shape = sharp
              ? 'absolute top-0 z-10 h-[60%] w-[10%] -translate-x-1/2 pb-1 text-white shadow-md'
              : 'h-28 flex-1 pb-2 text-slate-700 sm:h-32'
            const color = down ? (sharp ? 'bg-sky-600' : 'bg-sky-200') : (sharp ? 'bg-slate-900' : 'bg-white')
            return (
              <button
                type="button"
                key={key}
                aria-label={label}
                aria-keyshortcuts={key}
                aria-pressed={down}
                className={`flex touch-none flex-col items-center justify-end rounded-b-lg text-sm font-semibold focus-visible:ring-2 focus-visible:ring-sky-500 ${shape} ${color}`}
                style={sharp ? { left: `${notes.slice(0, i).filter(name => !name.includes('♯')).length * 100 / 7}%` } : undefined}
                onPointerDown={event => {
                  if (event.button !== 0) return
                  event.currentTarget.setPointerCapture(event.pointerId)
                  press(event.pointerId, note)
                }}
                onPointerUp={event => release(event.pointerId)}
                onPointerCancel={event => release(event.pointerId)}
                onLostPointerCapture={event => release(event.pointerId)}
                onKeyDown={event => {
                  if (event.key === ' ' || event.key === 'Enter') {
                    event.preventDefault()
                    press('focus', note)
                  }
                }}
                onKeyUp={event => {
                  if (event.key === ' ' || event.key === 'Enter') release('focus')
                }}
                onBlur={() => release('focus')}
              >
                {!sharp && <span className="text-xs font-normal text-slate-500">{label}</span>}
                {key.toUpperCase()}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
