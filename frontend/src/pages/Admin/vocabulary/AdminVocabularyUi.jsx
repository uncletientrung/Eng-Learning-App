import { useState } from "react";
import { AlertCircle, BookOpen, LoaderCircle, Search, X } from "lucide-react";
import AdminConfirmDialog from "../../../components/admin/AdminConfirmDialog";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import AdminVisibilityIcon from "../../../components/admin/AdminVisibilityIcon";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { getAdminImageSrc } from "../../../components/admin/adminUtils";
import Toast from "../../../components/ui/Toast";
import "./AdminVocabulary.css";

export function VocabularyPageHeader({ title, children }) {
  return (
    <div className="av-page-header">
      <div><AdminPageTitle title={title} /></div>
      {children && <div className="av-actions">{children}</div>}
    </div>
  );
}

// Đầu trang con (chi tiết, thêm, sửa), cùng bố cục với Writing.
export function VocabularySubHeader({ title, note, children }) {
  return <div className="mb-[22px] flex items-start justify-between gap-4 max-[760px]:mb-4 max-[760px]:flex-col max-[760px]:items-stretch">
    <div className="min-w-0"><AdminPageTitle title={title} />{note && <p>{note}</p>}</div>
    <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
  </div>;
}

export function VocabularyErrorBox({ message }) {
  return message ? <div role="alert" className="mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px] py-[13px] text-[15px] text-[#a63240]"><Toast message={message} type="error" />{message}</div> : null;
}

// Thẻ tóm tắt một bộ từ hoặc chủ đề: ảnh, mô tả và trạng thái trên cùng một hàng.
export function VocabularyOverview({ item, label, disabled, onToggleStatus }) {
  const description = item.description?.trim();
  return <section className="admin-detail-card flex items-center gap-6 p-5! max-[760px]:flex-col max-[760px]:items-stretch max-[760px]:gap-4" aria-label={`Thông tin ${label}`}>
    {item.imageURL && <img className="h-[120px] w-[180px] shrink-0 rounded-2xl object-cover max-[760px]:h-[160px] max-[760px]:w-full" src={getAdminImageSrc(item.imageURL)} alt={`Hình minh họa ${item.name}`} />}
    <div className="min-w-0 flex-1">
      <strong className="text-[15px] font-extrabold">Mô tả</strong>
      <p className={`mt-1! max-h-[96px] overflow-y-auto whitespace-pre-wrap break-words text-[16px] leading-normal${description ? "" : " av-muted"}`}>{description || "Chưa có mô tả."}</p>
    </div>
    <label className="grid w-[200px] shrink-0 gap-1.5 text-[15px] font-extrabold max-[760px]:w-full">Trạng thái hiển thị
      <select className="admin-field" value={String(item.isActive)} disabled={disabled} onChange={onToggleStatus}>
        <option value="true">Công khai</option><option value="false">Ẩn</option>
      </select>
    </label>
  </section>;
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
  if (error) return <div className="av-state av-error" role="alert"><Toast message={error.message} type="error" /><AlertCircle size={28} /><p>{error.message}</p><button type="button" className="av-button" onClick={onRetry}>Thử lại</button></div>;
  return loading ? <div className="av-state" role="status"><LoaderCircle className="av-spin" size={25} /><p>Đang tải dữ liệu...</p></div> : null;
}

export function VocabularyEmpty({ filtered, children }) {
  return <div className="av-state"><BookOpen size={32} /><strong>{filtered ? "Không có kết quả phù hợp" : "Chưa có dữ liệu"}</strong><p>{filtered ? "Thử thay đổi từ khóa hoặc bộ lọc." : children}</p></div>;
}

export function VocabularyNotice({ message, error = false, onClose }) {
  return <Toast message={message} type={error ? "error" : "success"} onClose={onClose} />;
}

export function VocabularyDeleteDialog({ item, onCancel, onDelete }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const confirm = async () => {
    setPending(true);
    setError("");
    try { await onDelete(); }
    catch (failure) { setError(failure.message); setPending(false); }
  };
  return <AdminConfirmDialog
    title={`Xóa ${item.type}?`}
    message={<>Bạn có chắc muốn xóa <strong>{item.name}</strong>?</>}
    note={item.description}
    pending={pending}
    error={error}
    onCancel={onCancel}
    onConfirm={confirm}
  />;
}
