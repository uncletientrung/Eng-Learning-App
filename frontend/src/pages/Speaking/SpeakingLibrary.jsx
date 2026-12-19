import Toast from "../../components/ui/Toast";
import { useMemo, useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import LibraryHeader from '../../components/sections/shared/library/LibraryHeader'
import QuestionTypeFilter from '../../components/sections/shared/library/QuestionTypeFilter'
import SpeakingTestList from '../../components/sections/speaking/SpeakingTestList'
import SpeakingHistoryList from '../../components/sections/speaking/SpeakingHistoryList'
import MainLayout from '../../components/layout/MainLayout'

import WritingPagination from '../../components/sections/writing/WritingPagination'
import {
  deleteSpeakingAttemptHistory,
  getAttemptedSpeakingExerciseIds,
  getInProgressSpeakingAttempt,
  getSpeakingAttemptHistory,
  getSpeakingExercisesWithQuestions,
  restartSpeakingExercise,
} from '../../services/speakingAPI.js'
import { getTopicByModule } from '../../services/topicAPI';
import { getAuthenticatedToken } from '../../services/authApi.js'

const PAGE_SIZE = 6

const SPEAKING_PARTS = [
  { id: 'INTRODUCTION_INTERVIEW', label: 'Introduction & Interview' },
  { id: 'TOPIC', label: 'Topic' },
  { id: 'TOPIC_DISCUSS', label: 'Topic Discussion' },
]

function SpeakingLibrary() {
  const [activeTopicGroups, setActiveTopicGroups] = useState([])
  const [activePart, setActivePart] = useState('ALL')
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedStatus = searchParams.get('status')
  const practiceStatus = ['ALL', 'NOT_STARTED', 'PRACTICED'].includes(requestedStatus)
    ? requestedStatus
    : 'ALL'

  const [tests, setTests] = useState([]);
  const [topics, setTopics] = useState([]);
  const [attemptedExerciseIds, setAttemptedExerciseIds] = useState([]);
  const [history, setHistory] = useState([]);
  const [deletingAttemptId, setDeletingAttemptId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [attemptStatusLoading, setAttemptStatusLoading] = useState(false);
  const [attemptStatusError, setAttemptStatusError] = useState('');
  const [draftChoice, setDraftChoice] = useState(null)
  const [openingExercise, setOpeningExercise] = useState(false)
  const [openingError, setOpeningError] = useState('')
  const openingRequestRef = useRef(false)
  const continueButtonRef = useRef(null)

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate()

  useEffect(() => {
    if (!draftChoice || openingExercise) return undefined

    continueButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDraftChoice(null)
        setOpeningError('')
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [draftChoice, openingExercise])

  useEffect(() => {
      async function fetchData() {
        try {
          setLoading(true);
          setError('');
          const [exerciseData, topicData] = await Promise.all([
            getSpeakingExercisesWithQuestions(),
            getTopicByModule('SPEAKING'),
          ]);
  
          const safeExercises = Array.isArray(exerciseData) ? exerciseData.reverse() : [];
          const safeTopics = Array.isArray(topicData) ? topicData : [];
  
          setTests(safeExercises);
          setTopics(safeTopics);
        } catch (err) {
            console.error('Lỗi tải dữ liệu:', err);
            setError('Không thể tải dữ liệu Speaking.');
        } finally {
            setLoading(false);
          }
        }
  
      fetchData();
  }, []);

  useEffect(() => {
    if (practiceStatus === 'ALL') return undefined;

    if (!getAuthenticatedToken()) {
      navigate('/login', {
        replace: true,
        state: { from: `/speaking?status=${practiceStatus}` },
      });
      return undefined;
    }

    let cancelled = false;
    async function fetchAttemptedExercises() {
      setAttemptStatusLoading(true);
      setAttemptStatusError('');
      try {
        if (practiceStatus === 'PRACTICED') {
          const attempts = await getSpeakingAttemptHistory();
          if (!cancelled) {
            setHistory(Array.isArray(attempts) ? attempts : []);
          }
        } else {
          const exerciseIds = await getAttemptedSpeakingExerciseIds();
          if (!cancelled) {
            setAttemptedExerciseIds(
              Array.isArray(exerciseIds) ? exerciseIds.map(Number) : []
            );
          }
        }
      } catch (requestError) {
        if (!cancelled) setAttemptStatusError(requestError.message);
      } finally {
        if (!cancelled) setAttemptStatusLoading(false);
      }
    }

    fetchAttemptedExercises();
    return () => {
      cancelled = true;
    };
  }, [practiceStatus, navigate]);

  // Chỉ hiện chủ đề đang có đề, kèm số đề như Reading và Listening.
  const topicOptions = useMemo(
    () =>
      topics
        .map((topic) => ({
          id: Number(topic.id),
          name: topic.name,
          count: tests.filter((test) => Number(test.topicId) === Number(topic.id)).length,
        }))
        .filter((topic) => topic.count > 0),
    [topics, tests]
  )

  const keyword = search.trim().toLowerCase()

  // Lọc bộ câu hỏi theo nhóm chủ đề và Part
  const filteredTests = useMemo(() => {
    let result = tests.filter((test) =>
      (test.title ?? '').toLowerCase().includes(keyword)
    )

    if (activeTopicGroups.length > 0) {
      result = result.filter(
        (test) => activeTopicGroups.includes(Number(test.topicId))
      )
    }

    if (activePart !== 'ALL') {
      result = result.filter(
        (test) => test.speakingType === activePart
      )
    }

    if (practiceStatus === 'NOT_STARTED') {
      result = result.filter(
        (test) => !attemptedExerciseIds.includes(Number(test.id))
      )
    }

    return result
  }, [activeTopicGroups, activePart, attemptedExerciseIds, practiceStatus, tests, keyword])

  const filteredHistory = useMemo(
    () =>
      history.filter((attempt) => {
        if (!(attempt.exerciseTitle ?? '').toLowerCase().includes(keyword)) return false
        if (
          activeTopicGroups.length > 0 &&
          !activeTopicGroups.includes(Number(attempt.topicId))
        ) {
          return false
        }
        return activePart === 'ALL' || attempt.speakingType === activePart
      }),
    [activePart, activeTopicGroups, history, keyword]
  )

  const displayedItems =
    practiceStatus === 'PRACTICED' ? filteredHistory : filteredTests

  // Tính số trang
  const totalPages = Math.max(
    1,
    Math.ceil(displayedItems.length / PAGE_SIZE)
  )

  // Lấy dữ liệu của trang hiện tại
  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE

    return displayedItems.slice(
      startIndex,
      startIndex + PAGE_SIZE
    )
  }, [displayedItems, currentPage])

  const handleTopicGroupChange = (topicIds) => {
    setActiveTopicGroups(topicIds)
    setCurrentPage(1)
  }

  const handleSearchChange = (value) => {
    setSearch(value)
    setCurrentPage(1)
  }

  const handlePartChange = (part) => {
    setActivePart(part)
    setCurrentPage(1)
  }

  const handlePracticeStatusChange = (status) => {
    setCurrentPage(1)
    if (status !== 'ALL' && !getAuthenticatedToken()) {
      navigate('/login', {
        state: { from: `/speaking?status=${status}` },
      })
      return
    }

    setSearchParams(status === 'ALL' ? {} : { status })
  }

  const partRoutes = {
    INTRODUCTION_INTERVIEW: 'p1',
    TOPIC: 'p2',
    TOPIC_DISCUSS: 'p3',
    }

  const handleTestClick = async (test) => {
    const part = partRoutes[test.speakingType]
    if (!part || openingRequestRef.current) return
    if (!getAuthenticatedToken()) {
      navigate('/login', { state: { from: '/speaking' } })
      return
    }

    openingRequestRef.current = true
    setOpeningExercise(true)
    setOpeningError('')
    try {
      const draft = await getInProgressSpeakingAttempt(test.id)
      if (draft) {
        setDraftChoice({ test, part })
      } else {
        navigate(`/speaking/${part}/${test.id}`)
      }
    } catch (requestError) {
      setOpeningError(requestError.message || 'Không thể kiểm tra bài Speaking đang làm dở.')
    } finally {
      openingRequestRef.current = false
      setOpeningExercise(false)
    }
  }

  const handleStartFresh = async () => {
    if (!draftChoice || openingRequestRef.current) return
    openingRequestRef.current = true
    setOpeningExercise(true)
    setOpeningError('')
    try {
      await restartSpeakingExercise(draftChoice.test.id)
      navigate(`/speaking/${draftChoice.part}/${draftChoice.test.id}`)
    } catch (requestError) {
      setOpeningError(requestError.message || 'Không thể bắt đầu bài Speaking mới.')
    } finally {
      openingRequestRef.current = false
      setOpeningExercise(false)
    }
  }

  const handleHistoryClick = (attempt) => {
    const part = partRoutes[attempt.speakingType]
    if (!part) return

    navigate(
      `/speaking/${part}/${attempt.exerciseId}?attemptId=${attempt.attemptId}&history=1`
    )
  }

  const handleDeleteAttempt = async (attempt) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa lượt làm Speaking "${attempt.exerciseTitle}" không?`
    )
    if (!confirmed) return

    setDeletingAttemptId(attempt.attemptId)
    setDeleteError('')
    try {
      await deleteSpeakingAttemptHistory(attempt.attemptId)
      setHistory((previousHistory) =>
        previousHistory.filter(
          (item) => item.attemptId !== attempt.attemptId
        )
      )
      setCurrentPage(
        Math.max(1, Math.ceil((filteredHistory.length - 1) / PAGE_SIZE))
      )
    } catch (requestError) {
      setDeleteError(requestError.message || 'Không thể xóa lượt làm Speaking.')
    } finally {
      setDeletingAttemptId(null)
    }
  }

  const statusNotReady = practiceStatus !== 'ALL' && (attemptStatusLoading || attemptStatusError)

  return (
    <MainLayout>
      <section className="relative flex min-h-[101vh] w-full flex-col overflow-hidden bg-brand">
        <div
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.15]"
          style={{
            backgroundImage: `
              linear-gradient(rgb(255,255,255) 1px, transparent 1px),
              linear-gradient(90deg, rgb(255,255,255) 1px, transparent 1px)
            `,
            backgroundSize: '32px 32px',
          }}
        />
        <main
          className="
            relative z-10 mx-auto
            mt-32 mb-10 w-[calc(100%-2rem)]
            max-w-350
            grow
            rounded-3xl bg-white
            px-6 pb-20 pt-8
            shadow-[0_18px_50px_rgba(31,41,55,0.10)]
            md:w-[calc(100%-3rem)]
            md:px-10
            lg:px-12
            border-4 border-[#111]
          "
        >
          <LibraryHeader
            skillName="Speaking"
            description="Luyện nói tiếng Anh với bộ câu hỏi theo chủ đề, rèn luyện phản xạ và phát triển khả năng diễn đạt."
          />

          <QuestionTypeFilter
            skillName="Speaking"
            searchPlaceholder="Tìm đề Speaking..."
            search={search}
            onSearchChange={handleSearchChange}
            typeLabel="Loại bài"
            singleType
            types={SPEAKING_PARTS}
            selectedTypes={activePart === 'ALL' ? [] : [activePart]}
            onTypesChange={([part = 'ALL']) => handlePartChange(part)}
            topics={topicOptions}
            selectedTopics={activeTopicGroups}
            onTopicsChange={handleTopicGroupChange}
            status={practiceStatus}
            onStatusChange={handlePracticeStatusChange}
            resultCount={loading || error || statusNotReady ? null : displayedItems.length}
            resultUnit={practiceStatus === 'PRACTICED' ? 'lượt làm' : 'đề'}
          />
          {openingExercise && !draftChoice && (
            <p role="status" className="py-2 text-sm text-slate-600">
              Đang kiểm tra bài làm dở...
            </p>
          )}
          {openingError && !draftChoice && (
            <p role="alert" className="py-2 text-sm font-bold text-red-700"><Toast message={openingError} type="error" />
              {openingError}
            </p>
          )}
          {loading ? (
            <p className="py-6 text-slate-500">
              Đang tải dữ liệu...
            </p>
          ) : error ? (
            <p className="py-6 text-red-600"><Toast message={error} type="error" />{error}</p>
          ) : practiceStatus !== 'ALL' && attemptStatusLoading ? (
            <p className="py-6 text-slate-500">
              {practiceStatus === 'PRACTICED'
                ? 'Đang tải lịch sử bài luyện...'
                : 'Đang tải trạng thái bài luyện...'}
            </p>
          ) : practiceStatus !== 'ALL' && attemptStatusError ? (
            <p className="py-6 text-red-600"><Toast message={attemptStatusError} type="error" />{attemptStatusError}</p>
          ) : (
            <>
              {practiceStatus === 'PRACTICED' ? (
                <SpeakingHistoryList
                  attempts={paginatedItems}
                  loading={false}
                  error=""
                  deleteError={deleteError}
                  deletingAttemptId={deletingAttemptId}
                  onAttemptClick={handleHistoryClick}
                  onDeleteAttempt={handleDeleteAttempt}
                />
              ) : (
                <SpeakingTestList
                  tests={paginatedItems}
                  onTestClick={handleTestClick}
                />
              )}

              <WritingPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                variant="green"
              />
            </>
          )}
        </main>
        {draftChoice && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="speaking-draft-title"
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 p-4"
          >
            <div className="w-full max-w-md rounded-2xl border-[3px] border-[#111] bg-[#fffdf5] p-6 shadow-[4px_4px_0_rgba(0,0,0,0.2)]">
              <h2 id="speaking-draft-title" className="text-xl font-black text-[#111]">
                Tiếp tục bài đang làm?
              </h2>
              <p className="mt-3 text-sm text-slate-700">
                Bạn đã có bài làm dở cho đề này. Tiếp tục để tải các câu trả lời đã lưu,
                hoặc làm mới để xóa bài làm dở cùng các bản ghi âm đã lưu và bắt đầu lại.
                Dữ liệu đã xóa không thể khôi phục.
              </p>
              {openingError && (
                <p role="alert" className="mt-3 text-sm font-bold text-red-700"><Toast message={openingError} type="error" />
                  {openingError}
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  ref={continueButtonRef}
                  disabled={openingExercise}
                  onClick={() => navigate(`/speaking/${draftChoice.part}/${draftChoice.test.id}`)}
                  className="rounded-lg border-2 border-[#111] bg-[#6f8f4b] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  Tiếp tục làm bài
                </button>
                <button
                  type="button"
                  disabled={openingExercise}
                  onClick={handleStartFresh}
                  className="rounded-lg border-2 border-[#111] bg-[#ffc926] px-4 py-2 text-sm font-bold text-[#111] disabled:opacity-50"
                >
                  {openingExercise ? 'Đang tạo...' : 'Làm mới'}
                </button>
                <button
                  type="button"
                  disabled={openingExercise}
                  onClick={() => {
                    setDraftChoice(null)
                    setOpeningError('')
                  }}
                  className="rounded-lg border-2 border-[#111] bg-white px-4 py-2 text-sm font-bold text-[#111] disabled:opacity-50"
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </MainLayout>
  )
}

export default SpeakingLibrary