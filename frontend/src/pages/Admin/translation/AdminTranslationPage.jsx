import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ClipboardList, Eye, Languages, Pencil, Plus, RefreshCw, RotateCcw, Search, Save, Trash2, X } from "lucide-react";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import {
  createAdminTranslationExercise,
  createAdminTranslationParent,
  deleteAdminTranslationExercise,
  deleteAdminTranslationParent,
  getAdminTranslationExercise,
  getAdminTranslationParents,
  getAdminTranslationSubmissions,
  updateAdminTranslationExercise,
  updateAdminTranslationParent,
  updateAdminTranslationStatus,
  updateAdminTranslationSubmission,
} from "../../../services/adminApi";

const statusLabels = { DRAFT: "Bản nháp", PUBLISHED: "Công khai", HIDDEN: "Đã ẩn" };
const inputClass = "min-h-10 w-full rounded-[10px] border border-[#e4e7ed]/100 bg-white/100 px-3 py-2 text-xs text-[#1b1d22] placeholder:text-[#9aa0ad] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f7cf7] disabled:cursor-not-allowed disabled:bg-[#f1f3f7] disabled:text-[#8a909c] [.is-dark_&]:[color-scheme:dark] [.is-dark_&]:border-[#3a4150] [.is-dark_&]:bg-[#14171d] [.is-dark_&]:placeholder:text-[#6b7280] [.is-dark_&]:disabled:bg-[#111419] [.is-dark_&]:disabled:text-[#6b7280]";
const buttonClass = "inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#e4e7ed]/100 bg-white/100 px-3 py-2 text-xs font-bold text-[#1b1d22] shadow-sm transition-colors hover:border-[#cfd6e6] hover:bg-[#f1f3f7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f7cf7] disabled:cursor-not-allowed disabled:opacity-55 [.is-dark_&]:border-[#4d566b] [.is-dark_&]:bg-[#2e3545] [.is-dark_&]:hover:border-[#66718a] [.is-dark_&]:hover:bg-[#3a4256]";
const primaryButtonClass = "inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#4d63ad] bg-[#4d63ad] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-colors hover:border-[#3f5399] hover:bg-[#3f5399] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5268b8] disabled:cursor-not-allowed disabled:opacity-55";
const modalScrollbarClass = "[scrollbar-width:thin] [scrollbar-color:#8a94a5_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#8a94a5] [&::-webkit-scrollbar-thumb:hover]:bg-[#667085]";
const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

function formatDateSafe(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

function truncatePreview(text, maxLength = 180) {
  const normalized = (text || "").trim();
  if (!normalized) return "—";
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength).trimEnd()}…` : normalized;
}

function ScoreBadge({ score }) {
  if (score === null || score === undefined) {
    return (
      <span className="inline-flex items-center rounded-full bg-[#f1f3f7] px-2.5 py-1 text-[11px] font-black text-[#6b7080] [.is-dark_&]:bg-[#262b36]">
        Chưa chấm
      </span>
    );
  }
  const passed = score >= 50;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-black ${passed ? "bg-[#e7f7ee] text-[#188452] [.is-dark_&]:bg-[#133826] [.is-dark_&]:text-[#6ee7b7]" : "bg-[#fff3d8] text-[#a76a00] [.is-dark_&]:bg-[#3b2a10] [.is-dark_&]:text-[#fcd34d]"}`}>
      {score}/100
    </span>
  );
}

function StatusSelect({ value, onChange, disabled = false }) {
  return (
    <select
      className={`${inputClass} w-auto py-1 text-[11px]`}
      value={value}
      disabled={disabled}
      aria-label="Trạng thái bài dịch"
      onChange={(event) => onChange(event.target.value)}
    >
      {Object.entries(statusLabels).map(([status, label]) => (
        <option key={status} value={status}>{label}</option>
      ))}
    </select>
  );
}

function Notice({ error, notice, onRetry }) {
  if (!error && !notice) return null;
  return error ? (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-4 py-3 text-xs text-[#a63240] [.is-dark_&]:border-[#6b2630] [.is-dark_&]:bg-[#2e161b] [.is-dark_&]:text-[#fda4af]" role="alert">
      <span>{error}</span>
      {onRetry && <button className={buttonClass} type="button" onClick={onRetry}><RefreshCw size={14} />Thử lại</button>}
    </div>
  ) : (
    <div className="mb-4 rounded-xl border border-[#b9e8cc] bg-[#effaf3] px-4 py-3 text-xs text-[#187347] [.is-dark_&]:border-[#1f5c3a] [.is-dark_&]:bg-[#122b1e] [.is-dark_&]:text-[#6ee7b7]" role="status">{notice}</div>
  );
}

function ModalOverlay({ children, onClose }) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setVisible(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const requestClose = () => {
    if (closing) return;
    setClosing(true);
    setVisible(false);
    window.setTimeout(onClose, 200);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#172033a6] p-4 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${visible ? "opacity-100" : "opacity-0"}`}
      role="presentation"
      onMouseDown={(event) => {
        if (!(event.target instanceof Element) || !event.target.closest("[data-modal-panel]")) requestClose();
      }}
    >
      <div className={`flex w-full justify-center transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${visible ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-[0.98] opacity-0"}`}>
        {children(requestClose)}
      </div>
    </div>
  );
}

function ParentForm({ value, saving, error, onChange, onClose, onSave }) {
  const update = (field, fieldValue) => onChange((current) => ({ ...current, [field]: fieldValue }));
  return (
    <ModalOverlay onClose={onClose}>
      {(requestClose) => <form data-modal-panel className={`max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#e4e7ed] bg-white shadow-2xl ${modalScrollbarClass}`} onSubmit={onSave}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#e4e7ed] bg-[#f1f3f7] px-5 py-4">
          <h2 className="m-0 text-lg font-black text-[#1b1d22]">{value.id ? "Chỉnh sửa nhóm bài dịch" : "Thêm nhóm bài dịch"}</h2>
          <button type="button" className={`${buttonClass} w-10 p-0`} aria-label="Đóng" onClick={requestClose}><X size={16} /></button>
        </div>
        <div className="grid gap-4 px-5 py-5">
        {error && <p className="m-0 rounded-lg border border-[#f1c1c5] bg-[#fff4f5] p-3 text-xs text-[#a63240] [.is-dark_&]:border-[#6b2630] [.is-dark_&]:bg-[#2e161b] [.is-dark_&]:text-[#fda4af]" role="alert">{error}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-bold text-[#6b7080] sm:col-span-2">Tên nhóm
            <input className={inputClass} value={value.title} maxLength={255} required onChange={(event) => update("title", event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-bold text-[#6b7080]">Cấp độ
            <input className={inputClass} value={value.level} maxLength={2} placeholder="Ví dụ: 1" onChange={(event) => update("level", event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-bold text-[#6b7080]">Thứ tự hiển thị
            <input className={inputClass} type="number" min="0" value={value.displayOrder} onChange={(event) => update("displayOrder", event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-bold text-[#6b7080] sm:col-span-2">Trạng thái
            <StatusSelect value={value.status} onChange={(status) => update("status", status)} />
          </label>
        </div>
        </div>
        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-[#e4e7ed] bg-[#f1f3f7] px-5 py-4">
          <button type="button" className={buttonClass} onClick={requestClose}>Hủy</button>
          <button type="submit" className={primaryButtonClass} disabled={saving}><Save size={15} />{saving ? "Đang lưu..." : "Lưu nhóm"}</button>
        </div>
      </form>}
    </ModalOverlay>
  );
}

function ExerciseForm({ value, saving, error, onChange, onClose, onSave }) {
  const update = (field, fieldValue) => onChange((current) => ({ ...current, [field]: fieldValue }));
  const updateContent = (index, field, fieldValue) => onChange((current) => ({
    ...current,
    contents: current.contents.map((content, itemIndex) => itemIndex === index
      ? { ...content, [field]: fieldValue }
      : content),
  }));
  const addContent = () => onChange((current) => ({
    ...current,
    contents: [...current.contents, { displayOrder: current.contents.length + 1, status: "DRAFT", vietnameseText: "", answer: "" }],
  }));
  const removeContent = (index) => onChange((current) => ({
    ...current,
    contents: current.contents.filter((_, itemIndex) => itemIndex !== index),
  }));

  return (
    <ModalOverlay onClose={onClose}>
      {(requestClose) => <form data-modal-panel className={`max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#e4e7ed] bg-white shadow-2xl ${modalScrollbarClass}`} onSubmit={onSave}>
        <div className="sticky top-0 z-10 mb-4 flex items-center justify-between gap-3 border-b border-[#e4e7ed] bg-[#f1f3f7] px-5 py-4">
          <div>
            <h2 className="m-0 text-lg font-black text-[#1b1d22]">{value.id ? "Chỉnh sửa bài dịch" : "Thêm bài dịch"}</h2>
            <p className="mb-0 mt-1 text-xs text-[#6b7080]">Nhóm: {value.parentTitle}</p>
          </div>
          <button type="button" className={`${buttonClass} w-10 p-0`} aria-label="Đóng" onClick={requestClose}><X size={16} /></button>
        </div>
        <div className="grid gap-4 px-5 pb-5">
        {error && <p className="m-0 rounded-lg border border-[#f1c1c5] bg-[#fff4f5] p-3 text-xs text-[#a63240] [.is-dark_&]:border-[#6b2630] [.is-dark_&]:bg-[#2e161b] [.is-dark_&]:text-[#fda4af]" role="alert">{error}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-bold text-[#6b7080] sm:col-span-2">Tiêu đề bài tập
            <input className={inputClass} value={value.title} maxLength={255} required onChange={(event) => update("title", event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-bold text-[#6b7080]">Cấp độ
            <input className={inputClass} value={value.level} maxLength={2} placeholder="Không bắt buộc" onChange={(event) => update("level", event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-bold text-[#6b7080]">Thứ tự hiển thị
            <input className={inputClass} type="number" min="0" value={value.displayOrder} onChange={(event) => update("displayOrder", event.target.value)} />
          </label>
          <label className="grid gap-1 text-xs font-bold text-[#6b7080] sm:col-span-2">Trạng thái
            <StatusSelect value={value.status} onChange={(status) => update("status", status)} />
          </label>
        </div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="m-0 text-sm font-black text-[#1b1d22]">Câu dịch ({value.contents.length})</h3>
          <button type="button" className={buttonClass} onClick={addContent}><Plus size={14} />Thêm câu</button>
        </div>
        <div className="mt-3 grid gap-3">
                      {value.contents
                          .map((content, index) => ({ content, index }))
                          .reverse()
                          .map(({ content, index }) => (
            <section className="rounded-xl border border-[#e4e7ed] bg-[#f1f3f7] p-3" key={content.id || `new-${index}`}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <strong className="text-xs text-[#1b1d22]">Câu {index + 1}</strong>
                <div className="flex items-center gap-2">
                  <StatusSelect value={content.status} onChange={(status) => updateContent(index, "status", status)} />
                          <label className="flex items-center gap-2 text-[11px] font-bold text-[#6b7080] whitespace-nowrap shrink-0">Thứ tự
                    <input className={`${inputClass} min-h-8 w-20 py-1`} type="number" min="0" value={content.displayOrder} onChange={(event) => updateContent(index, "displayOrder", event.target.value)} />
                  </label>
                  <button type="button" className={buttonClass} aria-label={`Xóa câu ${index + 1}`} onClick={() => removeContent(index)}><Trash2 size={14} /></button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-1 text-xs font-bold text-[#6b7080]">Câu tiếng Việt
                  <textarea className={`${inputClass} min-h-24 resize-y`} value={content.vietnameseText} required onChange={(event) => updateContent(index, "vietnameseText", event.target.value)} />
                </label>
                <label className="grid gap-1 text-xs font-bold text-[#6b7080]">Bản dịch tham khảo
                  <textarea className={`${inputClass} min-h-24 resize-y`} value={content.answer} required onChange={(event) => updateContent(index, "answer", event.target.value)} />
                </label>
              </div>
            </section>
          ))}
          {value.contents.length === 0 && <p className="rounded-xl bg-[#f1f3f7] p-4 text-center text-xs text-[#6b7080]">Thêm ít nhất một câu để lưu bài tập.</p>}
        </div>
        </div>
        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-[#e4e7ed] bg-[#f1f3f7] px-5 py-4">
          <button type="button" className={buttonClass} onClick={requestClose}>Hủy</button>
          <button type="submit" className={primaryButtonClass} disabled={saving || value.contents.length === 0}><Save size={15} />{saving ? "Đang lưu..." : "Lưu bài dịch"}</button>
        </div>
      </form>}
    </ModalOverlay>
  );
}

function createDraftFromSubmission(submission) {
  return {
    score: submission.score === null || submission.score === undefined ? "" : String(submission.score),
    feedback: submission.feedback || "",
    issues: Array.isArray(submission.issues)
      ? submission.issues.map((issue) => ({
          originalText: issue.originalText || "",
          correction: issue.correction || "",
          explanation: issue.explanation || "",
        }))
      : [],
    improvedVersion: submission.improvedVersion || "",
  };
}

function SubmissionDetailModal({ submission, onClose, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => createDraftFromSubmission(submission));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    setDraft(createDraftFromSubmission(submission));
    setEditing(false);
    setSaveError("");
  }, [submission]);

  const isUngraded = submission.score === null || submission.score === undefined;
  const isPassed = !isUngraded && submission.score >= 50;
  const resultCardClass = isUngraded
    ? "border-[#e4e7ed] bg-[#f1f3f7] text-[#1b1d22]"
    : isPassed
      ? "border-emerald-200 bg-emerald-50 text-emerald-800 [.is-dark_&]:border-emerald-800/60 [.is-dark_&]:bg-emerald-950/50 [.is-dark_&]:text-emerald-200"
      : "border-amber-200 bg-amber-50 text-amber-900 [.is-dark_&]:border-amber-800/60 [.is-dark_&]:bg-amber-950/50 [.is-dark_&]:text-amber-200";

  const updateIssue = (index, field, value) => {
    setDraft((current) => ({
      ...current,
      issues: current.issues.map((issue, itemIndex) =>
        itemIndex === index ? { ...issue, [field]: value } : issue),
    }));
  };
  const addIssue = () => {
    setDraft((current) => ({
      ...current,
      issues: [...current.issues, { originalText: "", correction: "", explanation: "" }],
    }));
  };
  const removeIssue = (index) => {
    setDraft((current) => ({
      ...current,
      issues: current.issues.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const trimmedScore = draft.score.trim();
    let parsedScore = null;
    if (trimmedScore !== "") {
      parsedScore = Number(trimmedScore);
      if (!Number.isInteger(parsedScore) || parsedScore < 0 || parsedScore > 100) {
        setSaveError("Điểm phải là số nguyên từ 0 đến 100, hoặc để trống nếu chưa chấm.");
        return;
      }
    }

    setSaving(true);
    setSaveError("");
    try {
      const updated = await updateAdminTranslationSubmission(submission.attemptId, {
        score: parsedScore,
        feedback: draft.feedback.trim(),
        issues: draft.issues
          .map((issue) => ({
            originalText: issue.originalText.trim(),
            correction: issue.correction.trim(),
            explanation: issue.explanation.trim(),
          }))
          .filter((issue) => issue.originalText || issue.correction || issue.explanation),
        improvedVersion: draft.improvedVersion.trim(),
      });
      onSaved(updated);
      setEditing(false);
    } catch (requestError) {
      setSaveError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalOverlay onClose={onClose}>
      {(requestClose) => (
        <div
          data-modal-panel
          role="dialog"
          aria-modal="true"
          aria-labelledby="submission-modal-title"
          className={`flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-2xl ${modalScrollbarClass}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e7ed] bg-[#f1f3f7] px-5 py-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="submission-modal-title" className="m-0 text-lg font-black text-[#1b1d22]">
                  Chi tiết bài nộp #{submission.attemptId}
                </h2>
                <ScoreBadge score={submission.score} />
              </div>
              <p className="mb-0 mt-1 truncate text-xs text-[#6b7080]">
                {submission.studentName} ({submission.username}) · User ID #{submission.userId} · {submission.email}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-[10px] border border-[#e4e7ed] bg-white p-0.5" role="group" aria-label="Chế độ xem bài nộp">
                <button
                  type="button"
                  onClick={() => { setEditing(false); setSaveError(""); }}
                  className={`cursor-pointer rounded-[8px] px-3 py-1.5 text-[11px] font-extrabold transition-colors ${!editing ? "bg-[#4d63ad] text-white" : "text-[#6b7080] hover:text-[#1b1d22]"}`}
                >
                  <span className="inline-flex items-center gap-1.5"><Eye size={13} />Xem kết quả</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setDraft(createDraftFromSubmission(submission)); setEditing(true); setSaveError(""); }}
                  className={`cursor-pointer rounded-[8px] px-3 py-1.5 text-[11px] font-extrabold transition-colors ${editing ? "bg-[#4d63ad] text-white" : "text-[#6b7080] hover:text-[#1b1d22]"}`}
                >
                  <span className="inline-flex items-center gap-1.5"><Pencil size={13} />Chỉnh sửa</span>
                </button>
              </div>
              <button type="button" className={`${buttonClass} w-10 p-0`} aria-label="Đóng" onClick={requestClose}>
                <X size={16} />
              </button>
            </div>
          </div>

          <div className={`flex-1 overflow-y-auto px-5 py-5 ${modalScrollbarClass}`}>
            <div className="mb-4 rounded-xl border border-[#e4e7ed] bg-[#f1f3f7] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b7080]">
                <span className="font-bold text-[#1b1d22]">
                  {submission.parentTitle ? `${submission.parentTitle} / ` : ""}{submission.exerciseTitle}
                  {submission.contentId != null && (
                    <span className="ml-2 rounded bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#6b7080]">
                      Content #{submission.contentId}
                    </span>
                  )}
                </span>
                <time dateTime={submission.createdAt} className="text-[11px]">{formatDateSafe(submission.createdAt)}</time>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-[#e4e7ed] bg-white p-3">
                  <p className="mb-1 mt-0 text-[11px] font-bold uppercase tracking-wide text-[#6b7080]">Câu tiếng Việt</p>
                  <p className="m-0 whitespace-pre-wrap text-xs leading-5 text-[#1b1d22]">{submission.vietnameseText || "Câu hỏi không còn khả dụng."}</p>
                </div>
                <div className="rounded-lg border border-[#e4e7ed] bg-white p-3">
                  <p className="mb-1 mt-0 text-[11px] font-bold uppercase tracking-wide text-[#6b7080]">Bản dịch tham khảo</p>
                  <p className="m-0 whitespace-pre-wrap text-xs leading-5 text-[#1b1d22]">{submission.referenceAnswer || "Không còn dữ liệu tham khảo."}</p>
                </div>
              </div>
            </div>

            <div className="mb-4 rounded-xl border border-[#e4e7ed] bg-white p-4">
              <p className="mb-1.5 mt-0 text-[11px] font-bold uppercase tracking-wide text-[#6b7080]">Bài làm của học viên</p>
              <p className="m-0 whitespace-pre-wrap text-sm leading-6 text-[#1b1d22]">{submission.userResponse}</p>
            </div>

            {!editing ? (
              <div className="grid gap-4 transition-opacity duration-200 motion-reduce:transition-none">
                <div className={`rounded-2xl border p-4 text-sm transition-colors duration-200 ${resultCardClass}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="m-0 font-extrabold">
                      {isUngraded ? "Bài nộp chưa có điểm" : isPassed ? "Đạt yêu cầu" : "Cần cải thiện"}
                      {!isUngraded ? ` · ${submission.score}/100` : ""}
                    </p>
                  </div>
                  {submission.feedback ? (
                    <p className="mb-0 mt-2 leading-relaxed">{submission.feedback}</p>
                  ) : (
                    <p className="mb-0 mt-2 text-xs italic opacity-75">Chưa có nhận xét tổng quan.</p>
                  )}
                  {submission.issues?.length > 0 && (
                    <ul className="mb-0 mt-3 list-none space-y-2 p-0">
                      {submission.issues.map((issue, issueIndex) => (
                        <li key={`${issueIndex}-${issue.originalText}`} className="rounded-xl border border-[#e4e7ed] bg-white p-3 text-[#1b1d22] shadow-xs">
                          <p className="m-0"><span className="font-bold">Bạn viết:</span> {issue.originalText || "—"}</p>
                          <p className="mb-0 mt-1"><span className="font-bold">Gợi ý sửa:</span> {issue.correction || "—"}</p>
                          {issue.explanation && <p className="mb-0 mt-1 text-xs leading-relaxed text-[#6b7080]">{issue.explanation}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                  {submission.improvedVersion && (
                    <div className="mt-3 rounded-xl border border-[#e4e7ed] bg-white p-3 text-[#1b1d22] shadow-xs">
                      <p className="m-0 font-bold">Bản dịch gợi ý</p>
                      <p className="mb-0 mt-1 whitespace-pre-wrap leading-relaxed">{submission.improvedVersion}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <form id="submission-edit-form" className="grid gap-4 transition-opacity duration-200 motion-reduce:transition-none" onSubmit={handleSave}>
                {saveError && (
                  <p className="m-0 rounded-lg border border-[#f1c1c5] bg-[#fff4f5] p-3 text-xs text-[#a63240] [.is-dark_&]:border-[#6b2630] [.is-dark_&]:bg-[#2e161b] [.is-dark_&]:text-[#fda4af]" role="alert">
                    {saveError}
                  </p>
                )}
                <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                  <label className="grid gap-1 text-xs font-bold text-[#6b7080]">
                    Điểm (0–100)
                    <input
                      className={inputClass}
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Để trống = Chưa chấm"
                      value={draft.score}
                      onChange={(event) => setDraft((current) => ({ ...current, score: event.target.value }))}
                    />
                  </label>
                  <div className="flex items-end">
                    <button
                      type="button"
                      className={buttonClass}
                      onClick={() => setDraft((current) => ({ ...current, score: "" }))}
                    >
                      Đặt thành Chưa chấm
                    </button>
                  </div>
                </div>

                <label className="grid gap-1 text-xs font-bold text-[#6b7080]">
                  Nhận xét tổng quan (feedback)
                  <textarea
                    className={`${inputClass} min-h-24 resize-y`}
                    placeholder="Nhận xét chi tiết cho học viên..."
                    value={draft.feedback}
                    onChange={(event) => setDraft((current) => ({ ...current, feedback: event.target.value }))}
                  />
                </label>

                <div className="rounded-xl border border-[#e4e7ed] bg-[#f1f3f7] p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#1b1d22]">Danh sách lỗi &amp; gợi ý sửa ({draft.issues.length})</span>
                    <button type="button" className={buttonClass} onClick={addIssue}>
                      <Plus size={14} />Thêm lỗi
                    </button>
                  </div>
                  {draft.issues.length === 0 ? (
                    <p className="m-0 py-3 text-center text-xs text-[#6b7080]">Chưa có mục lỗi nào.</p>
                  ) : (
                    <div className="grid gap-2.5">
                      {draft.issues.map((issue, index) => (
                        <div key={index} className="grid gap-2 rounded-xl border border-[#e4e7ed] bg-white p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-[#1b1d22]">Lỗi #{index + 1}</span>
                            <button
                              type="button"
                              className={buttonClass}
                              aria-label={`Xóa lỗi ${index + 1}`}
                              onClick={() => removeIssue(index)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <label className="grid gap-1 text-[11px] font-bold text-[#6b7080]">
                              Bạn viết (originalText)
                              <input
                                className={inputClass}
                                value={issue.originalText}
                                onChange={(event) => updateIssue(index, "originalText", event.target.value)}
                              />
                            </label>
                            <label className="grid gap-1 text-[11px] font-bold text-[#6b7080]">
                              Gợi ý sửa (correction)
                              <input
                                className={inputClass}
                                value={issue.correction}
                                onChange={(event) => updateIssue(index, "correction", event.target.value)}
                              />
                            </label>
                          </div>
                          <label className="grid gap-1 text-[11px] font-bold text-[#6b7080]">
                            Giải thích (explanation)
                            <textarea
                              className={`${inputClass} min-h-16 resize-y`}
                              value={issue.explanation}
                              onChange={(event) => updateIssue(index, "explanation", event.target.value)}
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <label className="grid gap-1 text-xs font-bold text-[#6b7080]">
                  Bản dịch gợi ý (improvedVersion)
                  <textarea
                    className={`${inputClass} min-h-20 resize-y`}
                    placeholder="Bản dịch tự nhiên hơn cho học viên..."
                    value={draft.improvedVersion}
                    onChange={(event) => setDraft((current) => ({ ...current, improvedVersion: event.target.value }))}
                  />
                </label>
              </form>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#e4e7ed] bg-[#f1f3f7] px-5 py-4">
            {!editing ? (
              <>
                <button type="button" className={buttonClass} onClick={requestClose}>Đóng</button>
                <button
                  type="button"
                  className={primaryButtonClass}
                  onClick={() => { setDraft(createDraftFromSubmission(submission)); setEditing(true); setSaveError(""); }}
                >
                  <Pencil size={14} />Chỉnh sửa điểm &amp; phản hồi
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={saving}
                  onClick={() => { setDraft(createDraftFromSubmission(submission)); setEditing(false); setSaveError(""); }}
                >
                  Hủy chỉnh sửa
                </button>
                <button type="submit" form="submission-edit-form" className={primaryButtonClass} disabled={saving}>
                  <Save size={15} />{saving ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </ModalOverlay>
  );
}

function TranslationSubmissionsTab({ parents, filterRequest }) {
  const [pageData, setPageData] = useState(null);
  const [page, setPage] = useState(1);
  const [userSearch, setUserSearch] = useState("");
  const [responseSearch, setResponseSearch] = useState("");
  const [exerciseId, setExerciseId] = useState(() => filterRequest?.exerciseId || "");
  const [contentId, setContentId] = useState("");
  const [gradingStatus, setGradingStatus] = useState("");
  const [minScore, setMinScore] = useState("");
  const [maxScore, setMaxScore] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState({
    userSearch: "",
    responseSearch: "",
    contentId: "",
    minScore: "",
    maxScore: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedSubmission, setSelectedSubmission] = useState(null);

  useEffect(() => {
    if (!filterRequest?.version) return;
    setUserSearch("");
    setResponseSearch("");
    setExerciseId(filterRequest.exerciseId || "");
    setContentId("");
    setGradingStatus("");
    setMinScore("");
    setMaxScore("");
    setFromDate("");
    setToDate("");
    setDebouncedQuery({
      userSearch: "",
      responseSearch: "",
      contentId: "",
      minScore: "",
      maxScore: "",
    });
    setPage(1);
  }, [filterRequest]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery({
        userSearch: userSearch.trim(),
        responseSearch: responseSearch.trim(),
        contentId: contentId.trim(),
        minScore: minScore.trim(),
        maxScore: maxScore.trim(),
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [userSearch, responseSearch, contentId, minScore, maxScore]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const ungradedOnly = gradingStatus === "ungraded" ? true : gradingStatus === "graded" ? false : "";
    getAdminTranslationSubmissions({
      page,
      pageSize: 10,
      userSearch: debouncedQuery.userSearch,
      responseSearch: debouncedQuery.responseSearch,
      exerciseId,
      contentId: debouncedQuery.contentId,
      ungradedOnly,
      minScore: gradingStatus === "ungraded" ? "" : debouncedQuery.minScore,
      maxScore: gradingStatus === "ungraded" ? "" : debouncedQuery.maxScore,
      fromDate,
      toDate,
    })
      .then((data) => {
        if (active) {
          setPageData(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page, debouncedQuery, exerciseId, gradingStatus, fromDate, toDate, refreshVersion]);

  const pageCount = Math.max(1, Math.ceil((pageData?.totalCount || 0) / (pageData?.pageSize || 10)));
  const hasActiveFilters = Boolean(
    userSearch || responseSearch || exerciseId || contentId || gradingStatus || minScore || maxScore || fromDate || toDate
  );

  const updateFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };
  const resetFilters = () => {
    setUserSearch("");
    setResponseSearch("");
    setExerciseId("");
    setContentId("");
    setGradingStatus("");
    setMinScore("");
    setMaxScore("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };
  const handleSubmissionSaved = (updated) => {
    setPageData((current) => current ? {
      ...current,
      items: current.items.map((item) => (item.attemptId === updated.attemptId ? updated : item)),
    } : current);
    setSelectedSubmission(updated);
    setNotice(`Đã cập nhật bài nộp #${updated.attemptId}.`);
  };

  return (
    <div>
      <div className="mb-4 rounded-2xl border border-[#e4e7ed] bg-white p-3 shadow-sm">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7080]" size={15} />
            <input
              className={`${inputClass} pl-9`}
              value={userSearch}
              placeholder="Học viên: tên, email hoặc ID..."
              aria-label="Tìm theo học viên (tên, email hoặc ID)"
              onChange={(event) => updateFilter(setUserSearch, event.target.value)}
            />
          </label>
          <label className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7080]" size={15} />
            <input
              className={`${inputClass} pl-9`}
              value={responseSearch}
              placeholder="Tìm trong bài làm (user_response)..."
              aria-label="Tìm nội dung trong bài làm"
              onChange={(event) => updateFilter(setResponseSearch, event.target.value)}
            />
          </label>
          <select
            className={inputClass}
            value={exerciseId}
            aria-label="Lọc theo bài dịch"
            onChange={(event) => updateFilter(setExerciseId, event.target.value)}
          >
            <option value="">Tất cả bài tập</option>
            {parents.map((parent) => (
              <optgroup key={parent.id} label={parent.title}>
                {parent.exercises.map((exercise) => (
                  <option key={exercise.id} value={exercise.id}>{exercise.title}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <input
            className={inputClass}
            type="number"
            min="1"
            value={contentId}
            placeholder="Content ID (câu hỏi)..."
            aria-label="Lọc theo content_id"
            onChange={(event) => updateFilter(setContentId, event.target.value)}
          />
        </div>

        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(160px,1fr)_110px_110px_150px_150px_auto]">
          <select
            className={inputClass}
            value={gradingStatus}
            aria-label="Trạng thái chấm điểm"
            onChange={(event) => {
              const nextStatus = event.target.value;
              setGradingStatus(nextStatus);
              if (nextStatus === "ungraded") {
                setMinScore("");
                setMaxScore("");
              }
              setPage(1);
            }}
          >
            <option value="">Tất cả điểm</option>
            <option value="graded">Đã chấm điểm</option>
            <option value="ungraded">Chưa chấm (Score NULL)</option>
          </select>
          <input
            className={inputClass}
            type="number"
            min="0"
            max="100"
            value={minScore}
            disabled={gradingStatus === "ungraded"}
            placeholder="Điểm từ"
            aria-label="Điểm tối thiểu"
            onChange={(event) => updateFilter(setMinScore, event.target.value)}
          />
          <input
            className={inputClass}
            type="number"
            min="0"
            max="100"
            value={maxScore}
            disabled={gradingStatus === "ungraded"}
            placeholder="Điểm đến"
            aria-label="Điểm tối đa"
            onChange={(event) => updateFilter(setMaxScore, event.target.value)}
          />
          <input
            className={inputClass}
            type="date"
            value={fromDate}
            aria-label="Từ ngày tạo"
            title="Từ ngày"
            onChange={(event) => updateFilter(setFromDate, event.target.value)}
          />
          <input
            className={inputClass}
            type="date"
            value={toDate}
            aria-label="Đến ngày tạo"
            title="Đến ngày"
            onChange={(event) => updateFilter(setToDate, event.target.value)}
          />
          <div className="flex flex-wrap items-center justify-end gap-2">
            {hasActiveFilters && (
              <button type="button" className={buttonClass} onClick={resetFilters}>
                <RotateCcw size={14} />Xóa lọc
              </button>
            )}
            <button type="button" className={buttonClass} onClick={() => setRefreshVersion((value) => value + 1)}>
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />Làm mới
            </button>
          </div>
        </div>
      </div>

      <Notice error={error} notice={notice} onRetry={() => setRefreshVersion((value) => value + 1)} />

      {pageData === null && loading ? (
        <p className="py-10 text-center text-xs text-[#6b7080]" role="status">Đang tải bài nộp...</p>
      ) : pageData?.items?.length ? (
        <div className="grid gap-3">
          {pageData.items.map((item) => (
            <article
              key={item.attemptId}
              className="rounded-xl border border-[#e4e7ed] bg-white p-4 shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-[#cfd6e6] hover:shadow-md motion-reduce:transition-none [.is-dark_&]:hover:border-[#3e4656]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="m-0 text-sm font-extrabold text-[#1b1d22]">
                      {item.studentName} <span className="font-normal text-[#6b7080]">({item.username})</span>
                    </h3>
                    <span className="rounded bg-[#f1f3f7] px-1.5 py-0.5 text-[10px] font-bold text-[#6b7080] [.is-dark_&]:bg-[#262b36]">
                      ID #{item.userId}
                    </span>
                  </div>
                  <p className="mb-0 mt-1 text-xs text-[#6b7080]">
                    {item.email} · <span className="font-semibold text-[#1b1d22]">{item.parentTitle ? `${item.parentTitle} / ` : ""}{item.exerciseTitle}</span>
                    {item.contentId != null && <span className="ml-1.5 text-[11px] text-[#6b7080]">(Content #{item.contentId})</span>}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <ScoreBadge score={item.score} />
                  <time dateTime={item.createdAt} className="text-[11px] text-[#6b7080]">{formatDateSafe(item.createdAt)}</time>
                  <button
                    type="button"
                    className={buttonClass}
                    onClick={() => setSelectedSubmission(item)}
                  >
                    <Eye size={14} />Chi tiết &amp; Chỉnh sửa
                  </button>
                </div>
              </div>
              <div className="mt-3 rounded-lg bg-[#f1f3f7] p-3">
                <p className="mb-1 mt-0 text-[11px] font-bold uppercase tracking-wide text-[#6b7080]">Bài làm của học viên</p>
                <p className="m-0 line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-[#1b1d22]">
                  {truncatePreview(item.userResponse)}
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[#e4e7ed] p-10 text-center text-xs text-[#6b7080]">
          Chưa có bài nộp phù hợp.
        </p>
      )}

      {pageData && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#6b7080]">Tổng {pageData.totalCount || 0} bài nộp · Trang {page} / {pageCount}</span>
          <div className="flex gap-2">
            <button className={buttonClass} type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Trước</button>
            <button className={buttonClass} type="button" disabled={page >= pageCount || loading} onClick={() => setPage(page + 1)}>Tiếp</button>
          </div>
        </div>
      )}

      {selectedSubmission && (
        <SubmissionDetailModal
          submission={selectedSubmission}
          onClose={() => setSelectedSubmission(null)}
          onSaved={handleSubmissionSaved}
        />
      )}
    </div>
  );
}

export default function AdminTranslationPage() {
  const [activeTab, setActiveTab] = useState("manage");
  const [hasOpenedSubmissions, setHasOpenedSubmissions] = useState(false);
  const [submissionFilterRequest, setSubmissionFilterRequest] = useState({ exerciseId: "", version: 0 });
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [expandedParentIds, setExpandedParentIds] = useState(() => new Set());
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [parentForm, setParentForm] = useState(null);
  const [exerciseForm, setExerciseForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [loadingExerciseId, setLoadingExerciseId] = useState(null);

  useEffect(() => {
    let active = true;
    getAdminTranslationParents()
      .then((data) => { if (active) setParents(Array.isArray(data) ? data : []); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshVersion]);

  const filteredParents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return parents;
    return parents.map((parent) => ({
      ...parent,
      exercises: parent.exercises.filter((exercise) =>
        exercise.title.toLocaleLowerCase().includes(term) || parent.title.toLocaleLowerCase().includes(term)),
    })).filter((parent) => parent.title.toLocaleLowerCase().includes(term) || parent.exercises.length > 0);
  }, [parents, search]);

  const refresh = () => {
    setError("");
    setLoading(true);
    setRefreshVersion((value) => value + 1);
  };
  const openSubmissionsForExercise = (exerciseId) => {
    setHasOpenedSubmissions(true);
    setActiveTab("submissions");
    setSubmissionFilterRequest((current) => ({
      exerciseId: String(exerciseId),
      version: current.version + 1,
    }));
  };
  const showError = (requestError) => {
    setError(requestError.message);
    setNotice("");
  };

  const openParentForm = (parent = null) => {
    setFormError("");
    setParentForm(parent ? {
      id: parent.id,
      title: parent.title,
      level: parent.level || "",
      displayOrder: String(parent.displayOrder),
      status: parent.status,
    } : { title: "", level: "", displayOrder: String(parents.length + 1), status: "DRAFT" });
  };

  const openExerciseForm = async (parent, exercise = null) => {
    setFormError("");
    setError("");
    if (!exercise) {
      setExerciseForm({
        parentId: parent.id,
        parentTitle: parent.title,
        title: "",
        level: "",
        displayOrder: String(parent.exercises.length + 1),
        status: "DRAFT",
        contents: [{ displayOrder: 1, status: "DRAFT", vietnameseText: "", answer: "" }],
      });
      return;
    }
    setLoadingExerciseId(exercise.id);
    try {
      const detail = await getAdminTranslationExercise(exercise.id);
      setExerciseForm({
        id: detail.id,
        parentId: detail.parentId,
        parentTitle: parent.title,
        title: detail.title,
        level: detail.level || "",
        displayOrder: String(detail.displayOrder),
        status: detail.status,
        contents: detail.contents.map((content) => ({
          id: content.id,
          displayOrder: String(content.displayOrder),
          status: content.status,
          vietnameseText: content.vietnameseText,
          answer: content.answer,
        })),
      });
    } catch (requestError) {
      showError(requestError);
    } finally {
      setLoadingExerciseId(null);
    }
  };

  const saveParent = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const payload = {
      title: parentForm.title.trim(),
      level: parentForm.level.trim() || null,
      displayOrder: Number(parentForm.displayOrder),
      status: parentForm.status,
    };
    try {
      if (parentForm.id) await updateAdminTranslationParent(parentForm.id, payload);
      else await createAdminTranslationParent(payload);
      setParentForm(null);
      setNotice(parentForm.id ? "Đã cập nhật nhóm bài dịch." : "Đã tạo nhóm bài dịch.");
      setError("");
      setRefreshVersion((value) => value + 1);
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const saveExercise = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    const payload = {
      parentId: Number(exerciseForm.parentId),
      title: exerciseForm.title.trim(),
      level: exerciseForm.level.trim() || null,
      displayOrder: Number(exerciseForm.displayOrder),
      status: exerciseForm.status,
      contents: exerciseForm.contents.map((content, index) => ({
        ...(content.id ? { id: content.id } : {}),
        displayOrder: Number(content.displayOrder) || index + 1,
        status: content.status,
        vietnameseText: content.vietnameseText.trim(),
        answer: content.answer.trim(),
      })),
    };
    try {
      if (exerciseForm.id) await updateAdminTranslationExercise(exerciseForm.id, payload);
      else await createAdminTranslationExercise(payload);
      setExerciseForm(null);
      setNotice(exerciseForm.id ? "Đã cập nhật bài dịch." : "Đã tạo bài dịch.");
      setError("");
      setRefreshVersion((value) => value + 1);
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id, status) => {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await updateAdminTranslationStatus(id, status);
      setNotice(`Đã chuyển trạng thái sang ${statusLabels[status]}.`);
      setRefreshVersion((value) => value + 1);
    } catch (requestError) {
      showError(requestError);
    } finally {
      setBusyId(null);
    }
  };

  const removeParent = async (parent) => {
    const childCount = parents.find((item) => item.id === parent.id)?.exercises.length ?? parent.exercises.length;
    const confirmation = childCount > 0
      ? `Xóa nhóm "${parent.title}" cùng toàn bộ ${childCount} bài tập con? Không thể xóa nếu có bài nộp hoặc tiến độ học tập.`
      : `Xóa nhóm "${parent.title}"?`;
    if (!window.confirm(confirmation)) return;
    setBusyId(parent.id);
    setError("");
    try {
      await deleteAdminTranslationParent(parent.id);
      setNotice("Đã xóa nhóm bài dịch.");
      setRefreshVersion((value) => value + 1);
    } catch (requestError) {
      showError(requestError);
    } finally {
      setBusyId(null);
    }
  };

  const removeExercise = async (exercise) => {
    if (!window.confirm(`Xóa bài "${exercise.title}"? Bài đã có bài nộp hoặc tiến độ sẽ không thể xóa.`)) return;
    setBusyId(exercise.id);
    setError("");
    try {
      await deleteAdminTranslationExercise(exercise.id);
      setNotice("Đã xóa bài dịch.");
      setRefreshVersion((value) => value + 1);
    } catch (requestError) {
      showError(requestError);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <AdminPageTitle title="Quản lý Translation" />
          <p className="mb-0 mt-1 text-xs text-[#6b7080]">Quản lý nhóm, bài tập dịch, nội dung và bài nộp của học viên.</p>
        </div>
        {activeTab === "manage" && (
          <button type="button" className={buttonClass} onClick={refresh}><RefreshCw size={14} />Làm mới</button>
        )}
      </div>
      <div className="mb-4 flex flex-wrap gap-2 border-b border-[#e4e7ed]" role="tablist" aria-label="Quản lý Translation">
        <button
          id="translation-tab-manage"
          type="button"
          role="tab"
          aria-selected={activeTab === "manage"}
          aria-controls="translation-panel-manage"
          className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-3 text-xs font-extrabold transition-colors ${activeTab === "manage" ? "border-[#4f7cf7] text-[#1b1d22]" : "border-transparent text-[#6b7080] hover:text-[#1b1d22]"}`}
          onClick={() => setActiveTab("manage")}
        >
          <Languages size={16} />Quản lý bài tập
        </button>
        <button
          id="translation-tab-submissions"
          type="button"
          role="tab"
          aria-selected={activeTab === "submissions"}
          aria-controls="translation-panel-submissions"
          className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-3 text-xs font-extrabold transition-colors ${activeTab === "submissions" ? "border-[#4f7cf7] text-[#1b1d22]" : "border-transparent text-[#6b7080] hover:text-[#1b1d22]"}`}
          onClick={() => { setHasOpenedSubmissions(true); setActiveTab("submissions"); }}
        >
          <ClipboardList size={16} />Bài nộp học viên
        </button>
      </div>
      <section id="translation-panel-manage" role="tabpanel" aria-labelledby="translation-tab-manage" hidden={activeTab !== "manage"}>
          <Notice error={error} notice={notice} onRetry={refresh} />
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <label className="relative min-w-[240px] flex-1 sm:max-w-md"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7080]" size={16} />
              <input className={`${inputClass} pl-10`} value={search} placeholder="Tìm nhóm hoặc bài tập..." aria-label="Tìm nhóm hoặc bài dịch" onChange={(event) => { setError(""); setSearch(event.target.value); }} />
            </label>
            <button type="button" className={primaryButtonClass} onClick={() => openParentForm()}><Plus size={15} />Thêm nhóm</button>
          </div>
          {loading ? <p className="py-10 text-center text-xs text-[#6b7080]" role="status">Đang tải dữ liệu Translation...</p> : filteredParents.length ? (
            <div className="grid gap-4">
              {filteredParents.map((parent) => (
                <article key={parent.id} className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f1f3f7] px-4 py-3">
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left text-[#1b1d22] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4f7cf7]"
                      aria-expanded={Boolean(search.trim()) || expandedParentIds.has(parent.id)}
                      aria-controls={`translation-parent-${parent.id}-exercises`}
                      onClick={() => setExpandedParentIds((current) => {
                        const next = new Set(current);
                        if (next.has(parent.id)) next.delete(parent.id);
                        else next.add(parent.id);
                        return next;
                      })}
                    >
                      <ChevronDown className={`shrink-0 text-[#4f7cf7] transition-transform duration-300 motion-reduce:transition-none ${Boolean(search.trim()) || expandedParentIds.has(parent.id) ? "rotate-0" : "-rotate-90"}`} size={18} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-black">{parent.title}</span>
                        <span className="mt-1 block text-[11px] font-medium text-[#6b7080]">Cấp {parent.level || "—"} · Thứ tự {parent.displayOrder} · {parent.exercises.length} bài · {parent.submissionCount} bài nộp</span>
                      </span>
                    </button>
                    <div className="flex flex-wrap justify-end gap-2">
                      <StatusSelect value={parent.status} disabled={busyId === parent.id} onChange={(status) => changeStatus(parent.id, status)} />
                      <button type="button" className={buttonClass} onClick={() => openParentForm(parent)}>Sửa nhóm</button>
                      <button type="button" className={buttonClass} aria-label={`Xóa nhóm ${parent.title} và các bài tập con`} disabled={busyId === parent.id} title={parent.exercises.length ? "Xóa nhóm và toàn bộ bài tập con" : "Xóa nhóm"} onClick={() => removeParent(parent)}><Trash2 size={14} /></button>
                      <button type="button" className={primaryButtonClass} onClick={() => openExerciseForm(parent)}><Plus size={14} />Thêm bài</button>
                    </div>
                  </div>
                  <div
                    id={`translation-parent-${parent.id}-exercises`}
                    className={`grid overflow-hidden transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none ${Boolean(search.trim()) || expandedParentIds.has(parent.id) ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className={`min-h-0 overflow-hidden transition-opacity duration-200 motion-reduce:transition-none ${Boolean(search.trim()) || expandedParentIds.has(parent.id) ? "opacity-100" : "opacity-0"}`}>
                      <div className="grid gap-2 border-t border-[#e4e7ed] bg-white p-3">
                    {parent.exercises.map((exercise) => (
                      <div key={exercise.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4e7ed]/100 bg-white/100 px-3 py-2.5 shadow-sm [.is-dark_&]:border-[#303644] [.is-dark_&]:bg-[#181c23]">
                        <div className="min-w-0">
                          <p className="mb-1 mt-0 truncate text-xs font-extrabold text-[#1b1d22]">{exercise.title}</p>
                          <p className="mb-0 mt-0 text-[11px] text-[#6b7080]">Cấp {exercise.level || parent.level || "—"} · Thứ tự {exercise.displayOrder} · {exercise.contentCount} câu · {exercise.submissionCount} bài nộp</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusSelect value={exercise.status} disabled={busyId === exercise.id} onChange={(status) => changeStatus(exercise.id, status)} />
                          <button type="button" className={buttonClass} title="Xem bài nộp của bài tập này" onClick={() => openSubmissionsForExercise(exercise.id)}>
                            <ClipboardList size={14} />
                            Bài nộp
                          </button>
                          <button type="button" className={buttonClass} aria-busy={loadingExerciseId === exercise.id} disabled={loadingExerciseId !== null} onClick={() => openExerciseForm(parent, exercise)}>
                            {loadingExerciseId === exercise.id ? <RefreshCw className="animate-spin" size={14} /> : <Pencil size={14} />}
                            Chỉnh sửa
                          </button>
                          <button type="button" className={buttonClass} aria-label={`Xóa bài ${exercise.title}`} disabled={busyId === exercise.id} title="Xóa bài" onClick={() => removeExercise(exercise)}><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}
                    {parent.exercises.length === 0 && <p className="m-0 py-4 text-center text-xs text-[#8a909c]">Chưa có bài tập trong nhóm này.</p>}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : <p className="rounded-xl border border-dashed border-[#e4e7ed] p-10 text-center text-xs text-[#6b7080]">Không tìm thấy nhóm hoặc bài tập phù hợp.</p>}
      </section>
      <section id="translation-panel-submissions" role="tabpanel" aria-labelledby="translation-tab-submissions" hidden={activeTab !== "submissions"}>
        {hasOpenedSubmissions && <TranslationSubmissionsTab parents={parents} filterRequest={submissionFilterRequest} />}
      </section>
      {parentForm && <ParentForm value={parentForm} saving={saving} error={formError} onChange={setParentForm} onClose={() => setParentForm(null)} onSave={saveParent} />}
      {exerciseForm && <ExerciseForm value={exerciseForm} saving={saving} error={formError} onChange={setExerciseForm} onClose={() => setExerciseForm(null)} onSave={saveExercise} />}
    </div>
  );
}
