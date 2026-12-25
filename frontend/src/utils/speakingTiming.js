const MAX_PART_SECONDS = 300
const MIN_PART_SECONDS = 10
// File ghi âm thường ngắn hơn đồng hồ một chút, nên còn dưới 5 giây coi như đã hết giờ.
const TIME_UP_TOLERANCE_SECONDS = 5

// Tổng thời gian nói của cả part. Mọi câu trong đề lưu cùng một giá trị responseTime.
export function getSpeakingPartTime(questions, fallbackSeconds) {
  const configuredSeconds = Number(questions?.[0]?.responseTime)
  const partSeconds =
    Number.isFinite(configuredSeconds) && configuredSeconds > 0
      ? configuredSeconds
      : fallbackSeconds

  return Math.min(MAX_PART_SECONDS, Math.max(MIN_PART_SECONDS, partSeconds))
}

// Cả part dùng chung một quỹ thời gian: câu hiện tại được nói hết phần còn lại
// sau khi trừ các câu đã lưu. Một câu có thể dùng hết giờ của cả part.
export function getSpeakingAnswerTime(questions, answers, questionId, fallbackSeconds) {
  const partSeconds = getSpeakingPartTime(questions, fallbackSeconds)
  const otherAnswers = (answers ?? []).filter(
    (answer) => answer.questionId !== questionId
  )
  const usedSeconds = Math.round(
    otherAnswers.reduce((total, answer) => total + (answer.durationSeconds ?? 0), 0)
  )

  return {
    partSeconds,
    usedSeconds,
    maxRecordingSeconds: Math.max(0, partSeconds - usedSeconds),
  }
}

// Các câu đã lưu dùng hết giờ của part: không trả lời tiếp được, chỉ còn nộp bài.
export function isSpeakingPartTimeUp(questions, answers, fallbackSeconds) {
  if (!answers?.length) return false
  const { maxRecordingSeconds } = getSpeakingAnswerTime(
    questions,
    answers,
    null,
    fallbackSeconds
  )
  return maxRecordingSeconds < TIME_UP_TOLERANCE_SECONDS
}

export function getSpeakingPreparationTime(question) {
  const rawPreparationTime = question?.preparationTime
  if (rawPreparationTime === null || rawPreparationTime === undefined) {
    return 60
  }

  const configuredSeconds = Number(rawPreparationTime)
  return Number.isFinite(configuredSeconds) && configuredSeconds >= 0
    ? Math.min(MAX_PART_SECONDS, configuredSeconds)
    : 60
}
