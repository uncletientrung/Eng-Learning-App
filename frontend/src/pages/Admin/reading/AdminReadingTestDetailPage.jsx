import {useEffect, useMemo, useState} from "react";
import {ArrowLeft, ArrowUpRight, Pencil, Plus, RefreshCw, Search, Trash2, X} from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getReadingTests } from "../../../services/readingAdminApi";
import { getTopics } from "../../../services/topicAPI.js";
import * as readingAdminApi from "../../../services/readingAdminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";

const PAGE_SIZE = 5;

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
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedExercises = filtered.slice(
      (currentPage - 1) * PAGE_SIZE,
      currentPage * PAGE_SIZE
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
      <div className="mx-auto w-full max-w-[1440px]">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Link to="/admin/reading" className="rounded-xl border border-slate-200 bg-white p-2.5 hover:bg-slate-50" aria-label="Quay lại danh sách Test">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <AdminPageTitle title={test?.title || `Reading Test #${testId}`} />
              <p className="mt-1 text-xs text-slate-500">Bước 2/4 · Quản lý Passage và nội dung bài đọc</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setRefreshVersion((v) => v + 1)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold hover:bg-slate-50">
              <RefreshCw size={14} /> Làm mới
            </button>
            {test && exercises.length < 3 && <Link
                to={`/admin/reading/${testId}/exercises/create`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4f7cf7] px-4 py-2 text-xs font-bold text-white no-underline hover:bg-[#3d68d8]"
            >
              <Plus size={16} />
              Thêm Passage
            </Link>}
          </div>
        </div>

        {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</div>}
        {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}

        <section className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-black">Danh sách Reading Exercise</h2>
            <p className="mt-1 text-xs text-slate-500">Sau khi tạo Passage, chọn “Quản lý câu hỏi” để thêm câu hỏi và đáp án.</p>
          </div>
          <div className="m-4 flex flex-wrap items-center gap-3">
            <label className="relative max-w-lg min-w-[230px] flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Tìm kiếm tên passage Reading..."
                  className="min-h-10 w-full rounded-xl border border-[#e4e7ed] bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-[#4f7cf7]"
              />
            </label>
            <select
                value={topicFilter}
                onChange={(e) => {
                  setTopicFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Lọc theo chủ đề"
                className="min-h-10 min-w-[150px] cursor-pointer rounded-xl border border-[#e4e7ed] bg-white px-3 text-xs font-semibold text-[#1b1d22] outline-none focus:border-[#4f7cf7]"
            >
              <option value="">Tất cả chủ đề</option>

              {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.name}
                  </option>
              ))}
            </select>

          </div>
          {loading ? <div className="p-10 text-center text-xs text-slate-500">Đang tải Passage...</div>
              : !test ? <div className="p-10 text-center text-xs text-slate-500">Không tìm thấy Reading Test #{testId}.</div>
                  : !filtered.length ? <div className="p-10 text-center text-xs text-slate-500">Chưa có Passage. Bấm “Thêm Passage” để bắt đầu.</div>
                      : (
                          <>
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[800px] text-left text-xs">
                                <thead className="bg-[#f1f3f7] text-[10px] font-black uppercase text-[#6b7080]">
                                <tr>
                                  {["Passage", "Tiêu đề","Topic","Nội dung", "Số câu", "Thao tác"].map((h, idx) => (
                                      <th key={h} className={`px-4 py-3 ${idx === 4 ? 'w-px whitespace-nowrap' : ''}`}>{h}</th>
                                  ))}
                                </tr>
                                </thead>
                                <tbody>
                                {/* Render mảng đã chia trang: paginatedExercises */}
                                {paginatedExercises.map((exercise) => (
                                    <tr key={exercise.id} className="border-t border-slate-100 hover:bg-[#f7f8fb] transition-colors">
                                      <td className="px-4 py-4 font-black">Part {exercise.passage}</td>
                                      <td className="px-4 py-4 font-bold">{exercise.title || "—"}</td>
                                      <td className="px-4 py-4 whitespace-nowrap"><span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-600">{exercise.topicName || "Chưa phân loại"}</span></td>
                                      <td className="max-w-[330px] truncate px-4 py-4 text-slate-500">{exercise.content || "—"}</td>
                                      <td className="px-4 py-4 font-medium">{exercise.readingQuestions?.length ?? "—"}</td>
                                      <td className="px-4 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-2">
                                          <Link
                                              to={`/admin/reading/${testId}/exercises/${exercise.id}`}
                                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-600 hover:bg-blue-100 transition-colors"
                                          >
                                            Câu hỏi <ArrowUpRight size={13} />
                                          </Link>
                                          <Link
                                              to={`/admin/reading/${testId}/exercises/${exercise.id}/edit`}
                                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-600 hover:bg-amber-100 transition-colors no-underline"
                                          >
                                            <Pencil size={13} /> Sửa
                                          </Link>
                                          <button
                                              type="button"
                                              onClick={() => setDeletingExercise(exercise)}
                                              className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[10px] font-bold text-red-600 hover:bg-red-100 transition-colors"
                                          >
                                            <Trash2 size={13} /> Xóa
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                ))}
                                </tbody>
                              </table>
                            </div>

                            {/* FOOTER PHÂN TRANG */}
                            <div className="flex items-center justify-between gap-2 border-t border-[#e4e7ed] px-4 py-3 text-xs text-slate-500">
                              <span>{exercises.length} Passage</span>
                              <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={currentPage <= 1}
                                    onClick={() => setPage(currentPage - 1)}
                                    className="rounded-lg border px-3 py-1.5 disabled:opacity-40 hover:bg-slate-50"
                                >
                                  Trước
                                </button>
                                <span>Trang {currentPage} / {totalPages}</span>
                                <button
                                    type="button"
                                    disabled={currentPage >= totalPages}
                                    onClick={() => setPage(currentPage + 1)}
                                    className="rounded-lg border px-3 py-1.5 disabled:opacity-40 hover:bg-slate-50"
                                >
                                  Sau
                                </button>
                              </div>
                            </div>
                          </>
                      )}
        </section>

        {/* POPUP XÁC NHẬN XÓA PASSAGE */}
        {deletingExercise && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
              <div className="w-full max-w-[400px] rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center gap-3 text-red-600 mb-4">
                  <div className="p-2 bg-red-100 rounded-full">
                    <Trash2 size={20} />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">Xóa Passage?</h3>
                </div>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                  Bạn có chắc muốn xóa <strong>Part {deletingExercise.passage}: {deletingExercise.title}</strong> không?
                  Toàn bộ câu hỏi và đáp án bên trong cũng sẽ bị xóa và <strong className="text-slate-700">không thể hoàn tác</strong>.
                </p>

                {deleteError && (
                    <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-600">
                      {deleteError}
                    </div>
                )}

                <div className="flex justify-end gap-2">
                  <button
                      type="button"
                      onClick={() => setDeletingExercise(null)}
                      disabled={isDeleting}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl disabled:opacity-50 transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="px-4 py-2 text-xs font-bold text-white bg-red-500 hover:bg-red-600 rounded-xl disabled:opacity-50 transition-colors"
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
