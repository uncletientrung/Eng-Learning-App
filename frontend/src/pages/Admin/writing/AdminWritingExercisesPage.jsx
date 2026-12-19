import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useState } from "react";
import { FilePlus2, Pencil, Plus, RefreshCw, Search, Trash2, ArrowUpRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { getAdminWritingExercises, updateAdminWritingStatus, deleteAdminWritingExercise } from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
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
  const [pageData, setPageData] = useState(null);
  const [topics, setTopics] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [topicId, setTopicId] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busyId, setBusyId] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const sorting = useAdminTableSort(() => { setPage(1); setError(""); });
  const { sortBy, sortDirection } = sorting;

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    getAdminWritingExercises({ sortBy, sortDirection, page, pageSize, search: searchTerm, topicId, status })
      .then((data) => { if (active) setPageData(data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, pageSize, sortBy, sortDirection, searchTerm, topicId, status, refreshVersion]);

  useEffect(() => {
    let active = true;
    getTopicByModule("WRITING")
      .then((topicData) => {
        if (active) setTopics(Array.isArray(topicData) ? topicData : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, []);

  async function changeStatus(exercise) {
    const nextStatus = exercise.status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED";
    setBusyId(exercise.id);
    setError("");
    setNotice("");
    try {
      await updateAdminWritingStatus(exercise.id, nextStatus);
      setNotice(`Đã chuyển đề sang trạng thái ${statusNames[nextStatus].toLowerCase()}.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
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
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await deleteAdminWritingExercise(exercise.id);
      setNotice("Đã xóa đề Writing.");
      if (page > 1 && pageData?.items.length === 1) {
        setPage((current) => current - 1);
      } else {
        setRefreshVersion((version) => version + 1);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }
  const changeFilter = (setter, value) => {
    setLoading(true);
    setError("");
    setter(value);
  };
  const changePage = (value) => {
    setLoading(true);
    setError("");
    setPage(value);
  };
  const refresh = () => {
    setLoading(true);
    setError("");
    setRefreshVersion((version) => version + 1);
  };

  return (
    <div>
      <div
        className="
          mb-5.5 flex items-start justify-between gap-4
          [&_p]:mt-1.25 [&_p]:mb-0 [&_p]:text-[15px]
          [&_p]:text-[#6b7080]
          max-[760px]:mb-4 max-[760px]:items-stretch
          max-[760px]:flex-col
        "
      >
        <div>
          <AdminPageTitle title="Quản lý đề Writing" />
          {/* <p>Tìm kiếm, phân loại và cập nhật đề bài.</p> */}
        </div>
        <Link
          className="admin-list-create"
          to="/admin/writing/create"
        >
          <Plus size={16} />
          Thêm đề Writing
        </Link>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />

      {error && (
        <div
          className="
            mb-3.25 rounded-xl border border-[#f1c1c5]
            bg-[#fff4f5] px-3.75 py-3.25 text-[15px] text-[#a63240]
            [&_p]:mb-2 [&_p]:mt-0
          "
          role="alert"
        ><Toast message={error} type="error" />
          <p>{error}</p>
          <button
            type="button"
            className="admin-button"
            onClick={refresh}
          >
            <RefreshCw size={14} />
            Thử lại
          </button>
        </div>
      )}

      <div
        className="admin-list-filters"
      >
        <label
        >
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => {
              changeFilter(setSearch, event.target.value);
              changePage(1);
            }}
            placeholder="Tìm tên đề hoặc chủ đề..."
            aria-label="Tìm kiếm đề Writing"
          />
        </label>

        <select
          value={topicId}
          onChange={(event) => {
            changeFilter(setTopicId, event.target.value);
            changePage(1);
          }}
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
          onChange={(event) => {
            changeFilter(setStatus, event.target.value);
            changePage(1);
          }}
          aria-label="Lọc theo trạng thái"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="PUBLISHED">Công khai</option>
          <option value="DRAFT">Bản nháp</option>
          <option value="HIDDEN">Đã ẩn</option>
        </select>
      </div>

      <section
        className="admin-list-table-wrap"
      >
        {loading ? (
          <div
            className="
              rounded-xl border border-[#d2d7e0] bg-white
              px-3.75 py-8.75 text-center text-[15px] text-[#6b7080]
              [&_strong]:mb-1 [&_strong]:block [&_strong]:text-[#1b1d22]
            "
            role="status"
          >
            Đang tải đề Writing...
          </div>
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
            <AdminPagination page={page} pageSize={pageSize} totalCount={(pageData?.totalCount || 0)} disabled={loading} onChange={(nextPage, nextSize) => { setPageSize(nextSize); changePage(nextPage); }} />
          </>
        ) : (
          <div
            className="
              rounded-xl border border-[#d2d7e0] bg-white
              px-3.75 py-8.75 text-center text-[15px] text-[#6b7080]
              [&_strong]:mb-1 [&_strong]:block [&_strong]:text-[#1b1d22]
            "
          >
            <strong>Không tìm thấy đề Writing</strong>
            Thử đổi bộ lọc hoặc tạo đề mới.
          </div>
        )}
      </section>
    </div>
  );
}
