import SpeakingRecordingFooter from '../SpeakingRecordingFooter'

export default function SpeakingP1Footer({
  answer,
  recording,
  recordingSeconds = 0,
  maxRecordingSeconds = 300,
  partSeconds,
  usedSeconds = 0,
  recordingLimitReached = false,
  onMicClick,
  onRestartRecording,
  onSubmit,
  isSaving = false,
  isBusy = false,
  isRestarting = false,
}) {
  return (
    <SpeakingRecordingFooter
      answer={answer}
      recording={recording}
      recordingSeconds={recordingSeconds}
      maxRecordingSeconds={maxRecordingSeconds}
      partSeconds={partSeconds}
      usedSeconds={usedSeconds}
      recordingLimitReached={recordingLimitReached}
      onMicClick={onMicClick}
      onRestartRecording={onRestartRecording}
      onSubmit={onSubmit}
      isSaving={isSaving}
      isBusy={isBusy}
      isRestarting={isRestarting}
      transcriptPlaceholder={recording
        ? 'Đang ghi âm, transcript sẽ hiển thị ở đây...'
        : 'Transcript tự động sẽ hiển thị sau khi trả lời.'}
    />
  )
}
