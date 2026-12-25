import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import {useEffect, useMemo, useState} from "react";
import {ArrowLeft, ArrowUpRight, Pencil, Plus, Search, Trash2} from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getListeningTests, deleteListeningExercise } from "../../../services/listeningAdminApi.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import ListeningBreadcrumb from "./ListeningBreadcrumb.jsx";
import { findTest, getListeningState, rememberTests, rememberTopics } from "./listeningStore.js";
import { countPartQuestions } from "./listeningQuestionCount.js";
import {getTopics} from "../../../services/topicAPI.js";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminConfirmDialog from "../../../components/admin/AdminConfirmDialog";
import useUrlState, { listUrl } from "../../../components/admin/useUrlState";


export default function AdminListeningTestDetailPage() {
  const { testId } = useParams();
  return <AdminListeningTestDetailPageContent key={JSON.stringify([testId])} />;
}

function AdminListeningTestDetailPageContent() {
  const { testId } = useParams();
  const location = useLocation();
  const [test, setTest] = useState(() => findTest(testId));
  const [search, setSearch] = useUrlState("search", "");
  const [topics, setTopics] = useState(() => getListeningState().topics);
  const [topicFilter, setTopicFilter] = useUrlState("topic", "");
  const [loading, setLoading] = useState(() => !findTest(testId));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [refreshVersion, setRefreshVersion] = useState(0);

  // State cho Phân trang
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
  const sorting = useAdminTableSort(() => { setPage(1); });

  // State cho Xóa
  const [deletingExercise, setDeletingExercise] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      getListeningTests(controller.signal),
      getTopics(controller.signal)
    ])
        .then(([testData, topicData]) => {
          if (controller.signal.aborted) return;
          const tests = Array.isArray(testData) ? testData : testData?.items ?? [];
          const topics = Array.isArray(topicData) ? topicData : topicData?.items ?? [];

          const selectedTest = tests.find(item => String(item.id) === String(testId)) ?? null;
          setTest(selectedTest);
          setTopics(topics);
          rememberTests(tests);
          rememberTopics(topics);
        })
        .catch(err => {
          if (!controller.signal.aborted && err.name !== "AbortError") {
            setError(err.message);
          }})
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }});
    return () => controller.abort();
  }, [testId, refreshVersion]);
  const exercises = [...(test?.listeningExercises ?? [])].sort((a, b) => Number(a.part) - Number(b.part));
  const filtered = useMemo(() => {
    return exercises.filter((exercise) => {
      const matchSearch = String(exercise.title ?? "")
          .toLocaleLowerCase("vi")
          .includes(search.trim().toLocaleLowerCase("vi"));

      const matchLevel =
          !topicFilter ||
          exercise.topicName?.toUpperCase() === topicFilter.toUpperCase();

      return matchSearch && matchLevel;
    });
  }, [exercises, search, topicFilter]);
  // --- LOGIC PHÂN TRANG ---
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedExercises = sorting.sortRows(filtered, { questionCount: row => countPartQuestions(row) }).slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
  );

  // --- LOGIC XÓA ---
  const handleDelete = async () => {
    if (!deletingExercise || isDeleting) return;
    setIsDeleting(true);
    setDeleteError("");
    setError("");
    setNotice("");

    try {
      await deleteListeningExercise(testId,deletingExercise.id);
      setNotice(`Đã xóa Part ${deletingExercise.part} thành công.`);
      setTest((prev) => prev && { ...prev, listeningExercises: prev.listeningExercises.filter((item) => item.id !== deletingExercise.id) });
      setDeletingExercise(null);
      setRefreshVersion((v) => v + 1);
    } catch (err) {
      setDeleteError(err.message || "Không thể xóa Part.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
      <div>
        <ListeningBreadcrumb testId={testId} />
        <div className="mb-5.5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <AdminPageTitle title={test?.title || `Listening Test #${testId}`} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={listUrl("/admin/listening")} className="admin-button">
              <ArrowLeft size={15} /> Danh sách
            </Link>
            {test && exercises.length < 4 && <Link
                to={`/admin/listening/${testId}/exercises/create`}
                className="admin-list-create"
            >
              <Plus size={16} />
              Thêm Part
            </Link>}
          </div>
        </div>

        <Toast message={notice} onClose={() => setNotice("")} />
        <AdminErrorBox message={error} onRetry={() => { setLoading(true); setError(""); setRefreshVersion((version) => version + 1); }} />

        <h2 className="admin-section-title">Danh sách Part</h2>
        <div className="admin-list-filters">
            <label>
              <Search size={16} />
              <input
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Tìm tên Part..."
                  aria-label="Tìm kiếm Part"
              />
            </label>
            <select
                value={topicFilter}
                onChange={(e) => {
                  setTopicFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Lọc theo chủ đề"
            >
              <option value="">Tất cả chủ đề</option>

              {topics.map((topic) => (
                  <option key={topic.id} value={topic.name}>
                    {topic.name}
                  </option>
              ))}
            </select>

          </div>

        {(loading || !error || test) && <section className="admin-list-table-wrap">
          {loading && !test ? <div className="admin-list-empty" role="status">Đang tải Part...</div>
              : !test ? <div className="admin-list-empty">Không tìm thấy Listening Test #{testId}.</div>
                  : !filtered.length ? <div className="admin-list-empty">Chưa có Part. Bấm “Thêm Part” để bắt đầu.</div>
                      : (
                          <>
                            <div className="overflow-x-auto">
                              <table className="admin-data-table">
                                <colgroup>
                                  <col style={{ width: "9%" }} />
                                  <col style={{ width: "27%" }} />
                                  <col style={{ width: "24%" }} />
                                  <col style={{ width: "10%" }} />
                                  <col style={{ width: "30%" }} />
                                </colgroup>
                                <thead>
                                <tr>
                                  <AdminSortHeader column="part" {...sorting}>Part</AdminSortHeader>
                                  <AdminSortHeader column="title" {...sorting}>Tiêu đề</AdminSortHeader>
                                  <th scope="col">Chủ đề</th>
                                  <AdminSortHeader column="questionCount" {...sorting}>Số câu</AdminSortHeader>
                                  <th scope="col">Thao tác</th>
                                </tr>
                                </thead>
                                <tbody>
                                {/* Render mảng đã chia trang: paginatedExercises */}
                                {paginatedExercises.map((exercise) => (
                                    <tr key={exercise.id}>
                                      <td><span className="admin-badge">Part {exercise.part}</span></td>
                                      <td>
                                        <Link
                                            className="admin-list-name"
                                            to={`/admin/listening/${testId}/exercises/${exercise.id}`}
                                        >
                                          {exercise.title || "(Chưa đặt tên)"}
                                        </Link>
                                      </td>
                                      <td>{exercise.topicName || "Chưa phân loại"}</td>
                                      <td>{exercise.listeningQuestions ? countPartQuestions(exercise) : "—"}</td>
                                      <td>
                                        <AdminRowActions>
                                          <Link
                                              to={`/admin/listening/${testId}/exercises/${exercise.id}`}
                                          >
                                            Xem câu hỏi <ArrowUpRight size={14} />
                                          </Link>
                                          <Link
                                              to={`/admin/listening/${testId}/exercises/${exercise.id}/edit`}
                                          >
                                            <Pencil size={13} /> Sửa
                                          </Link>
                                          <button
                                              type="button"
                                              onClick={() => {setDeletingExercise(exercise)}}
                                          >
                                            <Trash2 size={13} /> Xóa
                                          </button>
                                        </AdminRowActions>
                                      </td>
                                    </tr>
                                ))}
                                </tbody>
                              </table>
                            </div>

                            {/* FOOTER PHÂN TRANG */}
                            <AdminPagination page={currentPage} pageSize={pageSize} totalCount={filtered.length} disabled={loading} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
                          </>
                      )}
        </section>}

        {deletingExercise && (
            <AdminConfirmDialog
                title="Xóa Part?"
                message={<>Bạn có chắc muốn xóa <strong>Part {deletingExercise.part}: {deletingExercise.title}</strong>?</>}
                note="Part cùng các câu hỏi bên trong sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại."
                pending={isDeleting}
                error={deleteError}
                onCancel={() => setDeletingExercise(null)}
                onConfirm={handleDelete}
            />
        )}
      </div>
  );
}
