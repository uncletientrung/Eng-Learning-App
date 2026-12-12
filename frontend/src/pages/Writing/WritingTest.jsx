import Toast from "../../components/ui/Toast";
import { useState, useRef, useEffect } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import LinkButton from '../../components/ui/LinkButton'
import WritingTestHeader from '../../components/sections/writing/writing-test/WritingTestHeader'
import WritingPrompt from '../../components/sections/writing/writing-test/WritingPrompt'
import WritingGuide from '../../components/sections/writing/writing-test/WritingGuide'
import WritingEditor from '../../components/sections/writing/writing-test/WritingEditor'
import { getWritingExerciseById } from '../../services/writingAPI.js'
import { getAccessToken } from '../../services/authApi.js'
import {
  getInProgressWritingAttempt,
  getWritingHistoryAttempt,
} from '../../services/writingGradingApi.js'
import { getWritingTaskLabel } from '../../constant/writingConstant.js'

function WritingTest() {
  const location = useLocation()
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const attemptId = searchParams.get('attemptId')
  const resumeAttempt = searchParams.get('resume') === '1' && !attemptId
  const pageRef = useRef(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [test, setTest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [initialAttempt, setInitialAttempt] = useState(null)
  const [initialInProgressAttempt, setInitialInProgressAttempt] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function fetchTest() {
      try {
        setLoading(true)
        setError('')
        setTest(null)
        setInitialAttempt(null)
        setInitialInProgressAttempt(null)
        const token = getAccessToken()

        if ((attemptId || resumeAttempt) && !token) {
          throw new Error('Bạn cần đăng nhập để tải bài Writing đã lưu.')
        }

        const [data, attempt, draft] = await Promise.all([
          getWritingExerciseById(id),
          attemptId
            ? getWritingHistoryAttempt(attemptId, token)
            : Promise.resolve(null),
          resumeAttempt
            ? getInProgressWritingAttempt(id, token)
            : Promise.resolve(null),
        ])

        if (attempt && Number(attempt.exerciseId) !== Number(id)) {
          throw new Error('Lượt làm này không thuộc đề Writing đã chọn.')
        }

        if (cancelled) return
        setTest(data)
        setInitialAttempt(attempt)
        setInitialInProgressAttempt(draft)

      } catch (err) { 
        console.error('Lỗi tải bài Writing:', err)
        if (!cancelled) {
          setError(err.message || 'Không thể tải dữ liệu bài Writing.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    fetchTest()

    return () => {
      cancelled = true
    }
  }, [id, attemptId, resumeAttempt])

  const handleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await pageRef.current?.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch (error) {
      console.error(error)
    }
  }
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        document.fullscreenElement === pageRef.current
      )
    }

    document.addEventListener(
      'fullscreenchange',
      handleFullscreenChange
    )

    return () => {
      document.removeEventListener(
        'fullscreenchange',
        handleFullscreenChange
      )
    }
  }, [])

  if (loading) {
    return <div className="p-8">Đang tải bài Writing...</div>
  }

  if (error) {
    return <div className="p-8 text-red-600"><Toast message={error} type="error" />{error}</div>
  }

  if (!test) {
    return <div className="p-8">Không tìm thấy bài Writing.</div>
  }
  

  return (
    <main ref={pageRef} className="min-h-screen bg-brand relative text-slate-800">
      
      {/* Grid background */}
      <div
        className="
          absolute inset-0
          opacity-[0.15]
          pointer-events-none
        "
        style={{
          backgroundImage: `
            linear-gradient(
              rgb(255,255,255) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgb(255,255,255) 1px,
              transparent 1px
            )
          `,
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 py-8">
        {/* Quay về */}
        <LinkButton
            to={location.state?.returnTo || (attemptId ? "/writing?status=PRACTICED" : "/writing")}
            backgroundColor = "bg-white"
            textColor = 'text-black'
            className="px-10 py-2"
        >
            <ArrowLeft size={16} />
            Quay lại
        </LinkButton>

        <WritingTestHeader 
          writingType={getWritingTaskLabel(test.writingType, test.topic?.name) || 'Chưa xác định'}
          isHistoryReview={Boolean(initialAttempt)}
          submittedAt={initialAttempt?.completedAt}
        />

        <div
          className="
            grid
            grid-cols-1
            lg:grid-cols-[400px_1fr]
            xl:grid-cols-[450px_1fr]
            gap-6
            items-start
          "
        >

          {/* LEFT */}
          <div className="flex flex-col gap-4 sticky top-6">

            <WritingPrompt test={test} />

            {test.instruction?.trim() && (
              <WritingGuide test={test} />
            )}

          </div>

          {/* RIGHT */}
          <WritingEditor
              key={initialAttempt?.attemptId ?? initialInProgressAttempt?.attemptId ?? id}
            test={test}
            isFullscreen={isFullscreen}
            onFullscreen={handleFullscreen}
            token={getAccessToken()}
            initialAttempt={initialAttempt}
            initialInProgressAttempt={initialInProgressAttempt}
          />

        </div>
      </div>
    </main>
  )
}

export default WritingTest
