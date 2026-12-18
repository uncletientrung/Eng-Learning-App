import Toast from "../../components/ui/Toast";
import { useMemo, useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import LibraryHeader from '../../components/sections/shared/library/LibraryHeader'
import QuestionTypeFilter from '../../components/sections/shared/library/QuestionTypeFilter'
import WritingTestList from '../../components/sections/writing/WritingTestList'
import WritingPagination from '../../components/sections/writing/WritingPagination'
import WritingHistoryList from '../../components/sections/writing/WritingHistoryList'
import MainLayout from '../../components/layout/MainLayout'

import { getWritingExercises } from '../../services/writingAPI.js';
import { getTopicByModule } from '../../services/topicAPI';
import { getAccessToken } from '../../services/authApi.js'
import {
  getWritingTaskType,
  getWritingTaskTypeForTopic,
  writingTaskOptions,
} from '../../constant/writingConstant.js'
import {
  deleteWritingHistoryAttempt,
  getInProgressWritingAttempt,
  getUnattemptedWritingExerciseIds,
  getWritingHistory,
  restartWritingExercise,
} from '../../services/writingGradingApi.js'

function WritingLibrary() {
  const [activeTaskFilter, setActiveTaskFilter] = useState('ALL')
  const [activeChartFilters, setActiveChartFilters] = useState([])
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [searchParams] = useSearchParams()
  const requestedStatus = searchParams.get('status')
  const practiceStatus = ['ALL', 'NOT_STARTED', 'PRACTICED'].includes(
    requestedStatus
  )
    ? requestedStatus
    : searchParams.get('view') === 'history'
      ? 'PRACTICED'
      : 'ALL'

  const [tests, setTests] = useState([]);
  const [topics, setTopics] = useState([]);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deletingAttemptId, setDeletingAttemptId] = useState(null);
  const [unattemptedExerciseIds, setUnattemptedExerciseIds] = useState([]);
  const [unattemptedLoading, setUnattemptedLoading] = useState(false);
  const [unattemptedError, setUnattemptedError] = useState('');
  const [draftChoice, setDraftChoice] = useState(null)
  const [openingDraft, setOpeningDraft] = useState(false)
  const [draftError, setDraftError] = useState('')
  const openingDraftRef = useRef(false)

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate()

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError('');
        const [exerciseData, topicData] = await Promise.all([
          getWritingExercises(),
          getTopicByModule('WRITING'),
        ]);

        const safeExercises = Array.isArray(exerciseData) ? exerciseData.reverse() : [];
        const safeTopics = Array.isArray(topicData) ? topicData : [];
    

        setTests(safeExercises);
        setTopics(safeTopics);
      } catch (err) {
          console.error('Lỗi tải dữ liệu:', err);
          setError('Không thể tải dữ liệu Writing.');
      } finally {
          setLoading(false);
        }
      }

    fetchData();
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return undefined;

    let cancelled = false;
    async function fetchHistory() {
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const historyData = await getWritingHistory(token);
        if (!cancelled) {
          setHistory(Array.isArray(historyData) ? historyData : []);
        }
      } catch (requestError) {
        if (!cancelled) setHistoryError(requestError.message);
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    }

    fetchHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token || practiceStatus !== 'NOT_STARTED') return undefined;

    let cancelled = false;
    async function fetchUnattemptedExercises() {
      setUnattemptedLoading(true);
      setUnattemptedError('');
      try {
        const exerciseIds = await getUnattemptedWritingExerciseIds(token);
        if (!cancelled) {
          setUnattemptedExerciseIds(
            Array.isArray(exerciseIds) ? exerciseIds.map(Number) : []
          );
        }
      } catch (requestError) {
        if (!cancelled) setUnattemptedError(requestError.message);
      } finally {
        if (!cancelled) setUnattemptedLoading(false);
      }
    }

    fetchUnattemptedExercises();
    return () => {
      cancelled = true;
    };
  }, [practiceStatus]);

  const visibleTopics = useMemo(() => {
    if (activeTaskFilter === 'ALL') return topics
    return topics.filter(
      (topic) => getWritingTaskTypeForTopic(topic.name) === activeTaskFilter
    )
  }, [topics, activeTaskFilter])

  // Chỉ hiện thể loại đang có đề, kèm số đề như Reading và Listening.
  const topicOptions = useMemo(
    () =>
      visibleTopics
        .map((topic) => ({
          id: Number(topic.id),
          name: topic.name,
          count: tests.filter((test) => Number(test.topicId) === Number(topic.id)).length,
        }))
        .filter((topic) => topic.count > 0),
    [visibleTopics, tests]
  )

  const keyword = search.trim().toLowerCase()

  const filteredTests = useMemo(() => {
    return tests.filter((test) => {
      const topicTaskType = getWritingTaskTypeForTopic(test.topic?.name)
      const matchesTask = activeTaskFilter === 'ALL' ||
        (getWritingTaskType(test.writingType, test.topic?.name) === activeTaskFilter &&
          topicTaskType === activeTaskFilter)
      const matchesTopic = activeChartFilters.length === 0 ||
        activeChartFilters.includes(Number(test.topicId))
      const matchesStatus = practiceStatus !== 'NOT_STARTED' ||
        unattemptedExerciseIds.includes(Number(test.id))
      const matchesSearch = (test.title ?? '').toLowerCase().includes(keyword)
      return matchesTask && matchesTopic && matchesStatus && matchesSearch
    })
  }, [tests, unattemptedExerciseIds, activeTaskFilter, activeChartFilters, practiceStatus, keyword])

  const filteredHistory = useMemo(() => {
    return history.filter((attempt) => {
      const topicTaskType = getWritingTaskTypeForTopic(attempt.topicName)
      const matchesTask = activeTaskFilter === 'ALL' ||
        (getWritingTaskType(attempt.writingType, attempt.topicName) === activeTaskFilter &&
          topicTaskType === activeTaskFilter)
      const matchesTopic = activeChartFilters.length === 0 ||
        activeChartFilters.includes(Number(attempt.topicId))
      const matchesSearch = (attempt.exerciseTitle ?? '').toLowerCase().includes(keyword)
      return matchesTask && matchesTopic && matchesSearch
    })
  }, [history, activeTaskFilter, activeChartFilters, keyword])

  const handleTaskFilterChange = (filter) => {
    setActiveTaskFilter(filter)
    setActiveChartFilters([])
    setCurrentPage(1)
  }


  const handleChartFilterChange = (topicIds) => {
    setActiveChartFilters(topicIds)
    setCurrentPage(1)
  }

  const handleSearchChange = (value) => {
    setSearch(value)
    setCurrentPage(1)
  }

  const handleTestClick = async (test) => {
    if (openingDraftRef.current) return
    const token = getAccessToken()
    if (!token) {
      navigate(`/writing/${test.id}`)
      return
    }

    openingDraftRef.current = true
    setOpeningDraft(true)
    setDraftError('')
    try {
      const attempt = await getInProgressWritingAttempt(test.id, token)
      if (attempt) {
        setDraftChoice(test)
      } else {
        navigate(`/writing/${test.id}`)
      }
    } catch (requestError) {
      setDraftError(
        requestError.message || 'Không thể kiểm tra bản nháp Writing.'
      )
    } finally {
      openingDraftRef.current = false
      setOpeningDraft(false)
    }
  }

  const handleStartFresh = async () => {
    if (!draftChoice || openingDraftRef.current) return
    const token = getAccessToken()
    if (!token) {
      navigate('/login')
      return
    }

    openingDraftRef.current = true
    setOpeningDraft(true)
    setDraftError('')
    try {
      await restartWritingExercise(draftChoice.id, token)
      navigate(`/writing/${draftChoice.id}`)
    } catch (requestError) {
      setDraftError(requestError.message || 'Không thể làm mới bài Writing.')
    } finally {
      openingDraftRef.current = false
      setOpeningDraft(false)
    }
  }

  const handlePracticeStatusChange = (status) => {
    if (status !== 'ALL' && !getAccessToken()) {
      navigate('/login')
      return
    }

    setCurrentPage(1)
    navigate(status === 'ALL' ? '/writing' : `/writing?status=${status}`)
  }

  const handleAttemptClick = (attempt) => {
    navigate(`/writing/${attempt.exerciseId}?attemptId=${attempt.attemptId}`)
  }

  const handleDeleteAttempt = async (attempt) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa lượt làm bài "${attempt.exerciseTitle}" không? Thao tác này không thể hoàn tác.`
    )
    if (!confirmed) return

    const token = getAccessToken()
    if (!token) {
      navigate('/login')
      return
    }

    setDeletingAttemptId(attempt.attemptId)
    setDeleteError('')
    try {
      await deleteWritingHistoryAttempt(attempt.attemptId, token)
      const remainingHistory = history.filter(
        (item) => item.attemptId !== attempt.attemptId
      )
      setHistory(remainingHistory)

      const exerciseStillPracticed = remainingHistory.some(
        (item) => Number(item.exerciseId) === Number(attempt.exerciseId)
      )
      if (!exerciseStillPracticed) {
        setUnattemptedExerciseIds((ids) =>
          ids.includes(Number(attempt.exerciseId))
            ? ids
            : [...ids, Number(attempt.exerciseId)]
        )
      }
    } catch (requestError) {
      setDeleteError(requestError.message)
    } finally {
      setDeletingAttemptId(null)
    }
  }

  const isPracticed = practiceStatus === 'PRACTICED'
  const statusNotReady = isPracticed
    ? historyLoading || historyError
    : practiceStatus === 'NOT_STARTED' && (unattemptedLoading || unattemptedError)
  const resultCount = loading || error || statusNotReady
    ? null
    : (isPracticed ? filteredHistory : filteredTests).length

  return (
      <MainLayout >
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
            max-w-[1400px]
            flex-grow
            rounded-[24px] bg-white
            px-6 pb-20 pt-8
            shadow-[0_18px_50px_rgba(31,41,55,0.10)]
            md:w-[calc(100%-3rem)]
            md:px-10
            lg:px-12
            border-4 border-[#111]
          "
        >
          <LibraryHeader
            skillName="Writing"
            description="Phát triển kỹ năng Writing-tests với bộ đề thi được mô phỏng bám sát định dạng thực tế."
          />

          <QuestionTypeFilter
            skillName="Writing"
            searchPlaceholder="Tìm đề Writing..."
            search={search}
            onSearchChange={handleSearchChange}
            typeLabel="Loại bài"
            singleType
            types={writingTaskOptions}
            selectedTypes={activeTaskFilter === 'ALL' ? [] : [activeTaskFilter]}
            onTypesChange={([task = 'ALL']) => handleTaskFilterChange(task)}
            topics={topicOptions}
            topicNoun="thể loại"
            selectedTopics={activeChartFilters}
            onTopicsChange={handleChartFilterChange}
            status={practiceStatus}
            onStatusChange={handlePracticeStatusChange}
            resultCount={resultCount}
            resultUnit={isPracticed ? 'lượt làm' : 'đề'}
          />

          {openingDraft && !draftChoice && (
            <p role="status" className="py-2 text-sm text-slate-600">
              Đang kiểm tra bản nháp Writing...
            </p>
          )}
          {draftError && !draftChoice && (
            <p role="alert" className="py-2 text-sm font-bold text-red-700"><Toast message={draftError} type="error" />
              {draftError}
            </p>
          )}

          {loading ? (
            <p className="py-6 text-slate-500">
              Đang tải dữ liệu...
            </p>
          ) : error ? (
            <p className="py-6 text-red-600"><Toast message={error} type="error" />{error}</p>
          ) : practiceStatus === 'PRACTICED' ? (
            <WritingHistoryList
              attempts={filteredHistory}
              loading={historyLoading}
              error={historyError}
              deleteError={deleteError}
              deletingAttemptId={deletingAttemptId}
              onAttemptClick={handleAttemptClick}
              onDeleteAttempt={handleDeleteAttempt}
            />
          ) : practiceStatus === 'NOT_STARTED' && unattemptedLoading ? (
            <p className="py-6 text-slate-500">Đang tải trạng thái bài luyện...</p>
          ) : practiceStatus === 'NOT_STARTED' && unattemptedError ? (
            <p className="py-6 text-red-600"><Toast message={unattemptedError} type="error" />{unattemptedError}</p>
          ) : (
            <>
              <WritingTestList
                tests={filteredTests}
                onTestClick={handleTestClick}
              />

              <WritingPagination
                currentPage={currentPage}
                totalPages={Math.max(
                  1,
                  Math.ceil(filteredTests.length / 10)
                )}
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
            aria-labelledby="writing-draft-title"
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/60 p-4"
          >
            <div className="w-full max-w-md rounded-2xl border-[3px] border-[#111] bg-[#fffdf5] p-6 shadow-[4px_4px_0_rgba(0,0,0,0.2)]">
              <h2 id="writing-draft-title" className="text-xl font-black text-[#111]">
                Tiếp tục bài Writing đang làm?
              </h2>
              <p className="mt-3 text-sm text-slate-700">
                Đã tìm thấy nội dung bạn lưu dở cho đề này. Bạn có thể tiếp tục
                từ bản nháp hoặc làm mới để xóa bản nháp hiện tại.
              </p>
              {draftError && (
                <p role="alert" className="mt-3 text-sm font-bold text-red-700"><Toast message={draftError} type="error" />
                  {draftError}
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={openingDraft}
                  onClick={() => navigate(`/writing/${draftChoice.id}?resume=1`)}
                  className="rounded-lg border-2 border-[#111] bg-[#6f8f4b] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  Tiếp tục làm bài
                </button>
                <button
                  type="button"
                  disabled={openingDraft}
                  onClick={handleStartFresh}
                  className="rounded-lg border-2 border-[#111] bg-[#ffc926] px-4 py-2 text-sm font-bold text-[#111] disabled:opacity-50"
                >
                  {openingDraft ? 'Đang làm mới...' : 'Làm mới'}
                </button>
                <button
                  type="button"
                  disabled={openingDraft}
                  onClick={() => {
                    setDraftChoice(null)
                    setDraftError('')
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

export default WritingLibrary