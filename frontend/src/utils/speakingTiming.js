const MIN_RESPONSE_SECONDS = 2
const MAX_RESPONSE_SECONDS = 180

export function getSpeakingResponseTime(question, fallbackSeconds) {
  const configuredSeconds = Number(question?.responseTime)
  const responseSeconds =
    Number.isFinite(configuredSeconds) && configuredSeconds > 0
      ? configuredSeconds
      : fallbackSeconds

  return Math.min(
    MAX_RESPONSE_SECONDS,
    Math.max(MIN_RESPONSE_SECONDS, responseSeconds)
  )
}

export function getSpeakingPreparationTime(question) {
  const rawPreparationTime = question?.preparationTime
  if (rawPreparationTime === null || rawPreparationTime === undefined) {
    return 60
  }

  const configuredSeconds = Number(rawPreparationTime)
  return Number.isFinite(configuredSeconds) && configuredSeconds >= 0
    ? Math.min(MAX_RESPONSE_SECONDS, configuredSeconds)
    : 60
}
