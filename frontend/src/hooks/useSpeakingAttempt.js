import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createSpeakingAttempt,
  getInProgressSpeakingAttempt,
  getSpeakingAttempt,
  restartSpeakingExercise,
  retrySpeakingGrading,
  saveSpeakingAnswer,
  submitSpeakingAttempt,
} from '../services/speakingAPI'

// WAV PCM 16 kHz, mono, 16-bit: 44 byte header, 32000 byte mỗi giây.
const getWavDuration = (audio) => Math.max(0, (audio.size - 44) / 32000)

export default function useSpeakingAttempt(
  exerciseId,
  initialAttemptId = null,
  enabled = true
) {
  const [attempt, setAttempt] = useState(null)
  const [attemptError, setAttemptError] = useState('')
  const startRequestRef = useRef({ exerciseId: null, request: null })

  const refreshAttempt = useCallback(async (attemptId) => {
    const currentAttempt = await getSpeakingAttempt(attemptId)
    setAttempt(currentAttempt)
    setAttemptError('')
    return currentAttempt
  }, [])

  useEffect(() => {
    let cancelled = false

    async function beginAttempt() {
      try {
        setAttemptError('')
        if (initialAttemptId) {
          const currentAttempt = await getSpeakingAttempt(initialAttemptId)
          if (!cancelled) setAttempt(currentAttempt)
          return
        }
        if (
          startRequestRef.current.exerciseId !== exerciseId
        ) {
          startRequestRef.current = {
            exerciseId,
            request: getInProgressSpeakingAttempt(exerciseId),
          }
        }
        const draft = await startRequestRef.current.request
        const currentAttempt = draft
          ? await getSpeakingAttempt(draft.attemptId)
          : {
              attemptId: null,
              exerciseId: Number(exerciseId),
              status: 'IN_PROGRESS',
              answers: [],
            }
        if (!cancelled) setAttempt(currentAttempt)
      } catch (error) {
        if (!cancelled) {
          setAttemptError(error.message || 'Không thể bắt đầu lượt Speaking.')
        }
      }
    }

    if (enabled && exerciseId) beginAttempt()
    return () => {
      cancelled = true
    }
  }, [enabled, exerciseId, initialAttemptId])

  useEffect(() => {
    const attemptId = attempt?.attemptId
    if (!attemptId || !['SUBMITTED', 'GRADING'].includes(attempt.status)) {
      return undefined
    }

    const timerId = window.setInterval(() => {
      refreshAttempt(attemptId).catch((error) => {
        setAttemptError(error.message || 'Không thể tải trạng thái chấm bài.')
      })
    }, 2000)

    return () => window.clearInterval(timerId)
  }, [attempt?.attemptId, attempt?.status, refreshAttempt])

  const saveAnswer = useCallback(
    async (questionId, transcript, audio) => {
      if (!attempt || attempt.status !== 'IN_PROGRESS') {
        throw new Error('Lượt Speaking chưa sẵn sàng hoặc bạn chưa đăng nhập.')
      }
      const attemptId = attempt.attemptId ??
        (await createSpeakingAttempt(exerciseId)).attemptId
      await saveSpeakingAnswer(
        attemptId,
        questionId,
        transcript,
        audio
      )
      setAttempt((current) => {
        if (!current || (current.attemptId && current.attemptId !== attemptId)) {
          return current
        }
        const answers = current.answers ?? []
        const existing = answers.find((answer) => answer.questionId === questionId)
        const savedAnswer = {
          ...existing,
          questionId,
          transcript: transcript.trim(),
          durationSeconds: getWavDuration(audio),
        }
        return {
          ...current,
          attemptId,
          answers: existing
            ? answers.map((answer) =>
                answer.questionId === questionId ? savedAnswer : answer
              )
            : [...answers, savedAnswer],
        }
      })
      try {
        await refreshAttempt(attemptId)
      } catch (error) {
        setAttemptError(
          `Đã lưu bản ghi, nhưng không thể tải lại lượt làm: ${error.message}`
        )
      }
    },
    [attempt, exerciseId, refreshAttempt]
  )

  const submit = useCallback(async () => {
    if (!attempt?.attemptId) {
      throw new Error('Không tìm thấy lượt Speaking cần nộp.')
    }
    await submitSpeakingAttempt(attempt.attemptId)
    await refreshAttempt(attempt.attemptId)
  }, [attempt, refreshAttempt])

  const retry = useCallback(async () => {
    if (!attempt?.attemptId) {
      throw new Error('Không tìm thấy lượt Speaking cần chấm lại.')
    }
    await retrySpeakingGrading(attempt.attemptId)
    await refreshAttempt(attempt.attemptId)
  }, [attempt, refreshAttempt])

  const startNewAttempt = useCallback(async () => {
    await restartSpeakingExercise(exerciseId)
    const currentAttempt = {
      attemptId: null,
      exerciseId: Number(exerciseId),
      status: 'IN_PROGRESS',
      answers: [],
    }
    setAttempt(currentAttempt)
    setAttemptError('')
    return currentAttempt
  }, [exerciseId])

  return {
    attempt,
    attemptError,
    saveAnswer,
    submit,
    retry,
    startNewAttempt,
  }
}
