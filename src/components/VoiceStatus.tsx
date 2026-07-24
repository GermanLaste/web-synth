interface VoiceStatusProps {
  activeVoices: number
  limitReached: boolean
}

export function VoiceStatus({ activeVoices, limitReached }: VoiceStatusProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Active voices</p>
          <p className="text-2xl font-semibold text-slate-900">{activeVoices}/8</p>
        </div>
        <div className="rounded-full px-3 py-1 text-sm font-medium text-white"
          style={{ backgroundColor: limitReached ? '#dc2626' : '#16a34a' }}>
          {limitReached ? 'Limiter engaged' : 'Stable'}
        </div>
      </div>
    </div>
  )
}
