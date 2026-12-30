interface VoiceStatusProps {
  activeVoices: number
  limitReached: boolean
}

export function VoiceStatus({ activeVoices, limitReached }: VoiceStatusProps) {
  return (
    <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
      <span>Voices {activeVoices}/8</span>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={`h-5 w-2 rounded-sm ${i >= activeVoices ? 'bg-slate-200' : limitReached ? 'bg-amber-500' : 'bg-sky-500'}`} />
        ))}
      </div>
    </div>
  )
}
