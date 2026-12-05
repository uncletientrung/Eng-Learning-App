import { useEffect } from 'react'
import { Clock } from 'lucide-react'
import SpeakingRecordingFooter from '../SpeakingRecordingFooter'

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

  const formatTime = (totalSeconds) =>
    `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`

  const isAnsweringEnabled =
    isPreparationStarted && preparationTimeRemaining === 0

  const preparation = !isPreparationStarted || preparationTimeRemaining > 0 ? (
    <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
      {!isPreparationStarted ? (
        <button
          type="button"
          onClick={() => setIsPreparationStarted(true)}
          className="flex items-center gap-2 rounded-lg border-2 border-[#111] bg-white px-3 py-1.5 text-xs font-extrabold uppercase shadow-[2px_2px_0_#111]"
        >
          <Clock size={14} />
          {preparationTimeLimit === 60
            ? '1 phút chuẩn bị'
            : `${preparationTimeLimit} giây chuẩn bị`}
        </button>
      ) : (
        <>
          <span className="flex items-center gap-2 rounded-lg border-2 border-[#111] bg-white px-3 py-1.5 text-xs font-bold text-[#111]">
            <span className="font-mono text-base tabular-nums">{formatTime(preparationTimeRemaining)}</span>
            Chuẩn bị ý tưởng…
          </span>
          <button
            type="button"
            onClick={() => setPreparationTimeRemaining(0)}
            className="text-xs font-bold text-[#5f6a45] underline underline-offset-2 hover:text-[#111]"
          >
            Bỏ qua trả lời luôn
          </button>
        </>
      )}
    </div>
  ) : null

  return (
    <SpeakingRecordingFooter
      answer={currentAnswer}
      recording={isRecording}
      recordingSeconds={recordingSeconds}
      maxRecordingSeconds={maxRecordingSeconds}
      recordingLimitReached={recordingLimitReached}
      onMicClick={onMicrophoneToggle}
      onRestartRecording={onRestartRecording}
      onSubmit={onAnswerSubmit}
      isSaving={isSaving}
      isBusy={isBusy}
      isRestarting={isRestarting}
      answeringEnabled={isAnsweringEnabled}
      preparation={preparation}
      micHint={isRecording
        ? 'Đang nghe...'
        : !isPreparationStarted
          ? 'Chuẩn bị trước'
          : preparationTimeRemaining > 0
            ? 'Đang chuẩn bị'
            : 'Bấm để nói'}
      transcriptPlaceholder={!isPreparationStarted
        ? `Bắt đầu chuẩn bị ${preparationTimeLimit} giây để tiếp tục.`
        : preparationTimeRemaining > 0
          ? 'Transcript sẽ hiển thị sau khi bạn trả lời.'
          : isRecording
            ? 'Đang ghi âm, transcript sẽ hiển thị ở đây...'
            : 'Transcript tự động sẽ hiển thị sau khi trả lời.'}
    />
  )
}
