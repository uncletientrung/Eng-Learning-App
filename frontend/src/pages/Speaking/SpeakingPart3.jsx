import Toast from "../../components/ui/Toast";
import { useEffect, useState, useCallback } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import SpeakingHeader from '../../components/sections/speaking/speaking-part1/SpeakingP1Header'
import SpeakingP3Content from '../../components/sections/speaking/speaking-part3/SpeakingP3Content'
import SpeakingP3Footer from '../../components/sections/speaking/speaking-part3/SpeakingP3Footer'
import SpeakingAttemptActionFooter from '../../components/sections/speaking/SpeakingAttemptActionFooter'
import SpeakingReviewActions, { SpeakingCancelRerecordButton } from '../../components/sections/speaking/SpeakingReviewActions'
import useSpeakingAttempt from '../../hooks/useSpeakingAttempt'
import useSpeakingAnswerReview from '../../hooks/useSpeakingAnswerReview'
import useSpeakingRecorder from '../../hooks/useSpeakingRecorder'
import { speak } from '../../utils/speech'
import { getSpeakingExerciseById } from '../../services/speakingAPI'
import { getSpeakingResponseTime } from '../../utils/speakingTiming'

export default function SpeakingPart3() {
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

  const [isMuted, setIsMuted] = useState(false) // Nút mute
  const [selectedVoice, setSelectedVoice] = useState('British') // Giọng được chọn
  const [isVoiceMenuOpen, setIsVoiceMenuOpen] = useState(false) // Bật tắt menu chọn giọng

  const [currentAnswer, setCurrentAnswer] = useState('') // Nội dung người dùng đang nhập trong ô chat.
  const [isFinished, setIsFinished] = useState(false) // Trạng thái đã hoàn thành bài chưa
  const [isSavingAnswer, setIsSavingAnswer] = useState(false)
  const [savingQuestionId, setSavingQuestionId] = useState(null)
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

  const speakingQuestions = speakingExercise?.questions ?? [] //  danh sách câu hỏi
  const conversationHistory = (speakingAttempt.attempt?.answers ?? []).map(
    (answer) => ({
      questionId: answer.questionId,
      question:
        speakingQuestions.find((question) => question.id === answer.questionId)
          ?.questionText ?? answer.question,
      answer: answer.transcript,
    })
  )
  const savedQuestionIds = new Set(
    conversationHistory.map((answer) => answer.questionId)
  )
  const firstUnansweredQuestionIndex = speakingQuestions.findIndex(
    (question) => !savedQuestionIds.has(question.id)
  )
  const selectedQuestionId = review.reviewQuestionId ?? savingQuestionId
  const resolvedQuestionIndex =
    selectedQuestionId != null
      ? speakingQuestions.findIndex((question) => question.id === selectedQuestionId)
      : firstUnansweredQuestionIndex === -1
        ? speakingQuestions.length
        : firstUnansweredQuestionIndex
  const currentSpeakingQuestion = speakingQuestions[resolvedQuestionIndex]
  const maxRecordingSeconds = getSpeakingResponseTime(
    currentSpeakingQuestion,
    60
  )
  const allAnswersSaved =
    speakingQuestions.length > 0 &&
    conversationHistory.length === speakingQuestions.length

  useEffect(() => { // khi người dùng rời khỏi trang hoặc component SpeakingPart1 bị gỡ khỏi giao diện.
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  useEffect(() => {
    let isCancelled = false

    async function fetchSpeakingExercise() {
      try {
        setIsLoading(true)
        setErrorMessage('')
        setSpeakingExercise(null)

        const exerciseData = await getSpeakingExerciseById(speakingExerciseId)

        if (isCancelled) return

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

  const handleTextToSpeech = useCallback(
    (text) => {
      speak(text, selectedVoice, isMuted)
    },
    [selectedVoice, isMuted]
  )

  const handleMicrophoneToggle = async () => {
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
    if (!currentSpeakingQuestion || isSavingAnswer) return

    setIsSavingAnswer(true)
    setSavingQuestionId(currentSpeakingQuestion.id)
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
        currentSpeakingQuestion.id,
        submittedAnswer,
        audio
      )
      review.finishSaving(currentSpeakingQuestion.id)
      recorder.clearRecording()
      setCurrentAnswer('')
    } catch (error) {
      setPracticeError(error.message || 'Không thể lưu câu trả lời.')
    } finally {
      setIsSavingAnswer(false)
      setSavingQuestionId(null)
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
      {/* 1. Header */}
      <SpeakingHeader
        navigate={navigate}
        backTo={location.state?.returnTo || '/speaking'}
        isMuted={isMuted}
        setIsMuted={setIsMuted}
        selectedVoice={selectedVoice}
        setSelectedVoice={setSelectedVoice}
        isVoiceMenuOpen={isVoiceMenuOpen}
        setIsVoiceMenuOpen={setIsVoiceMenuOpen}
        questionNumber={Math.min(resolvedQuestionIndex + 1, speakingQuestions.length)}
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

      {/* Khu vực nội dung cuộn */}
      <section className="min-h-0 flex-1 space-y-8 overflow-y-auto scroll-smooth px-4 pb-4 pt-1 md:px-10 md:pb-10 md:pt-6">
        {/* Lịch sử câu hỏi và câu trả lời đã gửi */}
        {conversationHistory.map((conversationItem, conversationIndex) => (
          <SpeakingP3Content
            key={`${conversationItem.questionId}-${conversationIndex}`}
            question={conversationItem.question}
            answer={
              review.isRerecording && conversationItem.questionId === review.reviewQuestionId
                ? ''
                : conversationItem.answer
            }
            setShowHint={() => {}}
            onSpeak={handleTextToSpeech}
            test={speakingExercise}
            autoSpeak={false}
            assessment={{
              attempt: speakingAttempt.attempt,
              questionId: conversationItem.questionId,
              audioVersion: review.audioVersions[conversationItem.questionId],
              isFinalAnswer: conversationIndex === conversationHistory.length - 1,
              onRetry: speakingAttempt.retry,
              onRetryError: setPracticeError,
              readOnly: isHistoryView,
            }}
          />
        ))}

        {/* Câu hỏi hiện tại: chưa truyền câu trả lời đang nhập */}
        {!isFinished && !isHistoryView && speakingAttempt.attempt?.status === 'IN_PROGRESS' &&
          !review.reviewQuestionId && currentSpeakingQuestion &&
          !savedQuestionIds.has(currentSpeakingQuestion.id) && (
          <SpeakingP3Content
            key={`current-${currentSpeakingQuestion.id}`}
            question={currentSpeakingQuestion.questionText}
            answer=""
            onSpeak={handleTextToSpeech}
            test={speakingExercise}
          />
        )}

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
      </section>

      {/* 4. Footer ghi âm và nhập câu trả lời */}
      {!isFinished &&
        !isHistoryView &&
        speakingAttempt.attempt?.status === 'IN_PROGRESS' &&
        (!review.reviewQuestionId || review.isRerecording || isSavingAnswer) &&
        currentSpeakingQuestion && (
        <SpeakingP3Footer
          answer={currentAnswer}
          recording={recorder.isRecording}
          recordingSeconds={recorder.recordingSeconds}
          maxRecordingSeconds={maxRecordingSeconds}
          recordingLimitReached={recorder.recordingLimitReached}
          onMicClick={handleMicrophoneToggle}
          onRestartRecording={() => {
            setPracticeError('')
            recorder.restartRecording(maxRecordingSeconds)
          }}
          onSubmit={handleAnswerSubmit}
          isSaving={isSavingAnswer}
          isBusy={recorder.isStartingRecording || recorder.isRestartingRecording}
          isRestarting={recorder.isRestartingRecording}
        />
      )}
      {!isFinished && !isHistoryView && !isSavingAnswer && review.reviewQuestionId &&
        speakingAttempt.attempt?.status === 'IN_PROGRESS' && (
          review.isRerecording ? (
            <SpeakingCancelRerecordButton
              onCancel={handleCancelRerecording}
              disabled={isSavingAnswer || recorder.isStartingRecording || recorder.isRestartingRecording}
            />
          ) : (
            <SpeakingReviewActions
              isLastQuestion={allAnswersSaved}
              isSubmitting={isActionBusy}
              onRerecord={review.beginRerecording}
              onNext={allAnswersSaved ? handleSubmitAttempt : review.advance}
            />
          )
        )}
      {!isFinished && !isHistoryView && (
        <SpeakingAttemptActionFooter
          status={speakingAttempt.attempt?.status}
          allAnswersSaved={allAnswersSaved && !review.reviewQuestionId && !isSavingAnswer}
          isSubmitting={isActionBusy}
          isRestarting={isActionBusy}
          onSubmit={handleSubmitAttempt}
          onRestart={handleRestartAttempt}
        />
      )}
    </main>
  )
}
