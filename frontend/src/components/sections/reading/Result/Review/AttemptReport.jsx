import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import ReviewActionButtons from './ReviewActionButtons';
import ReviewHeader from './ReviewHeader';
import ReviewHero from './ReviewHero';
import ReviewLayout from './ReviewLayout.jsx';
import ReviewQuestionList from './ReviewQuestionList';
import ReviewStatsGrid from './ReviewStatsGrid';
import ReviewTypeTable from './ReviewTypeTable';
import API_URL from '../../../../../constant/apiConfig';
import { getAccessToken, getCurrentUser } from '../../../../../services/authApi';

function calculateBreakdown(answers) {
  const groups = new Map();
  answers.forEach(({ questionType: type, isCorrect, maxPoints = 1, points = isCorrect ? maxPoints : 0 }) => {
    if (!groups.has(type)) groups.set(type, { type, total: 0, correct: 0, wrong: 0 });
    const group = groups.get(type);
    group.total += maxPoints;
    group.correct += points;
    group.wrong += maxPoints - points;
  });
  return [...groups.values()];
}

function formatDuration(startedAt, completedAt) {
  const seconds = Math.max(0, Math.floor((new Date(completedAt) - new Date(startedAt)) / 1000)) || 0;
  return `${Math.floor(seconds / 60)} phút ${seconds % 60} giây`;
}

// Trang kết quả dùng chung của Reading và Listening: điểm tổng, thống kê theo dạng câu hỏi và giải thích từng câu.
// getAnswers và renderExtra nhận lượt làm bài đã tải.
function AttemptReport({ skill, title, examMinutes, getAnswers, calculateBand, renderExtra }) {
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
          `${API_URL}/users/${user?.userId ?? user?.id}/${skill}-attempts/${submissionid}`,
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
        console.error('Lỗi tải kết quả bài làm:', requestError);
        setError('Không thể tải kết quả bài làm. Vui lòng thử lại sau.');
      }
    }

    fetchAttempt();
    return () => controller.abort();
  }, [skill, submissionid]);

  if (error) {
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center font-bold text-red-700">
        {error}
        <Link to={returnTo ?? `/${skill}`} className="text-brand-dark underline underline-offset-4">Quay về</Link>
      </div>
    );
  }
  if (!attempt) {
    return <p role="status" className="flex min-h-screen items-center justify-center">Đang tải kết quả...</p>;
  }

  const answers = [...getAnswers(attempt)].sort((a, b) => a.questionNumber - b.questionNumber);
  const partQuery = part == null ? '' : `&part=${encodeURIComponent(part)}`;

  return (
    <>
      <ReviewLayout>
        <ReviewHeader backHref={returnTo ?? `/${skill}`} />
        {timeUp && (
          <p role="status" className="mb-6 rounded-xl bg-[#FFE787] px-4 py-3 text-sm font-bold text-[#1e3006]">
            Đã hết {examMinutes} phút nên bài của bạn được nộp tự động.
          </p>
        )}
        <ReviewHero title={title} timeLabel={formatDuration(attempt.startedAt, attempt.completedAt)} />
        <ReviewStatsGrid
          correct={attempt.correctAnswersNum}
          band={calculateBand(attempt.correctAnswersNum, attempt.totalQuestions)}
          total={attempt.totalQuestions}
        />
        {answers.length > 0 && <ReviewTypeTable rows={calculateBreakdown(answers)} />}
        <ReviewActionButtons
          retryHref={`/${skill}/exam/${attempt.testId}`}
          sameExamHref={`/${skill}/exam/${attempt.testId}?mode=review&attemptId=${submissionid}${partQuery}`}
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
          {renderExtra?.(attempt)}
        </div>
      </div>
    </>
  );
}

export default AttemptReport;
