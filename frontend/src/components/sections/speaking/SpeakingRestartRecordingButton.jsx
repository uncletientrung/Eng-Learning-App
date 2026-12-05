import { RotateCcw } from 'lucide-react'

export default function SpeakingRestartRecordingButton({
  onRestart,
  disabled,
  isRestarting,
}) {
  return (
    <button
      type="button"
      onClick={onRestart}
      disabled={disabled}
      className="flex items-center gap-1 rounded-lg border border-[#52633b] px-2 py-1 mb-0 text-[10px] font-bold text-[#52633b] hover:bg-[#e8f0c9] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <RotateCcw size={12} />
      {isRestarting ? 'Đang ghi lại...' : 'Ghi âm lại'}
    </button>
  )
}
