import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, BookOpen, LoaderCircle, Search, TriangleAlert, X } from "lucide-react";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import AdminVisibilityIcon from "../../../components/admin/AdminVisibilityIcon";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import Toast from "../../../components/ui/Toast";
import "./AdminVocabulary.css";

export function VocabularyPageHeader({ title, highlight, titleActions, description, children }) {
  return (
    <div className="av-page-header">
      <div>
        <div className="av-page-heading">
          <AdminPageTitle title={title} highlight={highlight} />
          {titleActions}
        </div>
        {description && <p className="av-page-description">{description}</p>}
      </div>
      {children && <div className="av-actions">{children}</div>}
    </div>
  );
}

export function VocabularySearch({ value, onSearch, placeholder }) {
  const [draft, setDraft] = useState(value);
  return <form className="av-search" role="search" onSubmit={(event) => { event.preventDefault(); onSearch(draft.trim()); }}>
    <input aria-label={placeholder} placeholder={placeholder} maxLength={255} value={draft}
      onChange={(event) => { setDraft(event.target.value); if (!event.target.value) onSearch(""); }} />
    {draft && <button type="button" className="av-search-clear" aria-label="Xóa tìm kiếm" onClick={() => { setDraft(""); onSearch(""); }}><X size={14} /></button>}
    <button type="submit" className="av-search-submit" aria-label="Tìm kiếm"><Search size={17} /></button>
  </form>;
}

export function VocabularySortHeader({ column, sortBy, sortDirection, onSort, children }) {
  return <AdminSortHeader column={column} sortBy={sortBy} sortDirection={sortDirection} onSort={onSort}>{children}</AdminSortHeader>;
}

export function VocabularyVisibilityButton({ isActive, name, pending, disabled, onClick }) {
  const label = isActive ? "Ẩn" : "Hiện";
  return <button type="button" className="av-visibility-button admin-row-action" data-action="visibility" disabled={disabled} onClick={onClick}
    title={`${label} ${name}`} aria-label={`${label} ${name}`} role="switch" aria-checked={isActive} aria-busy={pending || undefined}>
    <AdminVisibilityIcon active={isActive} pending={pending} /><span className="admin-action-label">{label}</span>
  </button>;
}

export function VocabularyStatusFilter({ value, onChange }) {
  return <select className="av-filter" aria-label="Lọc trạng thái hiển thị" value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="">Mọi trạng thái</option><option value="true">Đang hiện</option><option value="false">Đã ẩn</option>
  </select>;
}

export { default as VocabularyPagination } from "../../../components/admin/AdminPagination";

export function VocabularyLoadState({ loading, error, onRetry }) {
  if (error) return <div className="av-state av-error" role="alert"><AlertCircle size={28} /><p>{error.message}</p><button type="button" className="av-button" onClick={onRetry}>Thử lại</button></div>;
  return loading ? <div className="av-state" role="status"><LoaderCircle className="av-spin" size={25} /><p>Đang tải dữ liệu...</p></div> : null;
}

export function VocabularyEmpty({ filtered, children }) {
  return <div className="av-state"><BookOpen size={32} /><strong>{filtered ? "Không có kết quả phù hợp" : "Chưa có dữ liệu"}</strong><p>{filtered ? "Thử thay đổi từ khóa hoặc bộ lọc." : children}</p></div>;
}

export function VocabularyNotice({ message, error = false, onClose }) {
  if (onClose) return <Toast message={message} type={error ? "error" : "success"} onClose={onClose} />;
  if (!message) return null;
  return <div className={`av-notice${error ? " is-error" : ""}`} role={error ? "alert" : "status"}>
    <span>{message}</span>{onClose && <button type="button" aria-label="Đóng thông báo" onClick={onClose}><X size={16} /></button>}
  </div>;
}

export function VocabularyDeleteDialog({ item, onCancel, onDelete }) {
  const ref = useRef(null);
  const headingId = useId();
  const descriptionId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); if (previousFocus?.isConnected) previousFocus.focus(); };
  }, []);
  const confirm = async () => {
    setPending(true);
    setError("");
    try { await onDelete(); }
    catch (failure) { setError(failure.message); setPending(false); }
  };
  return <dialog ref={ref} className="av-delete-dialog" aria-labelledby={headingId} aria-describedby={descriptionId}
    onCancel={(event) => { event.preventDefault(); if (!pending) onCancel(); }}>
    <div className="av-delete-heading"><TriangleAlert size={24} /><h3 id={headingId}>Xóa {item.type}?</h3></div>
    <p id={descriptionId}>Bạn có chắc muốn xóa <strong>{item.name}</strong>? {item.description}</p>
    <VocabularyNotice message={error} error />
    <div className="av-actions"><button type="button" className="av-button" autoFocus disabled={pending} onClick={onCancel}>Hủy</button>
      <button type="button" className="av-button av-danger" disabled={pending} onClick={confirm}>{pending ? <LoaderCircle size={16} className="av-spin" /> : null} {pending ? "Đang xóa..." : "Xóa"}</button></div>
  </dialog>;
}
