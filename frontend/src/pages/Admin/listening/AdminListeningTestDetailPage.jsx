import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import {useEffect, useMemo, useState} from "react";
import {ArrowLeft, ArrowUpRight, Pencil, Plus, RefreshCw, Search, Trash2} from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getListeningTests } from "../../../services/listeningAdminApi.js";
import * as listeningAdminApi from "../../../services/listeningAdminApi.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import {getTopics} from "../../../services/topicAPI.js";

const isNoteType = type => ["Note-Completion", "Note-Completion-Part-4"].includes(type);
const noteAnswers = q => [q?.listeningFillBlankAnswers, q?.listeningNoteCompletionAnswers, q?.noteCompletionAnswers, q?.listeningNoteCompletionAnswerDtos, q?.listeningFillBlankAnswerDtos, q?.fillinBlanksAnswers].find(items => Array.isArray(items) && items.length > 0) ?? [];
const noteCount = q => Math.max(1, noteAnswers(q).length, new Set([...String(q?.questionText ?? "").matchAll(/\[(\d+)\]/g)].map(m => Number(m[1]))).size);
const questionCount = q => isNoteType(q.questionType) ? noteCount(q) : 1;

export default function AdminListeningTestDetailPage() {
  const { testId } = useParams();
  return <AdminListeningTestDetailPageContent key={JSON.stringify([testId])} />;
}

function AdminListeningTestDetailPageContent() {
  const { testId } = useParams();
  const location = useLocation();
  const [test, setTest] = useState(null);
  const [search, setSearch] = useState("");
  const [topics, setTopics] = useState([]);
  const [TopicFilter, setTopicFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [refreshVersion, setRefreshVersion] = useState(0);

  // State cho Phân trang
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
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
  console.log(TopicFilter)
  const exercises = [...(test?.listeningExercises ?? [])].sort((a, b) => Number(a.part) - Number(b.part));
  const filtered = useMemo(() => {
    return exercises.filter((exercise) => {
      const matchSearch = String(exercise.title ?? "")
          .toLocaleLowerCase("vi")
          .includes(search.trim().toLocaleLowerCase("vi"));

      const matchLevel =
          !TopicFilter ||
          exercise.topicName?.toUpperCase() === TopicFilter.toUpperCase();

      return matchSearch && matchLevel;
    });
  }, [exercises, search, TopicFilter]);
  // --- LOGIC PHÂN TRANG ---
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedExercises = sorting.sortRows(filtered, { questionCount: row => row.listeningQuestions?.reduce((sum, question) => sum + questionCount(question), 0) ?? 0 }).slice(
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
      if (typeof listeningAdminApi.deleteListeningExercise !== "function") {
        throw new Error("Chưa có hàm deleteListeningExercise trong listeningAdminApi.");
      }
      await listeningAdminApi.deleteListeningExercise(testId,deletingExercise.id);
      setNotice(`Đã xóa Part ${deletingExercise.part} thành công.`);
      setDeletingExercise(null);
      setLoading(true);
      setRefreshVersion((v) => v + 1);
    } catch (err) {
      setDeleteError(err.message || "Không thể xóa Part.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
      <div className="mx-auto w-full max-w-[1440px]">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Link to="/admin/listening" className="rounded-xl border border-slate-200 bg-white p-2.5 hover:bg-slate-50" aria-label="Quay lại danh sách Test">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <AdminPageTitle title={test?.title || `Listening Test #${testId}`} />
              <p className="mt-1 text-xs text-slate-500">Quản lý 4 Part, audio và câu hỏi của đề nghe</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setLoading(true); setError(""); setRefreshVersion((v) => v + 1); }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold hover:bg-slate-50">
              <RefreshCw size={14} /> Làm mới
            </button>
            {test && exercises.length < 4 && <Link
                to={`/admin/listening/${testId}/exercises/create`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4f7cf7] px-4 py-2 text-xs font-bold text-white no-underline hover:bg-[#3d68d8]"
            >
              <Plus size={16} />
              Thêm Part
            </Link>}
          </div>
        </div>

        <Toast message={notice} onClose={() => setNotice("")} />
        {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"><Toast message={error} type="error" />{error}</div>}

        <section className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-black">Danh sách Listening Exercise</h2>
            <p className="mt-1 text-xs text-slate-500">Sau khi tạo Part, chọn “Quản lý câu hỏi” để thêm câu hỏi và đáp án.</p>
          </div>
          <div className="m-4 flex flex-wrap items-center gap-3">
            <label className="relative max-w-lg min-w-[230px] flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Tìm kiếm tên đề Listening..."
                  className="min-h-10 w-full rounded-xl border border-[#e4e7ed] bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-[#4f7cf7]"
              />
            </label>
            <select
                value={TopicFilter}
                onChange={(e) => {
                  setTopicFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Lọc theo chủ đ"
                className="min-h-10 min-w-[150px] cursor-pointer rounded-xl border border-[#e4e7ed] bg-white px-3 text-xs font-semibold text-[#1b1d22] outline-none focus:border-[#4f7cf7]"
            >
              <option value="">Tất cả chủ đề</option>

              {topics.map((topic) => (
                  <option key={topic.id} value={topic.name}>
                    {topic.name}
                  </option>
              ))}
            </select>

          </div>
          {loading ? <div className="p-10 text-center text-xs text-slate-500">Đang tải Part...</div>
              : !test ? <div className="p-10 text-center text-xs text-slate-500">Không tìm thấy Listening Test #{testId}.</div>
                  : !filtered.length ? <div className="p-10 text-center text-xs text-slate-500">Chưa có Part. Bấm “Thêm Part” để bắt đầu.</div>
                      : (
                          <>
                            <div className="overflow-x-auto">
                              <table className="admin-data-table admin-table-listening-parts w-full min-w-[800px] text-left text-xs">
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
                                    <tr key={exercise.id} className="border-t border-slate-100 hover:bg-[#f7f8fb] transition-colors">
                                      <td className="px-4 py-4 font-black">Part {exercise.part}</td>
                                      <td className="px-4 py-4 font-extrabold text-[#355fc8]">{exercise.title || "—"}</td>
                                      <td className="px-4 py-4 whitespace-nowrap"><span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-600">{exercise.topicName || "Chưa phân loại"}</span></td>

                                      <td className="px-4 py-4 font-medium">{exercise.listeningQuestions ? exercise.listeningQuestions.reduce((sum, q) => sum + questionCount(q), 0) : "—"}</td>
                                      <td className="px-4 py-4 whitespace-nowrap">
                                        <AdminRowActions>
                                          <Link
                                              to={`/admin/listening/${testId}/exercises/${exercise.id}`}
                                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-600 hover:bg-blue-100 transition-colors"
                                          >
                                            Câu hỏi <ArrowUpRight size={13} />
                                          </Link>
                                          <Link
                                              to={`/admin/listening/${testId}/exercises/${exercise.id}/edit`}
                                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-600 hover:bg-amber-100 transition-colors no-underline"
                                          >
                                            <Pencil size={13} /> Sửa
                                          </Link>
                                          <button
                                              type="button"
                                              onClick={() => {setDeletingExercise(exercise)}}
                                              className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[10px] font-bold text-red-600 hover:bg-red-100 transition-colors"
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

        {/* POPUP XÁC NHẬN XÓA PART */}
        {deletingExercise && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
              <div className="w-full max-w-[400px] rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center gap-3 text-red-600 mb-4">
                  <div className="p-2 bg-red-100 rounded-full">
                    <Trash2 size={20} />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">Xóa Part?</h3>
                </div>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                  Bạn có chắc muốn xóa <strong>Part {deletingExercise.part}: {deletingExercise.title}</strong> không?
                  Việc xóa có thể ảnh hưởng đến câu hỏi và đáp án liên quan và <strong className="text-slate-700">không thể hoàn tác</strong>.
                </p>

                {deleteError && (
                    <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-600"><Toast message={deleteError} type="error" />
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
