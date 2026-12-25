import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Headphones,
  Pencil,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  deleteAdminSpeakingSubmission,
  getAdminSpeakingAudio,
  getAdminSpeakingSubmission,
  retryAdminSpeakingGrading,
  updateAdminSpeakingSubmission,
} from "../../../services/adminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { fieldLabelClass, formatDate, infoListClass, longTextClass, pageHeaderClass } from "../../../components/admin/adminUtils";

const statusNames = {
  IN_PROGRESS: "Đang làm",
  SUBMITTED: "Đã nộp",
  GRADING: "Đang chấm",
  GRADING_FAILED: "Chấm lỗi",
  GRADED: "Đã chấm",
};
const criterionNames = {
  FLUENCY_COHERENCE: "Fluency & Coherence",
  LEXICAL_RESOURCE: "Lexical Resource",
  GRAMMAR_ACCURACY: "Grammar Accuracy",
  PRONUNCIATION: "Pronunciation",
};
const criterionCodes = Object.keys(criterionNames);
const criterionFields = [
  { key: "feedback", label: "Nhận xét" },
  { key: "strengths", label: "Điểm mạnh" },
  { key: "weaknesses", label: "Cần cải thiện" },
  { key: "suggestions", label: "Gợi ý" },
];
const typeNames = { INTRODUCTION_INTERVIEW: "Part 1", TOPIC: "Part 2", TOPIC_DISCUSS: "Part 3" };

function makeDraftCriteria(submission) {
  const savedCriteria = new Map(
    (submission.criteria || []).map((criterion) => [
      criterion.criterionCode,
      criterion,
    ]),
  );
  return criterionCodes.map((criterionCode) => {
    const saved = savedCriteria.get(criterionCode);
    return {
      criterionCode,
      score: String(saved?.score ?? 0),
      feedback: saved?.feedback || "",
      strengths: saved?.strengths || "",
      weaknesses: saved?.weaknesses || "",
      suggestions: saved?.suggestions || "",
    };
  });
}

function AudioAnswer({ answer }) {
  const [audioUrl, setAudioUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  async function loadAudio() {
    setLoading(true);
    setError("");
    try {
      const blob = await getAdminSpeakingAudio(answer.id);
      setAudioUrl(URL.createObjectURL(blob));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl bg-slate-50 p-3">
      {audioUrl ? (
        <audio
          className="w-full"
          controls
          preload="metadata"
          src={audioUrl}
        >
          Trình duyệt không hỗ trợ phát audio.
        </audio>
      ) : (
        <button
          type="button"
          disabled={loading}
          className="admin-button"
          onClick={loadAudio}
        >
          <Headphones size={15} />
          {loading ? "Đang tải audio..." : "Tải bản ghi nghe"}
        </button>
      )}
      {error && <p className="admin-field-error mt-2" role="alert">{error}</p>}
    </div>
  );
}

export default function AdminSpeakingSubmissionDetailPage() {
  const ask = useAdminConfirm();
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const editRequested = searchParams.get("edit") === "true";
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const markDirty = useUnsavedForm();
  const [draftCriteria, setDraftCriteria] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminSpeakingSubmission(id)
      .then((data) => {
        if (!active) return;
        setSubmission(data);
        if (editRequested && data.status === "GRADED") {
          setDraftCriteria(makeDraftCriteria(data));
          setEditing(true);
        } else if (editRequested) {
          setError("Chỉ có thể sửa kết quả khi lượt Speaking đã được chấm xong.");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editRequested, id, refresh]);

  const draftOverallScore =
    Math.round(
      (draftCriteria.reduce(
        (total, criterion) => total + Number(criterion.score || 0),
        0,
      ) /
        Math.max(draftCriteria.length, 1)) *
        2,
    ) / 2;

  function startEditing() {
    setDraftCriteria(makeDraftCriteria(submission));
    setError("");
    setEditing(true);
  }

  function updateDraftCriterion(criterionCode, field, value) {
    setDraftCriteria((criteria) =>
      criteria.map((criterion) =>
        criterion.criterionCode === criterionCode
          ? { ...criterion, [field]: value }
          : criterion,
      ),
    );
  }

  function cancelEditing() {
    markDirty(false);
    setEditing(false);
    setSearchParams({}, { replace: true });
  }

  async function saveGrading(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = await updateAdminSpeakingSubmission(id, {
        criteria: draftCriteria.map((criterion) => ({
          ...criterion,
          score: Number(criterion.score),
        })),
      });
      setSubmission(updated);
      setEditing(false);
      markDirty(false);
      setSearchParams({}, { replace: true });
      setNotice("Đã lưu kết quả chấm Speaking.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubmission() {
    if (!await ask({
      title: "Xóa bài nộp Speaking?",
      message: <>Bạn có chắc muốn xóa bài nộp <strong>#{submission.attemptId}</strong> của <strong>{submission.userName}</strong>?</>,
      note: "Thao tác này sẽ xóa cả kết quả chấm, file ghi âm và không thể hoàn tác.",
    })) return;

    setDeleting(true);
    setError("");
    try {
      await deleteAdminSpeakingSubmission(submission.attemptId);
      navigate(listUrl("/admin/speaking/submissions"), { replace: true, state: { notice: "Đã xóa bài nộp Speaking." } });
    } catch (requestError) {
      setError(requestError.message);
      setDeleting(false);
    }
  }

  async function retry() {
    if (!await ask({
      title: "Chấm lại bài nộp?",
      message: <>Bạn có chắc muốn gửi bài nộp <strong>#{id}</strong> vào hàng chờ chấm lại?</>,
      danger: false,
      confirmLabel: "Chấm lại",
    })) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await retryAdminSpeakingGrading(id);
      setNotice("Đã gửi yêu cầu chấm lại. Hãy tải lại trang sau ít phút để xem kết quả.");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="admin-detail-card admin-list-empty" role="status">Đang tải bài nộp Speaking...</div>;
  if (error && !submission) return (
    <AdminErrorBox message={error} onRetry={() => { setLoading(true); setError(""); setRefresh((value) => value + 1); }}>
      <Link className="admin-button" to={listUrl("/admin/speaking/submissions")}><ArrowLeft size={15} /> Danh sách bài nộp</Link>
    </AdminErrorBox>
  );
  if (!submission) return null;

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Bài nộp Speaking", to: "/admin/speaking/submissions" }, { label: `Bài nộp #${submission.attemptId}` }]} />
      <header className={pageHeaderClass}>
        <div><AdminPageTitle title={`Chi tiết bài nộp #${submission.attemptId}`} /></div>
        <div className="flex flex-wrap gap-2">
          {submission.status === "GRADED" && !editing && (
            <button
              type="button"
              onClick={startEditing}
              className="admin-button is-primary"
            >
              <Pencil size={14} /> Sửa kết quả
            </button>
          )}
          {editing && (
            <button
              type="button"
              disabled={saving}
              onClick={cancelEditing}
              className="admin-button"
            >
              <X size={14} /> Hủy sửa
            </button>
          )}
          {submission.status === "GRADING_FAILED" && (
            <button
              type="button"
              disabled={busy || deleting}
              onClick={retry}
              className="admin-button is-primary"
            >
              <RefreshCw size={14} />
              {busy ? "Đang gửi..." : "Chấm lại"}
            </button>
          )}
          <button
            type="button"
            disabled={deleting || saving || busy}
            onClick={deleteSubmission}
            className="admin-button is-danger"
          >
            <Trash2 size={14} />
            {deleting ? "Đang xóa..." : "Xóa bài nộp"}
          </button>
          <Link
            className="admin-button"
            to={listUrl("/admin/speaking/submissions")}
          >
            <ArrowLeft size={15} />
            Danh sách bài nộp
          </Link>
        </div>
      </header>
      <Toast message={notice} onClose={() => setNotice("")} />
      <AdminErrorBox message={error} />
      <div className="mb-[14px] grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
        <section className="admin-detail-card">
          <h3>Thông tin học viên</h3>
          <dl className={infoListClass}>
            <dt>Họ tên</dt><dd>{submission.userName}</dd>
            <dt>Email</dt><dd>{submission.userEmail}</dd>
            <dt>Trạng thái</dt><dd>{statusNames[submission.status] || submission.status}</dd>
          </dl>
        </section>
        <section className="admin-detail-card">
          <h3>Thông tin bài làm</h3>
          <dl className={infoListClass}>
            <dt>Đề bài</dt><dd>{[submission.exerciseTitle, typeNames[submission.speakingType]].filter(Boolean).join(" · ")}</dd>
            <dt>Chủ đề</dt><dd>{submission.topicName || "—"}</dd>
            <dt>Bắt đầu</dt><dd>{formatDate(submission.startedAt)}</dd>
            <dt>Hoàn thành</dt><dd>{formatDate(submission.completedAt)}</dd>
            <dt>Điểm tổng</dt><dd>{submission.overallScore == null ? "Chưa có" : `${submission.overallScore} / 9`}</dd>
          </dl>
        </section>
      </div>
      {submission.overallFeedback && (
        <section className="admin-detail-card mb-4">
          <h3>Nhận xét tổng quan</h3>
          <div className={longTextClass}>{submission.overallFeedback}</div>
        </section>
      )}
      <h3 className="admin-section-title">Câu trả lời</h3>
      <div className="grid gap-3">
        {submission.answers.map((answer) => (
          <article
            key={answer.id}
            className="admin-detail-card"
          >
            <h4 className="m-0 text-base font-black">
              Câu {answer.questionNumber}
            </h4>
            <p className="mb-3 mt-2 whitespace-pre-wrap text-base leading-6">
              {answer.questionText}
            </p>
            <div className="rounded-xl bg-(--am-subtle) p-3">
              <p className="mb-1 mt-0 text-[14px] font-bold text-(--am-muted)">
                Lời nói đã chép lại
              </p>
              <p className="mb-0 whitespace-pre-wrap text-base">
                {answer.transcript || "Không có bản chép lời."}
              </p>
            </div>
            {answer.answerFeedback && (
              <p className="mb-0 mt-3 text-base">
                <strong>Nhận xét câu trả lời:</strong> {answer.answerFeedback}
              </p>
            )}
            <AudioAnswer answer={answer} />
          </article>
        ))}
      </div>
      <h3 className="admin-section-title">Điểm theo tiêu chí</h3>
      {editing ? (
        <form onSubmit={saveGrading} onInput={markDirty}>
          <div className="grid gap-3 md:grid-cols-2">
            {draftCriteria.map((criterion) => (
              <article
                className="admin-detail-card"
                key={criterion.criterionCode}
              >
                <header className="mb-3 flex items-start justify-between gap-3">
                  <h4 className="m-0 text-base font-black">
                    {criterionNames[criterion.criterionCode]}
                  </h4>
                  <label className={`${fieldLabelClass} w-28 shrink-0`}>
                    Điểm / 9 *
                    <input
                      className="admin-field"
                      type="number"
                      min="0"
                      max="9"
                      step="0.5"
                      required
                      value={criterion.score}
                      onChange={(event) =>
                        updateDraftCriterion(
                          criterion.criterionCode,
                          "score",
                          event.target.value,
                        )
                      }
                    />
                  </label>
                </header>
                {criterionFields.map((field) => (
                  <label
                    className={`${fieldLabelClass} mb-3`}
                    key={field.key}
                  >
                    {field.label}
                    <textarea
                      className="admin-field"
                      rows="3"
                      value={criterion[field.key]}
                      onChange={(event) =>
                        updateDraftCriterion(
                          criterion.criterionCode,
                          field.key,
                          event.target.value,
                        )
                      }
                    />
                  </label>
                ))}
                {criterion.issues?.length > 0 && (
                  <ul className="list-disc space-y-1 pl-5 text-[15px] text-slate-600">
                    {criterion.issues.map((issue, index) => (
                      <li key={`${issue.originalText}-${index}`}>
                        <strong>{issue.originalText}</strong>
                        {issue.correction && <> → {issue.correction}</>}
                        {issue.explanation && <> — {issue.explanation}</>}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--am-line) bg-(--am-surface) p-4">
            <p className="m-0 text-base font-bold">
              Điểm tổng sau khi lưu:{" "}
              <span className="text-[#4f7cf7]">
                {draftOverallScore.toFixed(1)} / 9
              </span>{" "}
              <span className="font-normal text-slate-500">
                (tự tính từ bốn tiêu chí)
              </span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={cancelEditing}
                className="admin-button"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="admin-button is-primary"
              >
                <Save size={14} />
                {saving ? "Đang lưu..." : "Lưu kết quả"}
              </button>
            </div>
          </div>
        </form>
      ) : submission.criteria.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {submission.criteria.map((criterion) => (
            <article
              className="admin-detail-card"
              key={criterion.criterionCode}
            >
              <header className="mb-3 flex items-start justify-between gap-3">
                <h4 className="m-0 text-base font-black">
                  {criterionNames[criterion.criterionCode] ||
                    criterion.criterionCode}
                </h4>
                <span className="text-lg font-black">
                  {criterion.score}
                  <span className="text-[15px] text-slate-500"> / 9</span>
                </span>
              </header>
              {criterion.feedback && (
                <p className="text-base leading-6">{criterion.feedback}</p>
              )}
              {criterion.strengths && (
                <p className="text-base">
                  <strong>Điểm mạnh:</strong> {criterion.strengths}
                </p>
              )}
              {criterion.weaknesses && (
                <p className="text-base">
                  <strong>Cần cải thiện:</strong> {criterion.weaknesses}
                </p>
              )}
              {criterion.suggestions && (
                <p className="text-base">
                  <strong>Gợi ý:</strong> {criterion.suggestions}
                </p>
              )}
              {criterion.issues?.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-[15px] text-slate-600">
                  {criterion.issues.map((issue, index) => (
                    <li key={`${issue.originalText}-${index}`}>
                      <strong>{issue.originalText}</strong>
                      {issue.correction && <> → {issue.correction}</>}
                      {issue.explanation && <> — {issue.explanation}</>}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="admin-list-empty admin-detail-card">Chưa có kết quả theo tiêu chí.</div>
      )}
    </div>
  );
}
