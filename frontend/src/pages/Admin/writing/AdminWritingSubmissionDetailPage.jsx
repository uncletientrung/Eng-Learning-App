import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, Save, Trash2, X } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  deleteAdminWritingSubmission,
  getAdminWritingSubmission,
  updateAdminWritingSubmission,
} from "../../../services/adminApi";
import { getAdminImageSrc, infoListClass, longTextClass, pageHeaderClass } from "../../../components/admin/adminUtils";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { listUrl } from "../../../components/admin/useUrlState";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });
const criterionNames = {
  TASK_ACHIEVEMENT: "Task Achievement",
  TASK_RESPONSE: "Task Response",
  COHERENCE_COHESION: "Coherence and Cohesion",
  LEXICAL_RESOURCE: "Lexical Resource",
  GRAMMAR: "Grammatical Range and Accuracy",
};
const criterionFields = [
  { key: "feedback", label: "Nhận xét" },
  { key: "strengths", label: "Điểm mạnh" },
  { key: "weaknesses", label: "Điểm cần cải thiện" },
  { key: "suggestions", label: "Gợi ý" },
];

function displayDate(value) {
  return value ? dateFormat.format(new Date(value)) : "Chưa hoàn thành";
}

function makeDraftCriteria(submission) {
  const savedCriteria = new Map(
    (submission.criteria || []).map((criterion) => [criterion.criterionCode, criterion]),
  );
  const taskCriterionCode = submission.writingType === "TASK_1"
    ? "TASK_ACHIEVEMENT"
    : "TASK_RESPONSE";
  const savedTaskCriterionCode = savedCriteria.has(taskCriterionCode)
    ? taskCriterionCode
    : submission.writingType === "TASK_1" && savedCriteria.has("TASK_RESPONSE")
      ? "TASK_RESPONSE"
      : taskCriterionCode;
  return [
    savedTaskCriterionCode,
    "COHERENCE_COHESION",
    "LEXICAL_RESOURCE",
    "GRAMMAR",
  ].map((criterionCode) => {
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

export default function AdminWritingSubmissionDetailPage() {
  const ask = useAdminConfirm();
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editRequested = searchParams.get("edit") === "true";
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [editing, setEditing] = useState(false);
  const markDirty = useUnsavedForm();
  const [draftCriteria, setDraftCriteria] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminWritingSubmission(id)
      .then((data) => {
        if (active) {
          setSubmission(data);
          setEditing(editRequested && data.status === "COMPLETED");
          if (editRequested && data.status === "COMPLETED") {
            setDraftCriteria(makeDraftCriteria(data));
          }
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [editRequested, id, refreshVersion]);

  function retryLoad() {
    setLoading(true);
    setError("");
    setRefreshVersion((version) => version + 1);
  }

  function startEditing() {
    setDraftCriteria(makeDraftCriteria(submission));
    setError("");
    setEditing(true);
  }

  function cancelEditing() {
    markDirty(false);
    setEditing(false);
  }

  function updateDraftCriterion(criterionCode, field, value) {
    setDraftCriteria((criteria) => criteria.map((criterion) =>
      criterion.criterionCode === criterionCode
        ? { ...criterion, [field]: value }
        : criterion,
    ));
  }

  const draftOverallScore = Math.round(
    (draftCriteria.reduce((total, criterion) => total + Number(criterion.score || 0), 0) /
      Math.max(draftCriteria.length, 1)) * 2,
  ) / 2;

  async function saveGrading(event) {
    event.preventDefault();
    setNotice("");
    setSaving(true);
    setError("");
    try {
      const updated = await updateAdminWritingSubmission(id, {
        criteria: draftCriteria.map((criterion) => ({
          ...criterion,
          score: Number(criterion.score),
        })),
      });
      setSubmission(updated);
      setNotice("Đã lưu kết quả chấm Writing.");
      setEditing(false);
      markDirty(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubmission() {
    if (!await ask({
      title: "Xóa bài nộp Writing?",
      message: <>Bạn có chắc muốn xóa bài nộp <strong>#{submission.attemptId}</strong>?</>,
      note: "Thao tác này sẽ xóa cả kết quả chấm và không thể hoàn tác.",
    })) return;

    setDeleting(true);
    setError("");
    try {
      await deleteAdminWritingSubmission(submission.attemptId);
      navigate(listUrl("/admin/writing/submissions"), { replace: true, state: { notice: "Đã xóa bài nộp Writing." } });
    } catch (requestError) {
      setError(requestError.message);
      setDeleting(false);
    }
  }

  if (loading) return <div><div className="admin-list-empty admin-detail-card" role="status">Đang tải bài làm...</div></div>;
  if (error && !submission) return <div><AdminErrorBox message={error} onRetry={retryLoad} /></div>;
  if (!submission) return <div><div className="admin-list-empty admin-detail-card">Không tìm thấy bài nộp.</div></div>;

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Bài nộp Writing", to: "/admin/writing/submissions" }, { label: `Bài nộp #${submission.attemptId}` }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={`Chi tiết bài nộp #${submission.attemptId}`} /></div>
        <div className="flex flex-wrap gap-2">
          {!editing && submission.status === "COMPLETED" && <button type="button" className="admin-button is-primary" onClick={startEditing}><Pencil size={14} /> Sửa kết quả</button>}
          {editing && <button type="button" className="admin-button" onClick={cancelEditing} disabled={saving}><X size={14} /> Hủy sửa</button>}
          <button type="button" className="admin-button is-danger" onClick={deleteSubmission} disabled={deleting || saving}><Trash2 size={14} /> {deleting ? "Đang xóa..." : "Xóa bài nộp"}</button>
          <Link className="admin-button" to={`/admin/writing/submissions?userId=${submission.userId}`} >Xem lịch sử học viên</Link>
          <Link className="admin-button" to={listUrl("/admin/writing/submissions")}><ArrowLeft size={15} /> Danh sách bài nộp</Link>
        </div>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />
      <AdminErrorBox message={error} />
      <div className="mb-[14px] grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
        <section className="admin-detail-card">
          <h3>Thông tin học viên</h3>
          <dl className={infoListClass}>
            <dt>Họ tên</dt><dd>{submission.fullName}</dd>
            <dt>Username</dt><dd>{submission.username}</dd>
            <dt>Email</dt><dd>{submission.email}</dd>
            <dt>Trạng thái</dt><dd>{submission.status === "COMPLETED" ? "Đã hoàn thành" : "Đang làm dở"}</dd>
          </dl>
        </section>
        <section className="admin-detail-card">
          <h3>Thông tin bài làm</h3>
          <dl className={infoListClass}>
            <dt>Đề bài</dt><dd>{submission.exerciseTitle}</dd>
            <dt>Chủ đề</dt><dd>{submission.topicName}</dd>
            <dt>Bắt đầu</dt><dd>{displayDate(submission.startedAt)}</dd>
            <dt>Hoàn thành</dt><dd>{displayDate(submission.completedAt)}</dd>
            <dt>Điểm tổng</dt><dd>{submission.overallScore == null ? "Chưa có" : `${Number(submission.overallScore).toFixed(1)} / 9`}</dd>
          </dl>
        </section>
      </div>
      <section className={`
        admin-detail-card mb-5
      `}>
        <h3>Đề bài</h3>
        {submission.imageUrl && <img className="
          my-[10px] block max-h-[280px] max-w-full rounded-xl border border-(--am-line)
          object-contain
        " src={getAdminImageSrc(submission.imageUrl)} alt={`Hình minh họa ${submission.exerciseTitle}`} />}
        <div className={longTextClass}>{submission.questionText}</div>
        {submission.instruction && <div className="
          mt-[9px] text-[14px] leading-[1.6] [&_strong]:mb-0.5 [&_strong]:block
          [&_p]:m-0 [&_p]:whitespace-pre-wrap [&_p]:text-(--am-muted)
        "><strong>Hướng dẫn</strong><p>{submission.instruction}</p></div>}
      </section>
      <section className={`
        admin-detail-card mb-5
      `}>
        <h3>Câu trả lời của học viên</h3>
        <div className={longTextClass}>{submission.userResponse || "Bài làm trống."}</div>
      </section>
      <section className="admin-detail-card">
        <h3>Kết quả theo tiêu chí</h3><p>{editing ? "Nội dung bài viết và các lỗi gốc của AI được giữ nguyên." : "Điểm tổng được tính lại từ bốn tiêu chí."}</p>
        {editing ? (
          <form onSubmit={saveGrading} onInput={markDirty}>
            <div className="
              mb-3 rounded-xl bg-(--am-subtle) px-3 py-2 text-[15px] font-extrabold
              text-(--am-ink)
            ">Điểm tổng sau khi lưu: <span className="text-(--am-blue)">{draftOverallScore.toFixed(1)} / 9</span> <span className="font-normal">(tự tính từ bốn tiêu chí)</span></div>
            <div className="grid grid-cols-2 gap-3 max-[760px]:grid-cols-1">
              {draftCriteria.map((criterion) => (
                <article className="rounded-xl border border-(--am-line) p-[14px] [&_h4]:m-0 [&_h4]:text-[15px]" key={criterion.criterionCode}>
                  <h4>{criterionNames[criterion.criterionCode]}</h4>
                  <label className="mt-3 block text-[14px] font-bold text-(--am-muted)">Điểm (0–9, bước 0,5) *
                    <input className="admin-field mt-1" type="number" min="0" max="9" step="0.5" required value={criterion.score} onChange={(event) => updateDraftCriterion(criterion.criterionCode, "score", event.target.value)} />
                  </label>
                  {criterionFields.map((field) => (
                    <label className="mt-3 block text-[14px] font-bold text-(--am-muted)" key={field.key}>{field.label}
                      <textarea className="admin-field mt-1 min-h-[78px] leading-[1.6]" value={criterion[field.key]} onChange={(event) => updateDraftCriterion(criterion.criterionCode, field.key, event.target.value)} />
                    </label>
                  ))}
                </article>
              ))}
            </div>
            <div className="flex justify-end gap-2 border-t border-(--am-line) px-4 py-3">
              <button type="button" className="admin-button" onClick={cancelEditing} disabled={saving}>Hủy</button>
              <button type="submit" className="admin-button is-primary" disabled={saving}><Save size={14} /> {saving ? "Đang lưu..." : "Lưu kết quả"}</button>
            </div>
          </form>
        ) : submission.criteria?.length ? (
          <div className="grid grid-cols-2 gap-3 max-[760px]:grid-cols-1">
            {submission.criteria.map((criterion) => (
              <article className="rounded-xl border border-(--am-line) p-[14px] [&_h4]:m-0 [&_h4]:text-[15px]" key={criterion.criterionCode}>
                <h4>{criterionNames[criterion.criterionCode] || criterion.criterionCode}</h4>
                <span className="my-[9px] inline-block text-xl font-black text-(--am-blue)">{Number(criterion.score).toFixed(1)} / 9</span>
                {criterionFields.map((field) => <div className="
                  mt-[9px] text-[14px] leading-[1.6] [&_strong]:mb-0.5 [&_strong]:block
                  [&_p]:m-0 [&_p]:whitespace-pre-wrap [&_p]:text-(--am-muted)
                " key={field.key}><strong>{field.label}</strong><p>{criterion[field.key] || "—"}</p></div>)}
                <div className="
                  mt-[9px] text-[14px] leading-[1.6] [&_strong]:mb-0.5 [&_strong]:block
                  [&_p]:m-0 [&_p]:whitespace-pre-wrap [&_p]:text-(--am-muted)
                ">
                  <strong>Lỗi ({criterion.issues?.length || 0})</strong>
                  {criterion.issues?.length ? criterion.issues.map((issue, index) => (
                    <p key={`${issue.originalText}-${index}`}><b>{issue.category || "Lỗi"}:</b> “{issue.originalText}” → “{issue.correction}” — {issue.explanation}</p>
                  )) : <p>Không có lỗi nào được lưu.</p>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="admin-list-empty"><strong>Chưa có điểm theo tiêu chí</strong>{submission.status === "COMPLETED" ? "Bài nộp chưa có dữ liệu chấm được lưu." : "Bài đang làm dở, chưa được chấm."}</div>
        )}
      </section>
    </div>
  );
}
