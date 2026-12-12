import Toast from "../../components/ui/Toast";

import { useEffect, useState, useCallback } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

import SpeakingHeader from '../../components/sections/speaking/speaking-part1/SpeakingP1Header'
import SpeakingP2Content from '../../components/sections/speaking/speaking-part2/SpeakingP2Content'
import SpeakingP2Footer from '../../components/sections/speaking/speaking-part2/SpeakingP2Footer'
import SpeakingAttemptActionFooter from '../../components/sections/speaking/SpeakingAttemptActionFooter'
import SpeakingInlineAssessment from '../../components/sections/speaking/SpeakingInlineAssessment'
import SpeakingAnswerBubble from '../../components/sections/speaking/SpeakingAnswerBubble'
import SpeakingReviewActions, { SpeakingCancelRerecordButton } from '../../components/sections/speaking/SpeakingReviewActions'
import useSpeakingAttempt from '../../hooks/useSpeakingAttempt'
import useSpeakingAnswerReview from '../../hooks/useSpeakingAnswerReview'
import useSpeakingRecorder from '../../hooks/useSpeakingRecorder'
import { speak } from '../../utils/speech'
import { getSpeakingExerciseById } from '../../services/speakingAPI'
import {
  getSpeakingPreparationTime,
  getSpeakingResponseTime,
} from '../../utils/speakingTiming'

export default function SpeakingPart2() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id: speakingExerciseId } = useParams()
  const searchParams = new URLSearchParams(location.search)
  const isHistoryView = searchParams.get('history') === '1'
  const initialAttemptId = isHistoryView
    ? searchParams.get('attemptId')
    : location.state?.attemptId

  const [speakingExercise, setSpeakingExercise] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // Trạng thái âm thanh
  const [isMuted, setIsMuted] = useState(false)
  const [selectedVoice, setSelectedVoice] = useState('British')
  const [isVoiceMenuOpen, setIsVoiceMenuOpen] = useState(false)

  // Trạng thái trả lời
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [isFinished, setIsFinished] = useState(false)
  const [isSavingAnswer, setIsSavingAnswer] = useState(false)
  const [isActionBusy, setIsActionBusy] = useState(false)
  const [practiceError, setPracticeError] = useState('')
  const speakingAttempt = useSpeakingAttempt(
    speakingExerciseId,
    initialAttemptId,
    Boolean(speakingExercise?.questions?.length) &&
      (!isHistoryView || Boolean(initialAttemptId))
  )
  const recorder = useSpeakingRecorder(setCurrentAnswer)
  const review = useSpeakingAnswerReview(speakingAttempt.attempt)

  // Thời gian chuẩn bị Part 2
  const [preparationTimeRemaining, setPreparationTimeRemaining] = useState(60)
  const [isPreparationStarted, setIsPreparationStarted] = useState(false)
  const part2Question = speakingExercise?.questions?.[0]
  const preparationTimeLimit = getSpeakingPreparationTime(part2Question)
  const maxRecordingSeconds = getSpeakingResponseTime(part2Question, 120)
  const conversationHistory = (speakingAttempt.attempt?.answers ?? []).map(
    (answer) => ({
      ...answer,
      answer: answer.transcript,
    })
  )

  // Dọn dẹp khi rời trang
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  // Tải đề Speaking
  useEffect(() => {
    let isCancelled = false

    async function fetchSpeakingExercise() {
      try {
        setIsLoading(true)
        setErrorMessage('')
        setSpeakingExercise(null)

        const exerciseData =
          await getSpeakingExerciseById(speakingExerciseId)

        if (isCancelled) return

        const configuredPreparationTime = getSpeakingPreparationTime(
          exerciseData.questions?.[0]
        )
        setPreparationTimeRemaining(configuredPreparationTime)
        setIsPreparationStarted(configuredPreparationTime === 0)
        setSpeakingExercise(exerciseData)
      } catch (error) {
        console.error('Lỗi tải bài Speaking:', error)

        if (!isCancelled) {
          setErrorMessage('Không thể tải dữ liệu bài Speaking.')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    fetchSpeakingExercise()

    return () => {
      isCancelled = true
    }
  }, [speakingExerciseId])

  // Đọc văn bản
  const handleTextToSpeech = useCallback(
    (text) => {
      speak(text, selectedVoice, isMuted)
    },
    [selectedVoice, isMuted]
  )

  // Bắt đầu hoặc dừng nhận diện giọng nói
  const handleMicrophoneToggle = async () => {
    // Chỉ cho phép ghi âm sau khi hết thời gian chuẩn bị
    if (
      !isPreparationStarted ||
      preparationTimeRemaining > 0
    ) {
      return
    }

    setPracticeError('')
    try {
      if (recorder.isRecording) {
        await recorder.stopRecording()
        return
      }

      setCurrentAnswer('')
      await recorder.startRecording(maxRecordingSeconds)
    } catch (error) {
      setPracticeError(error.message || 'Không thể xử lý file ghi âm.')
    }
  }

  const handleAnswerSubmit = async () => {
    const question = speakingExercise?.questions?.[0]
    if (!question || isSavingAnswer) return

    setIsSavingAnswer(true)
    setPracticeError('')
    try {
      const audio = recorder.isRecording
        ? await recorder.stopRecording()
        : recorder.getRecordedAudio()
      const submittedAnswer =
        recorder.getRecognizedTranscript() || currentAnswer.trim()

      const qualityError = recorder.getRecordingQualityError()
      if (qualityError) throw new Error(qualityError)
      if (!submittedAnswer) {
        throw new Error('Hãy ghi âm và chờ transcript tự động trước khi lưu câu.')
      }
      if (!audio) {
        throw new Error('Hãy ghi âm câu trả lời trước khi lưu để chấm phát âm.')
      }
      await speakingAttempt.saveAnswer(
        question.id,
        submittedAnswer,
        audio
      )
      review.finishSaving(question.id)
      recorder.clearRecording()
      setCurrentAnswer('')
    } catch (error) {
      setPracticeError(error.message || 'Không thể lưu câu trả lời.')
    } finally {
      setIsSavingAnswer(false)
    }
  }

  const handleSubmitAttempt = async () => {
    setIsFinished(false)
    setIsActionBusy(true)
    setPracticeError('')
    try {
      await speakingAttempt.submit()
    } catch (error) {
      setPracticeError(error.message || 'Không thể nộp bài Speaking.')
    } finally {
      setIsActionBusy(false)
    }
  }

  const handleRestartAttempt = async () => {
    setIsActionBusy(true)
    setPracticeError('')
    try {
      await speakingAttempt.startNewAttempt()
      review.reset()
      setCurrentAnswer('')
      setIsPreparationStarted(preparationTimeLimit === 0)
      setPreparationTimeRemaining(preparationTimeLimit)
      recorder.clearRecording()
    } catch (error) {
      setPracticeError(error.message || 'Không thể tạo lượt luyện tập mới.')
    } finally {
      setIsActionBusy(false)
    }
  }

  const handleCancelRerecording = async () => {
    try {
      await recorder.stopRecording()
      recorder.clearRecording()
      setCurrentAnswer('')
      setPracticeError('')
      recorder.clearRecordingError()
      review.cancelRerecording()
    } catch (error) {
      setPracticeError(error.message || 'Không thể dừng ghi âm.')
    }
  }

  if (isLoading) {
    return <div className="p-8">Đang tải bài Speaking...</div>
  }

  if (errorMessage) {
    return <div className="p-8 text-red-600"><Toast message={errorMessage} type="error" />{errorMessage}</div>
  }

  if (!speakingExercise) {
    return <div className="p-8">Không tìm thấy bài Speaking này</div>
  }

  if (!speakingExercise.questions?.length) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#fdfcf9] p-6 text-center">
        <h1 className="text-2xl font-black text-[#111]">
          Đề Speaking chưa có câu hỏi
        </h1>
        <p className="max-w-lg text-sm text-slate-600">
          Đề này chưa thể luyện tập. Lượt làm sẽ chỉ được tạo sau khi đề có câu hỏi.
        </p>
        <button
          type="button"
          onClick={() => navigate(location.state?.returnTo || '/speaking')}
          className="rounded-xl border-2 border-[#111] bg-[#ffc926] px-5 py-2 font-extrabold"
        >
          Quay lại thư viện Speaking
        </button>
      </main>
    )
  }

  return (
    <main
      className="flex h-[100dvh] flex-col overflow-hidden bg-[#6f8f4b] p-2 font-sans md:p-6"
      style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <SpeakingHeader
        navigate={navigate}
        backTo={location.state?.returnTo || '/speaking'}
        isMuted={isMuted}
        setIsMuted={setIsMuted}
        selectedVoice={selectedVoice}
        setSelectedVoice={setSelectedVoice}
        isVoiceMenuOpen={isVoiceMenuOpen}
        setIsVoiceMenuOpen={setIsVoiceMenuOpen}
        questionNumber={1}
        onSpeak={handleTextToSpeech}
        isFinished={isFinished}
        setIsFinished={setIsFinished}
        onFinish={() => setIsFinished(true)}
        onSubmit={handleSubmitAttempt}
        speakingExercise={speakingExercise}
        showFinishButton={false}
        isHistoryView={isHistoryView}
        completedAt={speakingAttempt.attempt?.completedAt}
      />

      <section className="min-h-0 flex-1 space-y-8 overflow-y-auto scroll-smooth px-4 pb-4 pt-1 md:px-10 md:pb-10 md:pt-6">
        <SpeakingP2Content
          question={speakingExercise.questions?.[0]}
          onSpeak={handleTextToSpeech}
          autoSpeak={
            !isHistoryView &&
            speakingAttempt.attempt?.status === 'IN_PROGRESS' &&
            conversationHistory.length === 0
          }
        />

        {(practiceError || speakingAttempt.attemptError || recorder.recordingError) && (
          <div role="alert" className="-mt-5! w-fit max-w-[90%] rounded-xl border-2 border-red-700 bg-red-50 px-4 py-3 text-sm font-bold text-red-700"><Toast message={practiceError || speakingAttempt.attemptError || recorder.recordingError} type="error" />
            <p>{practiceError || speakingAttempt.attemptError || recorder.recordingError}</p>
            {speakingAttempt.attemptError
              .toLowerCase()
              .includes('đăng nhập') && (
              <Link to="/login" className="mt-1 inline-block underline">
                Đăng nhập
              </Link>
            )}
          </div>
        )}

        {conversationHistory.map((conversationItem, index) =>
          review.isRerecording && conversationItem.questionId === review.reviewQuestionId ? null : (
          <div key={`${conversationItem.questionId}-${index}`}>
            <div className="flex animate-in flex-col items-end fade-in slide-in-from-left-2 duration-500">
              <SpeakingAnswerBubble
                key={`${speakingAttempt.attempt?.attemptId}-${conversationItem.questionId}-${review.audioVersions[conversationItem.questionId] ?? 0}`}
                attemptId={speakingAttempt.attempt?.attemptId}
                questionId={conversationItem.questionId}
                transcript={conversationItem.answer}
              />
            </div>
            <SpeakingInlineAssessment
              attempt={speakingAttempt.attempt}
              questionId={conversationItem.questionId}
              isFinalAnswer={index === conversationHistory.length - 1}
              onRetry={speakingAttempt.retry}
              onRetryError={setPracticeError}
              readOnly={isHistoryView}
            />
          </div>
        ))}
      </section>

      {!isHistoryView && speakingAttempt.attempt?.status === 'IN_PROGRESS' &&
        (conversationHistory.length === 0 || review.isRerecording || isSavingAnswer) && (
        <SpeakingP2Footer
          currentAnswer={currentAnswer}
          isRecording={recorder.isRecording}
          onMicrophoneToggle={handleMicrophoneToggle}
          onRestartRecording={() => {
            setPracticeError('')
            recorder.restartRecording(maxRecordingSeconds)
          }}
          onAnswerSubmit={handleAnswerSubmit}
          preparationTimeRemaining={preparationTimeRemaining}
          setPreparationTimeRemaining={setPreparationTimeRemaining}
          preparationTimeLimit={preparationTimeLimit}
          isPreparationStarted={isPreparationStarted}
          setIsPreparationStarted={setIsPreparationStarted}
          recordingSeconds={recorder.recordingSeconds}
          maxRecordingSeconds={maxRecordingSeconds}
          recordingLimitReached={recorder.recordingLimitReached}
          isSaving={isSavingAnswer}
          isBusy={recorder.isStartingRecording || recorder.isRestartingRecording}
          isRestarting={recorder.isRestartingRecording}
        />
      )}
      {!isHistoryView && !isSavingAnswer && review.reviewQuestionId &&
        speakingAttempt.attempt?.status === 'IN_PROGRESS' && (
          review.isRerecording ? (
            <SpeakingCancelRerecordButton
              onCancel={handleCancelRerecording}
              disabled={isSavingAnswer || recorder.isStartingRecording || recorder.isRestartingRecording}
            />
          ) : (
            <SpeakingReviewActions
              isLastQuestion
              isSubmitting={isActionBusy}
              onRerecord={() => {
                setIsPreparationStarted(true)
                setPreparationTimeRemaining(0)
                review.beginRerecording()
              }}
              onNext={handleSubmitAttempt}
            />
          )
        )}
      {!isHistoryView && (
        <SpeakingAttemptActionFooter
          status={speakingAttempt.attempt?.status}
          allAnswersSaved={conversationHistory.length === 1 && !review.reviewQuestionId && !isSavingAnswer}
          isSubmitting={isActionBusy}
          isRestarting={isActionBusy}
          onSubmit={handleSubmitAttempt}
          onRestart={handleRestartAttempt}
        />
      )}
    </main>
  )
}
