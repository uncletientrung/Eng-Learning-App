const MAX_PART_SECONDS = 300
const MIN_ANSWER_SECONDS = 10

// Tổng thời gian nói của cả part. Mọi câu trong đề lưu cùng một giá trị responseTime.
export function getSpeakingPartTime(questions, fallbackSeconds) {
  const configuredSeconds = Number(questions?.[0]?.responseTime)
  const partSeconds =
    Number.isFinite(configuredSeconds) && configuredSeconds > 0
      ? configuredSeconds
      : fallbackSeconds

  return Math.min(MAX_PART_SECONDS, Math.max(MIN_ANSWER_SECONDS, partSeconds))
}

// Thời gian còn lại cho câu hiện tại: trừ các câu đã lưu và giữ phần tối thiểu
// cho những câu chưa trả lời, để người học luôn làm đủ câu và nộp được bài.
export function getSpeakingAnswerTime(questions, answers, questionId, fallbackSeconds) {
  const partSeconds = getSpeakingPartTime(questions, fallbackSeconds)
  const otherAnswers = (answers ?? []).filter(
    (answer) => answer.questionId !== questionId
  )
  const usedSeconds = Math.round(
    otherAnswers.reduce((total, answer) => total + (answer.durationSeconds ?? 0), 0)
  )
  const answeredIds = new Set(otherAnswers.map((answer) => answer.questionId))
  const remainingQuestions = (questions ?? []).filter(
    (question) => question.id !== questionId && !answeredIds.has(question.id)
  ).length

  return {
    partSeconds,
    usedSeconds,
    maxRecordingSeconds: Math.max(
      MIN_ANSWER_SECONDS,
      partSeconds - usedSeconds - remainingQuestions * MIN_ANSWER_SECONDS
    ),
  }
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
