import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import ReviewActionButtons from '../../components/sections/reading/Result/Review/ReviewActionButtons';
import ReviewHeader from '../../components/sections/reading/Result/Review/ReviewHeader';
import ReviewHero from '../../components/sections/reading/Result/Review/ReviewHero';
import ReviewLayout from '../../components/sections/reading/Result/Review/ReviewLayout.jsx';
import ReviewQuestionList from '../../components/sections/reading/Result/Review/ReviewQuestionList';
import ReviewStatsGrid from '../../components/sections/reading/Result/Review/ReviewStatsGrid';
import ReviewTypeTable from '../../components/sections/reading/Result/Review/ReviewTypeTable';
import API_URL from '../../constant/apiConfig';
import { getAccessToken, getCurrentUser } from '../../services/authApi';

// Điểm quy về thang 40 câu: [số câu đúng tối thiểu, band].
const READING_BANDS = [
  [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5],
  [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [3, 2], [2, 1.5], [1, 1],
];

function calculateReadingBand(correct, total) {
  if (!total) return 0;
  const score = Math.round((correct / total) * 40);
  return READING_BANDS.find(([minimum]) => score >= minimum)?.[1] ?? 0;
}

function calculateBreakdown(answers) {
  const groups = new Map();
  answers.forEach(({ questionType: type, isCorrect }) => {
    if (!groups.has(type)) groups.set(type, { type, total: 0, correct: 0, wrong: 0 });
    const group = groups.get(type);
    group.total += 1;
    group[isCorrect ? 'correct' : 'wrong'] += 1;
  });
  return [...groups.values()];
}

function formatDuration(startedAt, completedAt) {
  const seconds = Math.max(0, Math.floor((new Date(completedAt) - new Date(startedAt)) / 1000)) || 0;
  return `${Math.floor(seconds / 60)} phút ${seconds % 60} giây`;
}

// Trang kết quả duy nhất của Reading: điểm tổng, thống kê theo dạng câu hỏi và giải thích từng câu.
function ReviewPage() {
  const { submissionid } = useParams();
  const [searchParams] = useSearchParams();
  const part = searchParams.get('part');
  const { returnTo, timeUp } = useLocation().state ?? {};
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchAttempt() {
      try {
        const user = getCurrentUser();
        const response = await fetch(
          `${API_URL}/users/${user?.userId ?? user?.id}/reading-attempts/${submissionid}`,
          {
            headers: { Authorization: `Bearer ${getAccessToken()}` },
            signal: controller.signal,
          }
        );
        if (!response.ok) throw new Error(`Lỗi HTTP: ${response.status}`);
        const data = await response.json();
        if (!controller.signal.aborted) setAttempt(data);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        console.error('Lỗi tải kết quả Reading:', requestError);
        setError('Không thể tải kết quả bài làm. Vui lòng thử lại sau.');
      }
    }

    fetchAttempt();
    return () => controller.abort();
  }, [submissionid]);

  if (error) {
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center font-bold text-red-700">
        {error}
        <Link to={returnTo ?? '/reading'} className="text-brand-dark underline underline-offset-4">Quay về</Link>
      </div>
    );
  }
  if (!attempt) {
    return <p role="status" className="flex min-h-screen items-center justify-center">Đang tải kết quả...</p>;
  }

  const answers = [...(attempt.userReadingAnswers ?? [])].sort((a, b) => a.questionNumber - b.questionNumber);
  const partQuery = part == null ? '' : `&part=${encodeURIComponent(part)}`;

  return (
    <>
      <ReviewLayout>
        <ReviewHeader backHref={returnTo ?? '/reading'} />
        {timeUp && (
          <p role="status" className="mb-6 rounded-xl bg-[#FFE787] px-4 py-3 text-sm font-bold text-[#1e3006]">
            Đã hết 60 phút nên bài của bạn được nộp tự động.
          </p>
        )}
        <ReviewHero title="Reading" timeLabel={formatDuration(attempt.startedAt, attempt.completedAt)} />
        <ReviewStatsGrid
          correct={attempt.correctAnswersNum}
          band={calculateReadingBand(attempt.correctAnswersNum, attempt.totalQuestions)}
          total={attempt.totalQuestions}
        />
        {answers.length > 0 && <ReviewTypeTable rows={calculateBreakdown(answers)} />}
        <ReviewActionButtons
          retryHref={`/reading/exam/${attempt.testId}`}
          sameExamHref={`/reading/exam/${attempt.testId}?mode=review&attemptId=${submissionid}${partQuery}`}
          sameExamState={{ returnTo }}
        />
      </ReviewLayout>

      <div className="bg-[#e6ecd9] py-10">
        <div className="mx-auto max-w-5xl px-6 md:px-10">
          {answers.length > 0 ? (
            <ReviewQuestionList answers={answers} />
          ) : (
            <p className="text-center font-semibold text-slate-600">
              Lượt làm này chỉ có điểm tổng, không có câu trả lời chi tiết.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default ReviewPage;
