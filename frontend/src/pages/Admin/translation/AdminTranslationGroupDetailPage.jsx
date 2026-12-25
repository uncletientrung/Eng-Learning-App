import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAdminTranslationExercise, deleteAdminTranslationParent, getAdminTranslationParents, updateAdminTranslationStatus } from "../../../services/adminApi";
import ErrorBox from "../../../components/admin/AdminErrorBox";
import { StatusBadge, StatusOptions, TranslationBreadcrumb } from "./TranslationUi";
import { nextStatus, pageHeaderClass, statusNames } from "./translationUtils";
import useUrlState, { listUrl } from "../../../components/admin/useUrlState";

export default function AdminTranslationGroupDetailPage() {
  const ask = useAdminConfirm();
  const { groupId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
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
      .then((groups) => {
        if (!active) return;
        const found = groups.find((item) => String(item.id) === groupId);
        if (!found) throw new Error("Không tìm thấy nhóm bài dịch.");
        setGroup(found);
        setError("");
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [groupId, refreshVersion]);

  const refresh = () => {
    setError("");
    setRefreshVersion((version) => version + 1);
  };

  const changeStatus = async (item) => {
    const next = nextStatus(item.status);
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await updateAdminTranslationStatus(item.id, next);
      setNotice(`Đã chuyển bài dịch sang trạng thái ${statusNames[next].toLowerCase()}.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  };

  const removeGroup = async () => {
    if (!await ask({
      title: "Xóa nhóm bài dịch?",
      message: <>Bạn có chắc muốn xóa <strong>{group.title}</strong> (#{group.id})?</>,
      note: group.exercises.length > 0
        ? `Nhóm cùng ${group.exercises.length} bài dịch bên trong sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.`
        : "Nhóm sẽ không còn hiển thị với quản trị viên và học viên.",
    })) return;
    setBusyId(group.id);
    setError("");
    try {
      await deleteAdminTranslationParent(group.id);
      navigate(listUrl("/admin/translation"), { replace: true, state: { notice: "Đã xóa nhóm bài dịch." } });
    } catch (requestError) {
      setError(requestError.message);
      setBusyId(null);
    }
  };

  const removeExercise = async (exercise) => {
    if (!await ask({
      title: "Xóa bài dịch?",
      message: <>Bạn có chắc muốn xóa <strong>{exercise.title}</strong> (#{exercise.id})?</>,
      note: "Bài sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.",
    })) return;
    setBusyId(exercise.id);
    setError("");
    setNotice("");
    try {
      await deleteAdminTranslationExercise(exercise.id);
      setNotice("Đã xóa bài dịch.");
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  };

  if (!group) return (
    <div>
      <TranslationBreadcrumb groupId={groupId} />
      {error
        ? <ErrorBox message={error} onRetry={refresh}><Link className="admin-button" to={listUrl("/admin/translation")}><ArrowLeft size={15} /> Danh sách</Link></ErrorBox>
        : <div className="admin-list-empty admin-detail-card" role="status">Đang tải nhóm bài dịch...</div>}
    </div>
  );

  const keyword = search.trim().toLocaleLowerCase("vi");
  const filtered = group.exercises.filter((exercise) =>
    (!status || exercise.status === status) && exercise.title.toLocaleLowerCase("vi").includes(keyword));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const rows = sorting.sortRows(filtered)
    .slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div>
      <TranslationBreadcrumb groupId={groupId} groupTitle={group.title} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={group.title} /></div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link className="admin-button" to={listUrl("/admin/translation")}><ArrowLeft size={15} /> Danh sách</Link>
          <Link className="admin-button is-primary" to={`/admin/translation/${group.id}/edit`}><Pencil size={15} /> Chỉnh sửa</Link>
          <button type="button" className="admin-button is-danger" disabled={busyId === group.id} onClick={removeGroup}><Trash2 size={15} /> Xóa</button>
          <Link className="admin-list-create" to={`/admin/translation/${group.id}/exercises/create`}><Plus size={16} />Thêm bài dịch</Link>
        </div>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />
      <ErrorBox message={error} onRetry={refresh} />

      <h2 className="admin-section-title">Danh sách bài dịch</h2>
      <div className="admin-list-filters">
        <label>
          <Search size={16} />
          <input value={search} placeholder="Tìm tên bài dịch..." aria-label="Tìm bài dịch" onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </label>
        <select value={status} aria-label="Lọc theo trạng thái" onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">Tất cả trạng thái</option>
          <StatusOptions />
        </select>
      </div>

      <section className="admin-list-table-wrap">
        {rows.length ? (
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
                    <AdminSortHeader column="title" {...sorting}>Tiêu đề</AdminSortHeader>
                    <AdminSortHeader column="displayOrder" {...sorting}>Thứ tự</AdminSortHeader>
                    <AdminSortHeader column="contentCount" {...sorting}>Số câu</AdminSortHeader>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((exercise) => {
                    const url = `/admin/translation/${group.id}/exercises/${exercise.id}`;
                    return (
                      <tr key={exercise.id}>
                        <td>#{exercise.id}</td>
                        <td>
                          <Link className="admin-list-name" to={url}>{exercise.title}</Link>
                          <span className="admin-list-sub">{exercise.submissionCount} bài nộp</span>
                        </td>
                        <td>{exercise.displayOrder}</td>
                        <td><span className="admin-badge">{exercise.contentCount} câu</span></td>
                        <td><StatusBadge status={exercise.status} /></td>
                        <td>
                          <AdminRowActions>
                            <Link to={url}>Xem chi tiết <ArrowUpRight size={14} /></Link>
                            <Link to={`${url}/edit`}><Pencil size={13} /> Sửa</Link>
                            <button type="button" disabled={busyId === exercise.id} onClick={() => changeStatus(exercise)}>{exercise.status === "PUBLISHED" ? "Ẩn" : "Công khai"}</button>
                            <button type="button" disabled={busyId === exercise.id} onClick={() => removeExercise(exercise)}><Trash2 size={13} /> Xóa</button>
                          </AdminRowActions>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <AdminPagination page={currentPage} pageSize={pageSize} totalCount={filtered.length} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
          </>
        ) : <div className="admin-list-empty">{group.exercises.length ? "Không tìm thấy bài dịch phù hợp." : "Nhóm này chưa có bài dịch. Bấm “Thêm bài dịch” để bắt đầu."}</div>}
      </section>
    </div>
  );
}
