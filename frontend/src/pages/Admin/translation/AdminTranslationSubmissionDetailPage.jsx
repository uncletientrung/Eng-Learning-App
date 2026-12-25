import Toast from "../../../components/ui/Toast";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { getAdminTranslationSubmission, updateAdminTranslationSubmission } from "../../../services/adminApi";
import ErrorBox from "../../../components/admin/AdminErrorBox";
import { GradeBadge } from "./TranslationUi";
import { fieldLabelClass, formatDate, infoListClass, isGraded, longTextClass, pageHeaderClass } from "./translationUtils";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";

const listPath = "/admin/translation/submissions";
const issueFields = ["originalText", "correction", "explanation"];

function GradingForm({ submission, onCancel, onSaved }) {
  const nextKey = useRef(submission.issues?.length || 0);
  const [draft, setDraft] = useState(() => ({
    score: isGraded(submission) ? String(submission.score) : "",
    feedback: submission.feedback || "",
    improvedVersion: submission.improvedVersion || "",
    issues: (submission.issues || []).map((issue, index) => ({
      key: index,
      ...Object.fromEntries(issueFields.map((field) => [field, issue[field] || ""])),
    })),
  }));
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updateField = (event) => {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
  };
  const updateIssue = (key, event) => {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, issues: current.issues.map((issue) => issue.key === key ? { ...issue, [name]: value } : issue) }));
  };
  const addIssue = () => {
    markDirty();
    const key = nextKey.current++;
    setDraft((current) => ({ ...current, issues: [...current.issues, { key, originalText: "", correction: "", explanation: "" }] }));
  };
  const removeIssue = (key) => {
    markDirty();
    setDraft((current) => ({ ...current, issues: current.issues.filter((issue) => issue.key !== key) }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const updated = await updateAdminTranslationSubmission(submission.attemptId, {
        score: draft.score === "" ? null : Number(draft.score),
        feedback: draft.feedback.trim(),
        improvedVersion: draft.improvedVersion.trim(),
        issues: draft.issues
          .map((issue) => Object.fromEntries(issueFields.map((field) => [field, issue[field].trim()])))
          .filter((issue) => issueFields.some((field) => issue[field])),
      });
      onSaved(updated);
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} onInput={markDirty}>
      <ErrorBox message={error} />
      <div className="grid gap-[14px]">
        <label className={`${fieldLabelClass} max-w-[320px]`}>Điểm (0–100, để trống nếu chưa chấm)
          <input className="admin-field" name="score" type="number" min="0" max="100" step="1" placeholder="Chưa chấm" value={draft.score} onChange={updateField} />
        </label>
        <label className={fieldLabelClass}>Nhận xét tổng quan
          <textarea className="admin-field min-h-24 resize-y" name="feedback" value={draft.feedback} onChange={updateField} />
        </label>
        <label className={fieldLabelClass}>Bản dịch gợi ý
          <textarea className="admin-field min-h-24 resize-y" name="improvedVersion" value={draft.improvedVersion} onChange={updateField} />
        </label>
      </div>

      <h4 className="mb-3 mt-6 text-[18px] font-extrabold">Lỗi và gợi ý sửa ({draft.issues.length})</h4>
      <div className="grid gap-3">
        {draft.issues.map((issue, index) => (
          <article className="rounded-2xl border border-[#e4e7ed] p-4" key={issue.key}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <strong>Lỗi {index + 1}</strong>
              <button type="button" className="admin-button is-small is-icon is-danger" title="Xóa lỗi" aria-label={`Xóa lỗi ${index + 1}`} onClick={() => removeIssue(issue.key)}><Trash2 size={15} /></button>
            </div>
            <div className="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
              <label className={fieldLabelClass}>Học viên viết
                <input className="admin-field" name="originalText" value={issue.originalText} onChange={(event) => updateIssue(issue.key, event)} />
              </label>
              <label className={fieldLabelClass}>Gợi ý sửa
                <input className="admin-field" name="correction" value={issue.correction} onChange={(event) => updateIssue(issue.key, event)} />
              </label>
              <label className={`${fieldLabelClass} col-span-full`}>Giải thích
                <textarea className="admin-field min-h-[78px] resize-y" name="explanation" value={issue.explanation} onChange={(event) => updateIssue(issue.key, event)} />
              </label>
            </div>
          </article>
        ))}
      </div>
      <button type="button" className="admin-button mt-3" onClick={addIssue}><Plus size={15} /> Thêm lỗi</button>

      <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-[#e4e7ed] pt-5">
        <button type="button" className="admin-button" onClick={onCancel} disabled={saving}>Hủy</button>
        <button type="submit" className="admin-button is-primary" disabled={saving}><Save size={15} /> {saving ? "Đang lưu..." : "Lưu kết quả"}</button>
      </div>
    </form>
  );
}

function GradingResult({ submission }) {
  if (!isGraded(submission) && !submission.feedback && !submission.issues?.length && !submission.improvedVersion)
    return <div className="admin-list-empty"><strong>Chưa có kết quả chấm</strong>Bấm “Sửa kết quả” để nhập điểm và nhận xét.</div>;
  return (
    <div className="grid gap-5 [&_h4]:mb-1.5 [&_h4]:mt-0 [&_h4]:text-[17px] [&_h4]:font-extrabold">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[26px] font-black text-[#4f7cf7]">{isGraded(submission) ? `${submission.score} / 100` : "—"}</span>
        <GradeBadge submission={submission} />
      </div>
      <div><h4>Nhận xét tổng quan</h4><div className={longTextClass}>{submission.feedback || "Chưa có nhận xét."}</div></div>
      {submission.improvedVersion && <div><h4>Bản dịch gợi ý</h4><div className={longTextClass}>{submission.improvedVersion}</div></div>}
      <div>
        <h4>Lỗi và gợi ý sửa ({submission.issues?.length || 0})</h4>
        {submission.issues?.length ? (
          <div className="grid grid-cols-2 gap-3 max-[760px]:grid-cols-1">
            {submission.issues.map((issue, index) => (
              <article className="rounded-xl border border-[#e4e7ed] p-[14px] text-[15px] leading-[1.6] [&_p]:m-0" key={index}>
                <p><strong>Học viên viết:</strong> {issue.originalText || "—"}</p>
                <p><strong>Gợi ý sửa:</strong> {issue.correction || "—"}</p>
                {issue.explanation && <p className="mt-1.5! text-[#6b7080]">{issue.explanation}</p>}
              </article>
            ))}
          </div>
        ) : <div className={longTextClass}>Không có lỗi nào được ghi lại.</div>}
      </div>
    </div>
  );
}

export default function AdminTranslationSubmissionDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [submission, setSubmission] = useState(null);
  const [editing, setEditing] = useState(searchParams.get("edit") === "true");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminTranslationSubmission(id)
      .then((data) => { if (active) setSubmission(data); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [id, refreshVersion]);

  const retryLoad = () => {
    setError("");
    setRefreshVersion((version) => version + 1);
  };

  if (!submission) return error
    ? <ErrorBox message={error} onRetry={retryLoad}><Link className="admin-button" to={listUrl(listPath)}><ArrowLeft size={15} /> Danh sách bài nộp</Link></ErrorBox>
    : <div className="admin-list-empty admin-detail-card" role="status">Đang tải bài nộp...</div>;

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Bài nộp Translation", to: listPath }, { label: `Bài nộp #${submission.attemptId}` }]} />
      <div className={pageHeaderClass}>
        <div>
          <AdminPageTitle title={`Chi tiết bài nộp #${submission.attemptId}`} />
        </div>
        <div className="flex flex-wrap gap-2">
          {editing
            ? <button type="button" className="admin-button" onClick={() => setEditing(false)}><X size={14} /> Hủy sửa</button>
            : <button type="button" className="admin-button is-primary" onClick={() => { setNotice(""); setEditing(true); }}><Pencil size={14} /> Sửa kết quả</button>}
          <Link className="admin-button" to={`${listPath}?userId=${submission.userId}`}>Xem lịch sử học viên</Link>
          <Link className="admin-button" to={listUrl(listPath)}><ArrowLeft size={15} /> Danh sách bài nộp</Link>
        </div>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />

      <div className="mb-[14px] grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
        <section className="admin-detail-card">
          <h3>Thông tin học viên</h3>
          <dl className={infoListClass}>
            <dt>Họ tên</dt><dd>{submission.studentName}</dd>
            <dt>Username</dt><dd>{submission.username}</dd>
            <dt>Email</dt><dd>{submission.email}</dd>
            <dt>Mã học viên</dt><dd>#{submission.userId}</dd>
          </dl>
        </section>
        <section className="admin-detail-card">
          <h3>Thông tin bài làm</h3>
          <dl className={infoListClass}>
            <dt>Bài dịch</dt><dd>{submission.exerciseTitle}</dd>
            <dt>Nhóm</dt><dd>{submission.parentTitle || "—"}</dd>
            <dt>Mã câu</dt><dd>{submission.contentId == null ? "—" : `#${submission.contentId}`}</dd>
            <dt>Thời gian nộp</dt><dd>{formatDate(submission.createdAt)}</dd>
            <dt>Điểm</dt><dd>{isGraded(submission) ? `${submission.score} / 100` : "Chưa chấm"}</dd>
          </dl>
        </section>
      </div>
      <div className="mb-[14px] grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
        <section className="admin-detail-card">
          <h3>Câu tiếng Việt</h3>
          <div className={longTextClass}>{submission.vietnameseText || "Câu hỏi không còn khả dụng."}</div>
        </section>
        <section className="admin-detail-card">
          <h3>Bản dịch tham khảo</h3>
          <div className={longTextClass}>{submission.referenceAnswer || "Không còn dữ liệu tham khảo."}</div>
        </section>
      </div>
      <section className="admin-detail-card mb-[14px]">
        <h3>Bài làm của học viên</h3>
        <div className={longTextClass}>{submission.userResponse || "Bài làm trống."}</div>
      </section>
      <section className="admin-detail-card">
        <h3>Kết quả chấm</h3>
        {editing
          ? <GradingForm submission={submission} onCancel={() => setEditing(false)} onSaved={(updated) => { setSubmission(updated); setEditing(false); setNotice("Đã lưu kết quả chấm Translation."); }} />
          : <GradingResult submission={submission} />}
      </section>
    </div>
  );
}
