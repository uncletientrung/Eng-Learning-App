import Toast from "../../ui/Toast";
import useAdminConfirm from "../useAdminConfirm";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, RefreshCw, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AdminPageTitle from "../AdminPageTitle";
import { getAdminImageSrc } from "../adminUtils";
import { formatReviewAnswer } from "../../sections/shared/review/QuestionReview.jsx";
import { deleteAdminExamSubmission, getAdminExamSubmission } from "../../../services/adminExamSubmissionApi";
import { examModules, formatCorrect, formatDate, formatDuration, formatScore, getLearnerName, getPartsLabel, getTestTitle, hasScore, isInProgress, statusNames } from "./examSubmission";

const errorClass = `
  mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px]
  py-[13px] text-[15px] text-[#a63240] [&_p]:mb-2 [&_p]:mt-0
`;
const infoListClass = `
  m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-[14px] gap-y-2
  text-[14px] max-[760px]:grid-cols-1 max-[760px]:gap-y-[3px]
  [&_dt]:text-[#6b7080] [&_dd]:m-0 [&_dd]:min-w-0
  [&_dd]:[overflow-wrap:anywhere] [&_dd]:font-extrabold
`;

// Câu chọn nhiều đáp án lưu thành mảng: mỗi đáp án một dòng.
function formatAnswer(value) {
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter(Boolean).join("\n");
  } catch { /* Đáp án dạng chữ thường. */ }
  return formatReviewAnswer(value);
}

const getPoints = ({ isCorrect, maxPoints = 1, points = isCorrect ? maxPoints : 0 }) => points;

function groupByPart(attempt, exam) {
  const groups = new Map();
  exam.getReviewItems(exam.getAnswers(attempt))
    .sort((a, b) => a.questionNumber - b.questionNumber)
    .forEach((answer) => groups.set(answer.part, [...(groups.get(answer.part) ?? []), answer]));
  return [...groups]
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([part, answers]) => ({
      part,
      answers,
      title: exam.getPartTitle(attempt, part),
      correct: answers.reduce((sum, answer) => sum + getPoints(answer), 0),
      total: answers.reduce((sum, answer) => sum + (answer.maxPoints ?? 1), 0),
    }));
}

function ResultBadge({ answer, userAnswer }) {
  const points = getPoints(answer);
  if (answer.isCorrect) return <span className="admin-badge admin-badge-green">Đúng</span>;
  if (points > 0) return <span className="admin-badge admin-badge-amber">Đúng {points}/{answer.maxPoints}</span>;
  return userAnswer
    ? <span className="admin-badge admin-badge-red">Sai</span>
    : <span className="admin-badge">Bỏ trống</span>;
}

export default function ExamSubmissionDetailPage({ module }) {
  const ask = useAdminConfirm();
  const exam = examModules[module];
  const { id } = useParams();
  const navigate = useNavigate();
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const coverUrl = getAdminImageSrc(submission?.testImageUrl);
  const parts = useMemo(() => (submission ? groupByPart(submission, exam) : []), [submission, exam]);

  useEffect(() => {
    const controller = new AbortController();
    getAdminExamSubmission(module, id, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setSubmission(data); })
      .catch((requestError) => { if (!controller.signal.aborted) setError(requestError.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [module, id, refreshVersion]);

  function retryLoad() {
    setLoading(true);
    setError("");
    setRefreshVersion((version) => version + 1);
  }

  async function deleteSubmission() {
    if (!await ask({
      title: `Xóa bài nộp ${exam.name}?`,
      message: <>Bạn có chắc muốn xóa bài nộp <strong>#{submission.id}</strong> của <strong>{getLearnerName(submission)}</strong>?</>,
      note: "Thao tác này sẽ xóa cả câu trả lời và không thể hoàn tác.",
    })) return;

    setDeleting(true);
    setError("");
    try {
      await deleteAdminExamSubmission(module, submission.userId, submission.id);
      navigate(exam.path, { replace: true, state: { notice: `Đã xóa bài nộp ${exam.name}.` } });
    } catch (requestError) {
      setError(requestError.message);
      setDeleting(false);
    }
  }

  if (loading) return <div><div className="admin-list-empty admin-detail-card" role="status">Đang tải bài làm...</div></div>;
  if (!submission) return <div><div className={errorClass} role="alert">
    <Toast message={error} type="error" /><p>{error}</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="admin-button" onClick={retryLoad}><RefreshCw size={14} /> Thử lại</button>
      <Link className="admin-button" to={exam.path}><ArrowLeft size={15} /> Danh sách bài nộp</Link>
    </div>
  </div></div>;

  return (
    <div>
      <div className="
        mb-[22px] flex items-start justify-between gap-4 [&_p]:mt-[5px] [&_p]:mb-0 [&_p]:text-[15px]
        [&_p]:text-[#6b7080] max-[760px]:mb-4 max-[760px]:items-stretch
        max-[760px]:flex-col
      ">
        <div><AdminPageTitle title={`Chi tiết bài nộp #${submission.id}`} /><p>{[getTestTitle(submission), getPartsLabel(submission, exam)].filter(Boolean).join(" · ")}</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="admin-button is-danger" onClick={deleteSubmission} disabled={deleting}><Trash2 size={14} /> {deleting ? "Đang xóa..." : "Xóa bài nộp"}</button>
          <Link className="admin-button" to={`${exam.path}?userId=${submission.userId}`}>Xem lịch sử học viên</Link>
          <Link className="admin-button" to={exam.path}><ArrowLeft size={15} /> Danh sách bài nộp</Link>
        </div>
      </div>
      {error && <div className={errorClass} role="alert"><Toast message={error} type="error" />{error}</div>}
      <div className="mb-[14px] grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
        <section className="admin-detail-card">
          <h3>Thông tin học viên</h3>
          <dl className={infoListClass}>
            <dt>Họ tên</dt><dd>{getLearnerName(submission)}</dd>
            <dt>Username</dt><dd>{submission.username || "—"}</dd>
            <dt>Email</dt><dd>{submission.email || "—"}</dd>
            <dt>Trạng thái</dt><dd>{statusNames[isInProgress(submission) ? "IN_PROGRESS" : "SUBMITTED"]}</dd>
          </dl>
        </section>
        <section className="admin-detail-card">
          <h3>Thông tin bài làm</h3>
          <div className="flex items-start gap-5">
            {coverUrl && !coverFailed && <img className="
              block aspect-[500/677] w-[116px] shrink-0 rounded-xl border border-[#e4e7ed] object-cover
            " src={coverUrl} alt={`Ảnh đề ${getTestTitle(submission)}`} onError={() => setCoverFailed(true)} />}
            <dl className={`${infoListClass} min-w-0 flex-1`}>
              <dt>Đề bài</dt><dd>{getTestTitle(submission)}</dd>
              <dt>Bắt đầu</dt><dd>{formatDate(submission.startedAt)}</dd>
              <dt>Hoàn thành</dt><dd>{isInProgress(submission) ? "Chưa hoàn thành" : formatDate(submission.completedAt)}</dd>
              <dt>Thời gian làm</dt><dd>{formatDuration(submission)}</dd>
              <dt>Số câu đúng</dt><dd>{formatCorrect(submission)}</dd>
              <dt>Điểm</dt><dd>{isInProgress(submission) ? "Chưa có" : hasScore(submission) ? `${formatScore(submission)} / 9` : `Không tính điểm khi luyện từng ${exam.partName}`}</dd>
            </dl>
          </div>
        </section>
      </div>
      {parts.length ? parts.map(({ part, title, answers, correct, total }) => (
        <section className="admin-detail-card mb-5" key={part}>
          <h3>{part ? `${exam.partName} ${part}` : "Câu trả lời"}{title && ` · ${title}`}</h3>
          <p>{isInProgress(submission) ? "Học viên chưa nộp bài, chỉ hiện những câu đã trả lời." : `Đúng ${correct}/${total} câu`}</p>
          <div className="admin-detail-table-scroll">
            <table className="admin-data-table">
              <colgroup>
                <col style={{ width: "8%" }} />
                <col style={{ width: "36%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "22%" }} />
                <col style={{ width: "12%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Câu</th>
                  <th scope="col">Câu hỏi</th>
                  <th scope="col">Học viên trả lời</th>
                  <th scope="col">Đáp án đúng</th>
                  <th scope="col">Kết quả</th>
                </tr>
              </thead>
              <tbody>
                {answers.map((answer) => {
                  const userAnswer = formatAnswer(answer.userAnswer);
                  return (
                    <tr key={answer.id}>
                      <td><strong>{answer.questionNumber}</strong></td>
                      <td className="whitespace-pre-line">{answer.questionText || "—"}</td>
                      <td className="whitespace-pre-line">{userAnswer || "—"}</td>
                      <td className="whitespace-pre-line">{answer.correctAnswer || "—"}</td>
                      <td>{isInProgress(submission) ? "Chưa chấm" : <ResultBadge answer={answer} userAnswer={userAnswer} />}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )) : <div className="admin-list-empty admin-detail-card"><strong>Không có câu trả lời chi tiết</strong>Câu trả lời của bài nộp này không còn trong hệ thống.</div>}
    </div>
  );
}
