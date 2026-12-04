
import { useEffect } from 'react'
import { Mic, Clock } from 'lucide-react'
import SpeakingRestartRecordingButton from '../SpeakingRestartRecordingButton'
import useSpeakingSpaceShortcut from '../../../../hooks/useSpeakingSpaceShortcut'

export default function SpeakingP2Footer({
  currentAnswer,
  isRecording,
  onMicrophoneToggle,
  onRestartRecording,
  onAnswerSubmit,
  preparationTimeRemaining,
  preparationTimeLimit = 60,
  setPreparationTimeRemaining,
  isPreparationStarted,
  setIsPreparationStarted,
  recordingSeconds = 0,
  maxRecordingSeconds = 120,
  recordingLimitReached = false,
  isSaving = false,
  isBusy = false,
  isRestarting = false,
}) {
  useEffect(() => {
    if (!isPreparationStarted || preparationTimeRemaining <= 0) {
      return
    }

    const timerId = window.setInterval(() => {
      setPreparationTimeRemaining((previousTime) =>
        Math.max(0, previousTime - 1)
      )
    }, 1000)

    return () => window.clearInterval(timerId)
  }, [
    isPreparationStarted,
    preparationTimeRemaining,
    setPreparationTimeRemaining,
  ])

  const formatTime = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60

    return `${minutes}:${String(seconds).padStart(2, '0')}`
  }

  const handleStartPreparation = () => {
    if (!isPreparationStarted) {
      setIsPreparationStarted(true)
    }
  }

  const isAnsweringEnabled =
    isPreparationStarted && preparationTimeRemaining === 0
  useSpeakingSpaceShortcut(
    onMicrophoneToggle,
    !isAnsweringEnabled || isSaving || isBusy
  )
  const formatRecordingTime = (totalSeconds) =>
    `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`

  return (
    <footer className="mt-2 flex-none rounded-2xl border-[4px] border-[#111] bg-white px-5 py-4 shadow-[4px_4px_0_rgba(0,0,0,0.15)] md:px-4 md:py-3">
      <div className="mx-auto max-w-4xl">
        <div className="mb-2 grid grid-cols-1 items-center gap-2 text-[10px] font-bold text-[#5f6a45] sm:grid-cols-[1fr_auto_1fr]">
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {isRecording
              ? 'Đang ghi âm'
              : recordingLimitReached
                ? 'Đã đạt giới hạn thời gian'
                : 'Thời gian trả lời'}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2 text-black">
            {!isPreparationStarted ? (
              <button
                type="button"
                onClick={handleStartPreparation}
                className="flex items-center gap-2 rounded-lg border-2 border-[#111] bg-white px-3 py-1.5 text-xs font-extrabold uppercase shadow-[2px_2px_0_#111]"
              >
                <Clock size={14} />
                {preparationTimeLimit === 60
                  ? '1 phút chuẩn bị'
                  : `${preparationTimeLimit} giây chuẩn bị`}
              </button>
            ) : preparationTimeRemaining > 0 ? (
              <span className="flex items-center gap-2 rounded-lg border-2 border-[#111] bg-white px-3 py-1.5 text-[11px] text-[#111]">
                <span className="font-mono text-base tabular-nums">{formatTime(preparationTimeRemaining)}</span>
                Chuẩn bị ý tưởng…
              </span>
            ) : null}
            {isPreparationStarted && preparationTimeRemaining > 0 && (
              <button
                type="button"
                onClick={() => setPreparationTimeRemaining(0)}
                className="whitespace-nowrap text-[10px] font-bold text-[#5f6a45] underline underline-offset-2 hover:text-[#111]"
              >
                Bỏ qua trả lời luôn
              </button>
            )}
          </div>
          <div className="flex items-center justify-end gap-3">
            <SpeakingRestartRecordingButton
              onRestart={onRestartRecording}
              disabled={!isAnsweringEnabled || isSaving || isBusy || (!isRecording && !currentAnswer.trim() && recordingSeconds === 0 && !recordingLimitReached)}
              isRestarting={isRestarting}
            />
            <span>{formatRecordingTime(recordingSeconds)} / {formatRecordingTime(maxRecordingSeconds)}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center gap-1">
            <button
              onClick={onMicrophoneToggle}
              disabled={!isAnsweringEnabled || isSaving || isBusy}
              aria-label={isRecording ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
              className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#111] text-white shadow-[3px_3px_0_#111] transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                isRecording
                  ? 'animate-pulse bg-red-600'
                  : 'bg-[#6f8f4b]'
              }`}
            >
              <Mic size={19} />
            </button>

            <span className="text-center text-[9px] font-bold uppercase tracking-wide text-[#8a8672]">
              {isRecording
                ? 'Đang nghe...'
                : !isPreparationStarted
                  ? 'Chuẩn bị trước'
                  : preparationTimeRemaining > 0
                    ? 'Đang chuẩn bị'
                    : 'Bấm để nói'}
            </span>

            <span className="flex items-center gap-1 text-[9px] font-bold text-[#5f6a45]">
              hoặc nhấn
              <kbd className="rounded-md border border-[#111] bg-[#f4f1e6] px-1 py-0.5 font-mono text-[9px] text-[#111]">
                Space
              </kbd>
            </span>
          </div>

          <div
            aria-label="Transcript nhận diện tự động"
            aria-live="polite"
            className={`relative min-h-[44px] min-w-0 flex-1 whitespace-pre-wrap rounded-xl border-[3px] border-[#111] bg-[#fffdf5] px-3 py-2 text-sm font-medium leading-5 md:px-4 ${
              currentAnswer.trim() ? 'text-[#111]' : 'italic text-[#777]'
            } ${
              !isAnsweringEnabled ? 'opacity-60' : ''
            }`}
          >
            {currentAnswer.trim() ||
              (!isPreparationStarted
                ? `Bắt đầu chuẩn bị ${preparationTimeLimit} giây để tiếp tục.`
                : preparationTimeRemaining > 0
                  ? 'Transcript sẽ hiển thị sau khi bạn trả lời.'
                  : isRecording
                    ? 'Đang ghi âm, transcript sẽ hiển thị ở đây...'
                    : 'Transcript tự động sẽ hiển thị sau khi trả lời.')}
          </div>

          <button
            onClick={onAnswerSubmit}
            disabled={
              !isAnsweringEnabled ||
              isSaving ||
              isBusy ||
              !currentAnswer.trim() && !isRecording
            }
            className="h-[44px] shrink-0 self-center rounded-lg border-[3px] border-[#111] bg-[#ffc926] px-5 text-sm font-extrabold text-[#111] shadow-[3px_3px_0_#111] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? 'Đang lưu...' : 'Lưu câu'}
          </button>
        </div>
      </div>
    </footer>
  )
}
