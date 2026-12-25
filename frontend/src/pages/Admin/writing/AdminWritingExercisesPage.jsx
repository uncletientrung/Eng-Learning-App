import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useState } from "react";
import { FilePlus2, Pencil, Plus, Trash2, ArrowUpRight } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { getAdminWritingExercises, updateAdminWritingStatus, deleteAdminWritingExercise } from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { SearchFilter } from "../../../components/admin/AdminSubmissionFilters";
import { pageHeaderClass } from "../../../components/admin/adminUtils";
import { getWritingTaskLabel } from "../../../constant/writingConstant";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" });
const statusNames = { DRAFT: "Bản nháp", PUBLISHED: "Công khai", HIDDEN: "Đã ẩn" };

function StatusBadge({ status }) {
  const statusClass = status === "PUBLISHED"
    ? "admin-badge-green"
    : status === "DRAFT"
      ? "admin-badge-amber"
      : "admin-badge-red";

  return (
    <span
      className={`admin-badge ${statusClass}`}
    >
      {statusNames[status] || status}
    </span>
  );
}

export default function AdminWritingExercisesPage() {
  const ask = useAdminConfirm();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [topics, setTopics] = useState([]);
  const query = searchParams.toString();
  const search = searchParams.get("search") || "";
  const topicId = searchParams.get("topicId") || "";
  const status = searchParams.get("status") || "";
  const requestedPage = Number(searchParams.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const requestedSize = Number(searchParams.get("pageSize"));
  const pageSize = [10, 20, 50].includes(requestedSize) ? requestedSize : 10;
  const sortBy = searchParams.get("sortBy") || "";
  const sortDirection = searchParams.get("sortDirection") === "desc" ? "desc" : "asc";
  const sorting = { sortBy, sortDirection, onSort: (column) => changeFilters({ sortBy: column, sortDirection: sortBy === column && sortDirection === "asc" ? "desc" : "asc" }) };

  const [result, setResult] = useState(null);
  const [topicError, setTopicError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busyId, setBusyId] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const requestKey = `${query}|${refreshVersion}`;
  const loading = result?.key !== requestKey;
  const pageData = result?.data;
  const error = actionError || topicError || (!loading && result.error);

  useEffect(() => {
    let active = true;
    getAdminWritingExercises({ sortBy, sortDirection, page, pageSize, search, topicId, status })
      .then((data) => { if (active) setResult({ key: requestKey, data, error: "" }); })
      .catch((requestError) => { if (active) setResult({ key: requestKey, data: null, error: requestError.message }); });
    return () => { active = false; };
  }, [page, pageSize, sortBy, sortDirection, search, topicId, status, requestKey]);

  useEffect(() => {
    let active = true;
    getTopicByModule("WRITING")
      .then((data) => { if (active) { setTopics(Array.isArray(data) ? data : []); setTopicError(""); } })
      .catch((requestError) => { if (active) setTopicError(requestError.message); });
    return () => { active = false; };
  }, [refreshVersion]);

  function changeFilters(changes) {
    setActionError("");
    const next = new URLSearchParams(window.location.search);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    next.delete("page");
    setSearchParams(next, { replace: true });
  }

  function changePage(nextPage, nextSize = pageSize) {
    setActionError("");
    const next = new URLSearchParams(window.location.search);
    next.set("pageSize", String(nextSize));
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setSearchParams(next);
  }

  function refresh() {
    setActionError("");
    setTopicError("");
    setRefreshVersion((version) => version + 1);
  }

  async function changeStatus(exercise) {
    const nextStatus = exercise.status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED";
    setBusyId(exercise.id);
    setActionError("");
    setNotice("");
    try {
      await updateAdminWritingStatus(exercise.id, nextStatus);
      setNotice(`Đã chuyển đề sang trạng thái ${statusNames[nextStatus].toLowerCase()}.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  async function removeExercise(exercise) {
    if (!await ask({
      title: "Xóa đề Writing?",
      message: <>Bạn có chắc muốn xóa <strong>{exercise.title}</strong> (#{exercise.id})?</>,
      note: "Đề sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.",
    })) return;
    setBusyId(exercise.id);
    setActionError("");
    setNotice("");
    try {
      await deleteAdminWritingExercise(exercise.id);
      setNotice("Đã xóa đề Writing.");
      if (page > 1 && pageData.items.length === 1) {
        changePage(page - 1);
      } else {
        setRefreshVersion((version) => version + 1);
      }
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Đề Writing" }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title="Quản lý đề Writing" /></div>
        <Link
          className="admin-list-create"
          to="/admin/writing/create"
        >
          <Plus size={16} />
          Thêm đề Writing
        </Link>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />

      <AdminErrorBox message={error} onRetry={refresh} />

      <div className="admin-list-filters">
        <SearchFilter label="Tìm kiếm đề Writing" placeholder="Tìm tên đề hoặc chủ đề..." value={search} onSearch={(value) => changeFilters({ search: value })} />

        <select
          value={topicId}
          onChange={(event) => changeFilters({ topicId: event.target.value })}
          aria-label="Lọc theo chủ đề"
        >
          <option value="">Tất cả chủ đề</option>
          {topics.map((topic) => (
            <option value={topic.id} key={topic.id}>
              {topic.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(event) => changeFilters({ status: event.target.value })}
          aria-label="Lọc theo trạng thái"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="PUBLISHED">Công khai</option>
          <option value="DRAFT">Bản nháp</option>
          <option value="HIDDEN">Đã ẩn</option>
        </select>
      </div>

      {(loading || pageData) && <section className="admin-list-table-wrap">
        {loading && !pageData ? (
          <div className="admin-list-empty" role="status">Đang tải đề Writing...</div>
        ) : pageData?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table
                className="admin-data-table"
              >
                <colgroup>
                  <col style={{ width: "6%" }} />
                  <col style={{ width: "28%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "24%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                    <AdminSortHeader column="title" {...sorting}>Tiêu đề</AdminSortHeader>
                    <th scope="col">Chủ đề</th>
                    <AdminSortHeader column="writingType" {...sorting}>Loại bài</AdminSortHeader>
                    <th scope="col">Trạng thái</th>
                    <AdminSortHeader column="createdAt" {...sorting}>Ngày tạo</AdminSortHeader>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.items.map((exercise) => (
                    <tr key={exercise.id}>
                      <td>#{exercise.id}</td>
                      <td>
                        <Link
                          className="admin-list-name"
                          to={`/admin/writing/${exercise.id}`}
                        >
                          {exercise.title}
                        </Link>
                        <span className="admin-list-sub">
                          {exercise.submissionCount} bài nộp
                        </span>
                      </td>
                      <td>{exercise.topicName}</td>
                      <td>
                        <span className="admin-badge">
                          {getWritingTaskLabel(exercise.writingType, exercise.topicName) || "Chưa xác định"}
                        </span>
                      </td>
                      <td><StatusBadge status={exercise.status} /></td>
                      <td>{dateFormat.format(new Date(exercise.createdAt))}</td>
                      <td>
                        <AdminRowActions>
                          <Link
                            to={`/admin/writing/${exercise.id}`}
                          >
                            Xem chi tiết
                            <ArrowUpRight size={14} />
                          </Link>
                          <Link
                            to={`/admin/writing/edit/${exercise.id}`}
                          >
                            <Pencil size={13} />
                            Sửa
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === exercise.id}
                            onClick={() => changeStatus(exercise)}
                          >
                            <FilePlus2 size={13} />
                            {exercise.status === "PUBLISHED" ? "Ẩn" : "Công khai"}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === exercise.id}
                            onClick={() => removeExercise(exercise)}
                          >
                            <Trash2 size={13} />
                            Xóa
                          </button>
                        </AdminRowActions>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} totalCount={pageData.totalCount || 0} disabled={loading} onChange={changePage} />
          </>
        ) : (
          <div className="admin-list-empty">
            <strong>Không tìm thấy đề Writing</strong>
            Thử đổi bộ lọc hoặc tạo đề mới.
          </div>
        )}
      </section>}
    </div>
  );
}
