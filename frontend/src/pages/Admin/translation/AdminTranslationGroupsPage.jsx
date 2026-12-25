import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { useEffect, useState } from "react";
import { ArrowUpRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { deleteAdminTranslationParent, getAdminTranslationParents, updateAdminTranslationStatus } from "../../../services/adminApi";
import ErrorBox from "../../../components/admin/AdminErrorBox";
import { StatusBadge, StatusOptions, TranslationBreadcrumb } from "./TranslationUi";
import { nextStatus, pageHeaderClass, statusNames } from "./translationUtils";
import useUrlState from "../../../components/admin/useUrlState";

const includes = (text, keyword) => String(text ?? "").toLocaleLowerCase("vi").includes(keyword);

export default function AdminTranslationGroupsPage() {
  const ask = useAdminConfirm();
  const location = useLocation();
  const [groups, setGroups] = useState(null);
  const [search, setSearch] = useUrlState("search", "");
  const [status, setStatus] = useUrlState("status", "");
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busyId, setBusyId] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const sorting = useAdminTableSort(() => setPage(1));

  useEffect(() => {
    let active = true;
    getAdminTranslationParents()
      .then((data) => { if (active) { setGroups(Array.isArray(data) ? data : []); setError(""); } })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [refreshVersion]);

  const refresh = () => {
    setError("");
    setRefreshVersion((version) => version + 1);
  };

  const runAction = async (group, action, successNotice) => {
    setBusyId(group.id);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successNotice);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  };

  const changeStatus = (group) => {
    const next = nextStatus(group.status);
    return runAction(group, () => updateAdminTranslationStatus(group.id, next), `Đã chuyển nhóm sang trạng thái ${statusNames[next].toLowerCase()}.`);
  };

  const removeGroup = async (group) => {
    if (!await ask({
      title: "Xóa nhóm bài dịch?",
      message: <>Bạn có chắc muốn xóa <strong>{group.title}</strong> (#{group.id})?</>,
      note: group.exercises.length > 0
        ? `Nhóm cùng ${group.exercises.length} bài dịch bên trong sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.`
        : "Nhóm sẽ không còn hiển thị với quản trị viên và học viên.",
    })) return;
    await runAction(group, () => deleteAdminTranslationParent(group.id), "Đã xóa nhóm bài dịch.");
  };

  // Tìm cả tên bài bên trong, để biết bài đang nằm ở nhóm nào.
  const keyword = search.trim().toLocaleLowerCase("vi");
  const filtered = (groups ?? [])
    .map((group) => ({
      ...group,
      matchedExercises: keyword && !includes(group.title, keyword)
        ? group.exercises.filter((exercise) => includes(exercise.title, keyword))
        : [],
    }))
    .filter((group) => (!status || group.status === status)
      && (!keyword || includes(group.title, keyword) || group.matchedExercises.length > 0));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const rows = sorting.sortRows(filtered, { exerciseCount: (group) => group.exercises.length })
    .slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div>
      <TranslationBreadcrumb />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title="Quản lý đề Translation" /></div>
        <Link className="admin-list-create" to="/admin/translation/create"><Plus size={16} />Thêm nhóm bài dịch</Link>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />
      <ErrorBox message={error} onRetry={refresh} />

      <div className="admin-list-filters">
        <label>
          <Search size={16} />
          <input value={search} placeholder="Tìm tên nhóm hoặc bài dịch..." aria-label="Tìm nhóm hoặc bài dịch" onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </label>
        <select value={status} aria-label="Lọc theo trạng thái" onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">Tất cả trạng thái</option>
          <StatusOptions />
        </select>
      </div>

      {(groups || !error) && <section className="admin-list-table-wrap">
        {!groups ? <div className="admin-list-empty" role="status">Đang tải nhóm bài dịch...</div> : rows.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "38%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "24%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                    <AdminSortHeader column="title" {...sorting}>Tên nhóm</AdminSortHeader>
                    <AdminSortHeader column="displayOrder" {...sorting}>Thứ tự</AdminSortHeader>
                    <AdminSortHeader column="exerciseCount" {...sorting}>Số bài</AdminSortHeader>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((group) => (
                    <tr key={group.id}>
                      <td>#{group.id}</td>
                      <td>
                        <Link className="admin-list-name" to={`/admin/translation/${group.id}`}>{group.title}</Link>
                        <span className="admin-list-sub">{group.submissionCount} bài nộp</span>
                        {group.matchedExercises.length > 0 && <span className="admin-list-sub">Có bài: {group.matchedExercises.map((exercise) => exercise.title).join(", ")}</span>}
                      </td>
                      <td>{group.displayOrder}</td>
                      <td><span className="admin-badge">{group.exercises.length} bài</span></td>
                      <td><StatusBadge status={group.status} /></td>
                      <td>
                        <AdminRowActions>
                          <Link to={`/admin/translation/${group.id}`}>Xem chi tiết <ArrowUpRight size={14} /></Link>
                          <Link to={`/admin/translation/${group.id}/edit`}><Pencil size={13} /> Sửa</Link>
                          <button type="button" disabled={busyId === group.id} onClick={() => changeStatus(group)}>{group.status === "PUBLISHED" ? "Ẩn" : "Công khai"}</button>
                          <button type="button" disabled={busyId === group.id} onClick={() => removeGroup(group)}><Trash2 size={13} /> Xóa</button>
                        </AdminRowActions>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination page={currentPage} pageSize={pageSize} totalCount={filtered.length} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
          </>
        ) : <div className="admin-list-empty"><strong>Không tìm thấy nhóm bài dịch</strong>Thử đổi bộ lọc hoặc tạo nhóm mới.</div>}
      </section>}
    </div>
  );
}
