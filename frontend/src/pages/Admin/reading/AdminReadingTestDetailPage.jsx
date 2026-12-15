import Toast from "../../../components/ui/Toast";
import {useEffect, useMemo, useState} from "react";
import {ArrowLeft, ArrowUpRight, Pencil, Plus, RefreshCw, Search, Trash2} from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getReadingTests } from "../../../services/readingAdminApi";
import { getTopics } from "../../../services/topicAPI.js";
import * as readingAdminApi from "../../../services/readingAdminApi";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";


export default function AdminReadingTestDetailPage() {
  const { testId } = useParams();
  const location = useLocation();
  const [test, setTest] = useState(null);
  const [search, setSearch] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [refreshVersion, setRefreshVersion] = useState(0);

  // State cho Phân trang
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // State cho Xóa
  const [deletingExercise, setDeletingExercise] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getReadingTests(controller.signal)
        .then((data) => {
          const tests = Array.isArray(data) ? data : data?.items ?? [];
          setTest(tests.find((item) => String(item.id) === String(testId)) ?? null);
        })
        .catch((err) => { if (err.name !== "AbortError") setError(err.message); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [testId, refreshVersion]);

  useEffect(() => {
    getTopics()
        .then((data) => setTopics(Array.isArray(data) ? data : data?.items ?? []))
        .catch((err) => setError(err.message));
  }, []);

  const exercises = [...(test?.readingExercises ?? [])].sort((a, b) => Number(a.passage) - Number(b.passage));
  const filtered = useMemo(() => {
    return exercises.filter((exercise) => {
      const matchSearch = String(exercise.title ?? "")
          .toLocaleLowerCase("vi")
          .includes(search.trim().toLocaleLowerCase("vi"));

      const matchTopic =
          !topicFilter ||
          String(exercise.topicId) === topicFilter;

      return matchSearch && matchTopic;
    });
  }, [exercises, search, topicFilter]);
  // --- LOGIC PHÂN TRANG ---
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedExercises = filtered.slice(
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
      if (typeof readingAdminApi.deleteReadingExercise !== "function") {
        throw new Error("Chưa có hàm deleteReadingExercise trong readingAdminApi.");
      }
      await readingAdminApi.deleteReadingExercise(deletingExercise.id);
      setNotice(`Đã xóa Passage ${deletingExercise.passage} thành công.`);
      setDeletingExercise(null);
      setRefreshVersion((v) => v + 1);
    } catch (err) {
      setDeleteError(err.message || "Không thể xóa Passage.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
      <div>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Link to="/admin/reading" className="admin-button is-icon" aria-label="Quay lại danh sách Test">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <AdminPageTitle title={test?.title || `Reading Test #${testId}`} />
              <p className="mt-1 text-[15px] text-slate-500">Bước 2/4 · Quản lý Passage và nội dung bài đọc</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setRefreshVersion((v) => v + 1)}
                    className="admin-button">
              <RefreshCw size={14} /> Làm mới
            </button>
            {test && exercises.length < 3 && <Link
                to={`/admin/reading/${testId}/exercises/create`}
                className="admin-list-create"
            >
              <Plus size={16} />
              Thêm Passage
            </Link>}
          </div>
        </div>

        <Toast message={notice} onClose={() => setNotice("")} />
        {error && <Toast message={error} type="error" onClose={() => setError("")} />}

        <h2 className="admin-section-title">Danh sách Reading Exercise</h2>
        <p>Sau khi tạo Passage, chọn “Quản lý câu hỏi” để thêm câu hỏi và đáp án.</p>
        <div className="admin-list-filters">
            <label>
              <Search size={16} />
              <input
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Tìm kiếm tên passage Reading..."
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
                  <option key={topic.id} value={topic.id}>
                    {topic.name}
                  </option>
              ))}
            </select>

          </div>

        <section className="admin-list-table-wrap">
          
          {loading ? <div className="admin-list-empty">Đang tải Passage...</div>
              : !test ? <div className="admin-list-empty">Không tìm thấy Reading Test #{testId}.</div>
                  : !filtered.length ? <div className="admin-list-empty">Chưa có Passage. Bấm “Thêm Passage” để bắt đầu.</div>
                      : (
                          <>
                            <div className="overflow-x-auto">
                              <table className="admin-data-table">
                                <colgroup>
                                  <col style={{ width: "9%" }} />
                                  <col style={{ width: "23%" }} />
                                  <col style={{ width: "15%" }} />
                                  <col style={{ width: "18%" }} />
                                  <col style={{ width: "8%" }} />
                                  <col style={{ width: "27%" }} />
                                </colgroup>
                                <thead>
                                <tr>
                                  {["Passage", "Tiêu đề","Topic","Nội dung", "Số câu", "Thao tác"].map((h) => (
                                      <th scope="col" key={h}>{h}</th>
                                  ))}
                                </tr>
                                </thead>
                                <tbody>
                                {/* Render mảng đã chia trang: paginatedExercises */}
                                {paginatedExercises.map((exercise) => (
                                    <tr key={exercise.id}>
                                      <td className="font-extrabold">Part {exercise.passage}</td>
                                      <td className="admin-list-title">{exercise.title || "—"}</td>
                                      <td><span className="admin-badge">{exercise.topicName || "Chưa phân loại"}</span></td>
                                      <td className="truncate text-slate-500">{exercise.content || "—"}</td>
                                      <td>{exercise.readingQuestions?.length ?? "—"}</td>
                                      <td>
                                        <AdminRowActions>
                                          <Link
                                              to={`/admin/reading/${testId}/exercises/${exercise.id}`}
                                          >
                                            Câu hỏi <ArrowUpRight size={13} />
                                          </Link>
                                          <Link
                                              to={`/admin/reading/${testId}/exercises/${exercise.id}/edit`}
                                          >
                                            <Pencil size={13} /> Sửa
                                          </Link>
                                          <button
                                              type="button"
                                              onClick={() => setDeletingExercise(exercise)}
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
        </section>

        {/* POPUP XÁC NHẬN XÓA PASSAGE */}
        {deletingExercise && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
              <div className="admin-dialog w-full max-w-[400px]">
                <div className="flex items-center gap-3 text-red-600 mb-4">
                  <div className="p-2 bg-red-100 rounded-full">
                    <Trash2 size={20} />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">Xóa Passage?</h3>
                </div>
                <p className="text-base text-slate-500 mb-6 leading-relaxed">
                  Bạn có chắc muốn xóa <strong>Part {deletingExercise.passage}: {deletingExercise.title}</strong> không?
                  Toàn bộ câu hỏi và đáp án bên trong cũng sẽ bị xóa và <strong className="text-slate-700">không thể hoàn tác</strong>.
                </p>

                {deleteError && (
                    <Toast message={deleteError} type="error" onClose={() => setDeleteError("")} />
                )}

                <div className="flex justify-end gap-2">
                  <button
                      type="button"
                      onClick={() => setDeletingExercise(null)}
                      disabled={isDeleting}
                      className="admin-button"
                  >
                    Hủy
                  </button>
                  <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="admin-button is-delete"
                  >
                    {isDeleting ? "Đang xóa..." : "Xác nhận Xóa"}
                  </button>
                </div>
              </div>
            </div>
        )}
      </div>
  );
}
