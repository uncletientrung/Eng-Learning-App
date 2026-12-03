import { useState } from 'react'

export default function useSpeakingAnswerReview(attempt) {
  const [selectedQuestionId, setSelectedQuestionId] = useState(undefined)
  const [isRerecording, setIsRerecording] = useState(false)
  const [audioVersions, setAudioVersions] = useState({})

  const savedAnswers = attempt?.answers ?? []
  const reviewQuestionId =
    attempt?.status === 'IN_PROGRESS'
      ? selectedQuestionId === undefined
        ? savedAnswers.at(-1)?.questionId ?? null
        : selectedQuestionId
      : null

  const finishSaving = (questionId) => {
    setAudioVersions((versions) => ({
      ...versions,
      [questionId]: (versions[questionId] ?? 0) + 1,
    }))
    setSelectedQuestionId(questionId)
    setIsRerecording(false)
  }

  const reset = () => {
    setSelectedQuestionId(null)
    setIsRerecording(false)
    setAudioVersions({})
  }

  return {
    reviewQuestionId,
    isRerecording,
    audioVersions,
    finishSaving,
    beginRerecording: () => setIsRerecording(true),
    cancelRerecording: () => setIsRerecording(false),
    advance: () => setSelectedQuestionId(null),
    reset,
  }
}
