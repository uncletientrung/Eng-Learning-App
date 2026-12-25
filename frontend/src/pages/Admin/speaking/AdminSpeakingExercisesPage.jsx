import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useState } from "react";
import { ArrowUpRight, Pencil, Plus, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { deleteAdminSpeakingExercise, getAdminSpeakingExercises, updateAdminSpeakingExerciseStatus } from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import useUrlState from "../../../components/admin/useUrlState";
import useAdminQuery from "../../../components/admin/useAdminQuery";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { SearchFilter } from "../../../components/admin/AdminSubmissionFilters";

const typeNames = {
  INTRODUCTION_INTERVIEW: "Part 1",
  TOPIC: "Part 2",
  TOPIC_DISCUSS: "Part 3",
};

export default function AdminSpeakingExercisesPage() {
  const ask = useAdminConfirm();
  const location = useLocation();
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
  const [search, setSearch] = useUrlState("search", "");
  const [topicId, setTopicId] = useUrlState("topicId", "");
  const [speakingType, setSpeakingType] = useUrlState("type", "");
  const [isActive, setIsActive] = useUrlState("isActive", "");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busyId, setBusyId] = useState(null);

  const sorting = useAdminTableSort(() => { setPage(1); setActionError(""); });
  const { sortBy, sortDirection } = sorting;

  const { data, error: loadError, loading, reload } = useAdminQuery(getAdminSpeakingExercises, { sortBy, sortDirection, page, pageSize, search, topicId, speakingType, isActive });
  const { data: topicData, error: topicError, reload: reloadTopics } = useAdminQuery(getTopicByModule, "SPEAKING");
  const topics = Array.isArray(topicData) ? topicData : [];
  const error = actionError || loadError || topicError;

  const refresh = () => { setActionError(""); reload(); reloadTopics(); };
  const changeFilter = (setter, value) => { setActionError(""); setter(value); setPage(1); };

  async function toggleActive(exercise) {
    setBusyId(exercise.id);
    setActionError("");
    setNotice("");
    try {
      await updateAdminSpeakingExerciseStatus(exercise.id, !exercise.isActive);
      setNotice(`Đã ${exercise.isActive ? "ngừng hoạt động" : "kích hoạt"} đề Speaking.`);
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  async function removeExercise(exercise) {
    if (!await ask({
      title: "Xóa đề Speaking?",
      message: <>Bạn có chắc muốn xóa <strong>{exercise.title}</strong> (#{exercise.id})?</>,
      note: "Đề sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.",
    })) return;
    setBusyId(exercise.id);
    setActionError("");
    setNotice("");
    try {
      await deleteAdminSpeakingExercise(exercise.id);
      setNotice("Đã xóa đề Speaking.");
      if (page > 1 && data?.items.length === 1) {
        setPage((current) => current - 1);
      } else {
        reload();
      }
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Đề Speaking" }]} />
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <AdminPageTitle title="Quản lý đề Speaking" />
        </div>
        <Link to="/admin/speaking/create" className="admin-list-create"><Plus size={16} />Thêm đề Speaking</Link>
      </header>
      <Toast message={notice} onClose={() => setNotice("")} />
      <AdminErrorBox message={error} onRetry={refresh} />
      <div className="admin-list-filters">
        <SearchFilter label="Tìm đề hoặc chủ đề" placeholder="Tìm đề hoặc chủ đề..." value={search} onSearch={(value) => changeFilter(setSearch, value)} />
        <select aria-label="Lọc chủ đề" value={topicId} onChange={(event) => changeFilter(setTopicId, event.target.value)}><option value="">Tất cả chủ đề</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select>
        <select aria-label="Lọc Part" value={speakingType} onChange={(event) => changeFilter(setSpeakingType, event.target.value)}><option value="">Tất cả Part</option>{Object.entries(typeNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
        <select aria-label="Lọc trạng thái" value={isActive} onChange={(event) => changeFilter(setIsActive, event.target.value)}><option value="">Mọi trạng thái</option><option value="true">Đang hoạt động</option><option value="false">Đã ẩn</option></select>
      </div>
      {(loading || data) && <section className="admin-list-table-wrap">
        {loading && !data ? (
          <div className="admin-list-empty" role="status">Đang tải đề Speaking...</div>
        ) : data?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "6%" }} />
                  <col style={{ width: "28%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "28%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                    <AdminSortHeader column="title" {...sorting}>Tiêu đề</AdminSortHeader>
                    <th scope="col">Chủ đề</th>
                    <th scope="col">Part</th>
                    <AdminSortHeader column="questionCount" {...sorting}>Câu hỏi</AdminSortHeader>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((exercise) => (
                  <tr key={exercise.id}>
                    <td>#{exercise.id}</td>
                    <td><Link className="admin-list-name" to={`/admin/speaking/${exercise.id}`}>{exercise.title}</Link><span className="admin-list-sub">{exercise.submissionCount} bài nộp</span></td>
                    <td>{exercise.topicName}</td>
                    <td><span className="admin-badge">{typeNames[exercise.speakingType] || exercise.speakingType}</span></td>
                    <td><span className="admin-badge">{exercise.questionCount} câu</span></td>
                    <td><span className={`admin-badge ${exercise.isActive ? "admin-badge-green" : "admin-badge-red"}`}>{exercise.isActive ? "Hoạt động" : "Đã ẩn"}</span></td>
                    <td>
                    <AdminRowActions>
                      <Link to={`/admin/speaking/${exercise.id}`}>Xem chi tiết <ArrowUpRight size={14} /></Link>
                      <Link className={exercise.submissionCount ? "pointer-events-none" : undefined} aria-disabled={exercise.submissionCount > 0} title={exercise.submissionCount ? "Đề có bài làm nên không thể sửa để bảo toàn lịch sử." : "Chỉnh sửa đề"} to={`/admin/speaking/edit/${exercise.id}`}><Pencil size={13} />Sửa</Link>
                      <button type="button" disabled={busyId === exercise.id} onClick={() => toggleActive(exercise)}>{exercise.isActive ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}{exercise.isActive ? "Ẩn" : "Hiện"}</button>
                      <button type="button" disabled={busyId === exercise.id} onClick={() => removeExercise(exercise)}><Trash2 size={13} /> Xóa</button>
                    </AdminRowActions></td>
                  </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} totalCount={(data?.totalCount || 0)} disabled={loading} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
          </>
        ) : (
          <div className="admin-list-empty"><strong className="mb-1 block text-[#1b1d22]">Không tìm thấy đề Speaking</strong>Thử đổi bộ lọc hoặc tạo đề mới.</div>
        )}
      </section>}
    </div>
  );
}
