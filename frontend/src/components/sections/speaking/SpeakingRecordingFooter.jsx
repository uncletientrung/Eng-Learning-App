import { Mic } from 'lucide-react'
import useSpeakingSpaceShortcut from '../../../hooks/useSpeakingSpaceShortcut'
import SpeakingRestartRecordingButton from './SpeakingRestartRecordingButton'

export default function SpeakingRecordingFooter({
  answer,
  recording,
  recordingSeconds,
  maxRecordingSeconds,
  partSeconds,
  usedSeconds = 0,
  recordingLimitReached,
  onMicClick,
  onRestartRecording,
  onSubmit,
  isSaving,
  isBusy,
  isRestarting,
  answeringEnabled = true,
  preparation,
  transcriptPlaceholder,
  micHint = recording ? 'Đang nghe...' : 'Bấm để nói',
}) {
  useSpeakingSpaceShortcut(onMicClick, !answeringEnabled || isSaving || isBusy)

  const formatTime = (seconds) =>
    `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

  return (
    <footer className="mt-2 max-h-[55dvh] flex-none overflow-y-auto rounded-2xl border-[4px] border-[#111] bg-white px-4 py-3 shadow-[4px_4px_0_rgba(0,0,0,0.15)] sm:px-5 sm:py-4">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mx-auto max-w-2xl">
          {preparation}

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-bold text-[#52633b] sm:gap-x-8">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${recording ? 'bg-red-600' : 'bg-[#6f8f4b]'}`} />
              {recording
                ? 'Đang ghi âm'
                : recordingLimitReached
                  ? 'Đã đạt giới hạn thời gian'
                  : 'Thời gian trả lời'}
            </span>
            <span className="font-mono tabular-nums">
              {formatTime(recordingSeconds)} / {formatTime(maxRecordingSeconds)}
            </span>
            {partSeconds > 0 && (
              <span className="tabular-nums">
                Cả part: {formatTime(Math.min(partSeconds, usedSeconds + recordingSeconds))} / {formatTime(partSeconds)}
              </span>
            )}
            <SpeakingRestartRecordingButton
              onRestart={onRestartRecording}
              disabled={!answeringEnabled || isSaving || isBusy || (!recording && !answer.trim() && recordingSeconds === 0 && !recordingLimitReached)}
              isRestarting={isRestarting}
            />
          </div>
        </div>

        <div className=" flex items-center gap-3">
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={onMicClick}
              disabled={!answeringEnabled || isSaving || isBusy}
              aria-label={recording ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
              className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#111] text-white shadow-[3px_3px_0_#111] transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                recording ? 'animate-pulse bg-red-600' : 'bg-[#6f8f4b]'
              }`}
            >
              <Mic size={19} />
            </button>
            <span className="text-center text-[9px] font-bold uppercase tracking-wide text-[#8a8672]">
              {micHint}
            </span>
            <span className="flex items-center gap-1 whitespace-nowrap text-[9px] font-bold text-[#5f6a45]">
              hoặc nhấn
              <kbd className="rounded-md border border-[#111] bg-[#f4f1e6] px-1 py-0.5 font-mono text-[9px] text-[#111]">
                Space
              </kbd>
            </span>
          </div>

          <div
            aria-label="Transcript nhận diện tự động"
            aria-live="polite"
            className={`relative max-h-32 min-h-[44px] min-w-0 flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl border-[3px] border-[#111] bg-[#fffdf5] px-3 py-2 text-sm font-medium leading-5 md:px-4 ${
              answer.trim() ? 'text-[#111]' : 'italic text-[#777]'
            } ${!answeringEnabled ? 'opacity-60' : ''}`}
          >
            {answer.trim() || transcriptPlaceholder}
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={!answeringEnabled || isSaving || isBusy || (!answer.trim() && !recording)}
            className="h-[44px] shrink-0 self-center rounded-lg border-[3px] border-[#111] bg-[#ffc926] px-5 text-sm font-extrabold text-[#111] shadow-[3px_3px_0_#111] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? 'Đang lưu...' : 'Lưu câu'}
          </button>
        </div>
      </div>
    </footer>
  )
}
