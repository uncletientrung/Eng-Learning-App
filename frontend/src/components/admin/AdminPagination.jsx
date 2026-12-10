import { ChevronLeft, ChevronRight } from "lucide-react";

export default function AdminPagination({ page, pageSize, totalCount, onChange, disabled = false }) {
  const count = Math.max(1, Math.ceil(totalCount / pageSize));
  const current = Math.min(Math.max(1, page), count);
  const pages = [...new Set([1, ...Array.from({ length: 5 }, (_, i) => current - 2 + i), count])]
    .filter((value) => value >= 1 && value <= count).sort((a, b) => a - b);
  const start = totalCount ? (current - 1) * pageSize + 1 : 0;
  return <nav className="admin-pagination" aria-label="Phân trang">
    <span className="admin-pagination-total">{start}–{Math.min(current * pageSize, totalCount)} / {totalCount} bản ghi</span>
    <div className="admin-pagination-controls">
      <button type="button" aria-label="Trang trước" disabled={disabled || current <= 1} onClick={() => onChange(current - 1, pageSize)}><ChevronLeft size={16} /></button>
      {pages.map((value, index) => <span className="admin-pagination-item" key={value}>
        {index > 0 && value - pages[index - 1] > 1 && <span className="admin-pagination-gap">…</span>}
        <button type="button" aria-label={`Trang ${value}`} aria-current={current === value ? "page" : undefined} disabled={disabled} onClick={() => { if (value !== current) onChange(value, pageSize); }}>{value}</button>
      </span>)}
      <button type="button" aria-label="Trang sau" disabled={disabled || current >= count} onClick={() => onChange(current + 1, pageSize)}><ChevronRight size={16} /></button>
      <select aria-label="Số bản ghi mỗi trang" value={pageSize} disabled={disabled} onChange={(event) => onChange(1, Number(event.target.value))}>
        {[10, 20, 50].map((size) => <option value={size} key={size}>{size} / trang</option>)}
      </select>
    </div>
  </nav>;
}
