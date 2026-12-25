import { ArrowUpRight, Pencil, Search, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import useUrlState from "../../../components/admin/useUrlState";

const includes = (text, keyword) => text.toLocaleLowerCase("vi").includes(keyword);

/**
 * Bảng nhóm, chủ đề hoặc bài học.
 * Mỗi dòng: { id, name, displayOrder, isActive, count, children, viewUrl, editUrl, item }.
 * children: tên nội dung bên trong, để tìm được mục đang chứa nội dung đó. Bài học không có count và viewUrl.
 */
export default function GrammarTable({ rows, nameLabel, countLabel, countUnit, searchLabel, emptyText, busyId, onToggle, onRemove }) {
  const [search, setSearch] = useUrlState("search", "");
  const [status, setStatus] = useUrlState("status", "");
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
  const sorting = useAdminTableSort(() => setPage(1));

  const keyword = search.trim().toLocaleLowerCase("vi");
  const filtered = rows
    .map((row) => ({ ...row, matches: keyword && !includes(row.name, keyword) ? (row.children ?? []).filter((name) => includes(name, keyword)) : [] }))
    .filter((row) => (!status || String(row.isActive) === status) && (!keyword || includes(row.name, keyword) || row.matches.length > 0));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const visible = sorting.sortRows(filtered).slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const widths = countLabel ? ["7%", "38%", "10%", "10%", "11%", "24%"] : ["7%", "45%", "11%", "13%", "24%"];

  return (
    <>
      <div className="admin-list-filters">
        <label>
          <Search size={16} />
          <input value={search} placeholder={`${searchLabel}...`} aria-label={searchLabel} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </label>
        <select value={status} aria-label="Lọc theo trạng thái" onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">Tất cả trạng thái</option>
          <option value="true">Đang hiển thị</option>
          <option value="false">Đã ẩn</option>
        </select>
      </div>

      <section className="admin-list-table-wrap">
        {visible.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table">
                <colgroup>{widths.map((width, index) => <col key={index} style={{ width }} />)}</colgroup>
                <thead>
                  <tr>
                    <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                    <AdminSortHeader column="name" {...sorting}>{nameLabel}</AdminSortHeader>
                    <AdminSortHeader column="displayOrder" {...sorting}>Thứ tự</AdminSortHeader>
                    {countLabel && <AdminSortHeader column="count" {...sorting}>{countLabel}</AdminSortHeader>}
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) => (
                    <tr key={row.id}>
                      <td>#{row.id}</td>
                      <td>
                        <Link className="admin-list-name" to={row.viewUrl ?? row.editUrl}>{row.name}</Link>
                        {row.matches.length > 0 && <span className="admin-list-sub">Có: {row.matches.slice(0, 3).join(", ")}{row.matches.length > 3 && ` và ${row.matches.length - 3} mục khác`}</span>}
                      </td>
                      <td>{row.displayOrder}</td>
                      {countLabel && <td><span className="admin-badge">{row.count} {countUnit}</span></td>}
                      <td><span className={`admin-badge ${row.isActive ? "admin-badge-green" : "admin-badge-red"}`}>{row.isActive ? "Đang hiển thị" : "Đã ẩn"}</span></td>
                      <td>
                        <AdminRowActions>
                          {row.viewUrl && <Link to={row.viewUrl}>Xem chi tiết <ArrowUpRight size={14} /></Link>}
                          <Link to={row.editUrl}><Pencil size={13} /> Sửa</Link>
                          <button type="button" disabled={busyId === row.id} onClick={() => onToggle(row.item)}>{row.isActive ? "Ẩn" : "Hiện"}</button>
                          <button type="button" disabled={busyId === row.id} onClick={() => onRemove(row.item)}><Trash2 size={13} /> Xóa</button>
                        </AdminRowActions>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination page={currentPage} pageSize={pageSize} totalCount={filtered.length} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
          </>
        ) : <div className="admin-list-empty">{rows.length ? "Không tìm thấy kết quả phù hợp." : emptyText}</div>}
      </section>
    </>
  );
}
