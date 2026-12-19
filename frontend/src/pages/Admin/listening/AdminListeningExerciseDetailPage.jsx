import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Pencil, Plus, Trash2, X, Headphones, Search } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  getListeningExercise,
  getListeningQuestions,
  deleteListeningQuestion,
} from "../../../services/listeningAdminApi.js";
import ListeningBreadcrumb from "./ListeningBreadcrumb.jsx";
import { findPart, rememberPart, useEnsureListeningTest } from "./listeningStore.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";

const QUESTION_TYPES = [
  { value: "Multiple-Choice", label: "Multiple Choice" },
  { value: "Note-Completion", label: "Note Completion" },
  { value: "Note-Completion-Part-4", label: "Note Completion Part 4" },
];
const TYPE = ["Multiple-Choice", "Note-Completion", "Note-Completion-Part-4"];


const isNoteType = type => ["Note-Completion", "Note-Completion-Part-4"].includes(type);
const noteAnswers = q => [q?.listeningFillBlankAnswers, q?.listeningNoteCompletionAnswers, q?.noteCompletionAnswers, q?.listeningNoteCompletionAnswerDtos, q?.listeningFillBlankAnswerDtos, q?.fillinBlanksAnswers].find(items => Array.isArray(items) && items.length > 0) ?? [];
const noteCount = q => Math.max(1, noteAnswers(q).length, new Set([...String(q?.questionText ?? "").matchAll(/\[(\d+)\]/g)].map(m => Number(m[1]))).size);

function questionNumberLabel(q) {
  const count = isNoteType(q.questionType) ? noteCount(q) : 1;
  return count > 1
      ? `${q.questionNumber}–${Number(q.questionNumber) + count - 1}` : q.questionNumber;
}

function QuestionTypeName({ value }) {
  return (
      <span className="admin-badge">
      {QUESTION_TYPES.find((item) => item.value === value)?.label ?? value}
    </span>
  );
}

export default function AdminListeningExerciseDetailPage() {
  const { testId, exerciseId } = useParams();
  return <AdminListeningExerciseDetailPageContent key={`${testId}-${exerciseId}`} />;
}

function AdminListeningExerciseDetailPageContent() {
  const { testId, exerciseId } = useParams();
  useEnsureListeningTest(testId);
  const location = useLocation();

  const [exercise, setExercise] = useState(() => findPart(testId, exerciseId));
  const [questions, setQuestions] = useState(() => findPart(testId, exerciseId)?.listeningQuestions ?? []);
  const [selectedId, setSelectedId] = useState(null); // Dùng cho Dialog Chi tiết
  const [deletingId, setDeletingId] = useState(null); // Dùng cho Dialog Xóa
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  // State cho Phân trang
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const sorting = useAdminTableSort(() => { setPage(1); });

  const [loading, setLoading] = useState(() => !findPart(testId, exerciseId));
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice ?? "");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const reload = () => setRefreshVersion((value) => value + 1);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setError("");
      try {
        const [exerciseData, questionData] = await Promise.all([
          getListeningExercise(testId, exerciseId),
          getListeningQuestions(exerciseId),
        ]);
        if (!active) return;
        setExercise(exerciseData);
        const loaded = Array.isArray(questionData) ? questionData : questionData?.items ?? [];
        setQuestions(loaded);
        rememberPart(testId, { ...exerciseData, listeningQuestions: loaded });
      } catch (err) {
        if (active) setError(err.message || "Không tải được dữ liệu.");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => { active = false; };
  }, [testId, exerciseId, refreshVersion]);

  const orderedQuestions = useMemo(
      () => [...questions].sort(
          (a, b) => Number(a.questionNumber) - Number(b.questionNumber)
      ),
      [questions]
  );

  const filtered = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("vi");

    return orderedQuestions.filter((question) => {
      const matchSearch =
          String(question.questionNumber ?? "")
              .toLocaleLowerCase("vi")
              .includes(keyword) ||
          String(question.questionText ?? "")
              .toLocaleLowerCase("vi")
              .includes(keyword);

      const matchLevel =
          !levelFilter ||
          question.questionType === levelFilter;

      return matchSearch && matchLevel;
    });
  }, [orderedQuestions, search, levelFilter]);

// --- LOGIC PHÂN TRANG ---
  const totalPages = Math.max(
      1,
      Math.ceil(filtered.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedQuestions = sorting.sortRows(filtered).slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
  );

  const selectedQuestion = questions.find((item) => String(item.id) === String(selectedId)) ?? null;
  const isNoteCompletion = isNoteType(selectedQuestion?.questionType);

  const options = selectedQuestion?.listeningQuestionOptions ?? [];
  const blankAnswers = noteAnswers(selectedQuestion);

  const handleDelete = async () => {
    if (!deletingId || isDeleting) return;
    setIsDeleting(true);
    setError("");
    setNotice("");

    try {
      await deleteListeningQuestion(exerciseId, deletingId);
      setNotice("Đã xóa câu hỏi thành công.");
      setQuestions((prev) => prev.filter((item) => item.id !== deletingId));
      setDeletingId(null);
      reload();
    } catch (err) {
      setError(err.message || "Không thể xóa câu hỏi.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
      <div>
        <ListeningBreadcrumb testId={testId} exerciseId={exerciseId} />
        <div className="mb-5.5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <AdminPageTitle title={exercise?.title || `Listening Exercise #${exerciseId}`} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/admin/listening/${testId}`} className="admin-button">
              <ArrowLeft size={15} /> Danh sách Part
            </Link>
            {exercise && <Link to={`/admin/listening/${testId}/exercises/${exerciseId}/questions/create`} className="admin-list-create">
              <Plus size={16} /> Thêm câu hỏi
            </Link>}
          </div>
        </div>

        <Toast message={notice} onClose={() => setNotice("")} />
        {error && (
            <div role="alert" className="mb-4 whitespace-pre-wrap rounded-xl border border-red-200 bg-red-50 p-3 text-[15px] text-red-700"><Toast message={error} type="error" />
              {error}
            </div>
        )}

        {exercise && (
            <section className="admin-detail-card mb-4">
              <div className="mb-3 flex items-center gap-2 text-base font-black"><Headphones size={17} /> Audio · Part {exercise.part}</div>
              {exercise.audioUrl ? <audio key={exercise.audioUrl} controls preload="metadata" src={exercise.audioUrl} className="w-full max-w-xl" /> : <p className="text-[15px] text-slate-500">Chưa có audio.</p>}
              {exercise.transcript && <details className="mt-3 text-[15px] text-slate-600"><summary className="cursor-pointer font-bold">Xem transcript</summary><p className="mt-2 whitespace-pre-wrap leading-6">{exercise.transcript}</p></details>}
            </section>
        )}
        <h2 className="admin-section-title">Danh sách câu hỏi ({filtered.length})</h2>
        <div className="admin-list-filters">
            <label>
              <Search size={16} />
              <input
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Tìm số câu hoặc nội dung câu hỏi..."
                  aria-label="Tìm kiếm câu hỏi"
              />
            </label>
            <select
                value={levelFilter}
                onChange={(e) => {
                  setLevelFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Lọc theo loại câu hỏi"
            >
              <option value="">Tất cả loại câu hỏi </option>

              {TYPE.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
              ))}
            </select>

          </div>

        <section className="admin-list-table-wrap">
          

          {loading ? (
              <div className="admin-list-empty">Đang tải câu hỏi...</div>
          ) : !filtered.length ? (
              <div className="admin-list-empty">Chưa có câu hỏi trong Part này.</div>
          ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="admin-data-table">
                    <colgroup>
                      <col style={{ width: "8%" }} />
                      <col style={{ width: "7%" }} />
                      <col style={{ width: "36%" }} />
                      <col style={{ width: "20%" }} />
                      <col style={{ width: "29%" }} />
                    </colgroup>
                    <thead>
                    <tr>
                      <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                      <AdminSortHeader column="questionNumber" {...sorting}>Câu</AdminSortHeader>
                      <AdminSortHeader column="questionText" {...sorting}>Nội dung</AdminSortHeader>
                      <th scope="col">Loại</th>
                      <th scope="col">Thao tác</th>
                    </tr>
                    </thead>
                    <tbody>
                    {/* Render mảng đã phân trang: paginatedQuestions */}
                    {paginatedQuestions.map((question) => (
                        <tr key={question.id}>
                          <td>#{question.id}</td>
                          <td className="font-extrabold">
                            {questionNumberLabel(question)}
                          </td>
                          <td>
                            <div className="line-clamp-3 whitespace-pre-line">{question.questionText}</div>
                            {question.explanation && (
                                <span className="admin-list-sub line-clamp-1">Giải thích: {question.explanation}</span>
                            )}
                          </td>
                          <td><QuestionTypeName value={question.questionType} /></td>
                          <td>
                            <AdminRowActions>
                              <button
                                  type="button"
                                  onClick={() => setSelectedId(question.id)}
                              >
                                Xem chi tiết <ArrowUpRight size={14} />
                              </button>
                              <Link
                                  to={`/admin/listening/${testId}/exercises/${exerciseId}/questions/${question.id}/edit`}
                              >
                                <Pencil size={13} /> Sửa
                              </Link>
                              <button
                                  type="button"
                                  onClick={() => setDeletingId(question.id)}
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

        {/* DIALOG XEM CHI TIẾT (READ-ONLY) */}
        {selectedQuestion && (
            <div
                className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
                onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedId(null); }}
            >
              <div
                  role="dialog"
                  aria-modal="true"
                  className="admin-dialog is-split flex max-h-[85vh] w-full max-w-[520px] flex-col overflow-hidden"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center rounded bg-[#4f7cf7]/10 px-1.5 py-0.5 text-[13px] font-black uppercase tracking-wide text-[#4f7cf7]">
                    Câu {questionNumberLabel(selectedQuestion)}
                  </span>
                    </div>
                    <h2 className="text-base font-black text-slate-900">Chi tiết câu hỏi</h2>
                  </div>
                  <button onClick={() => setSelectedId(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                    <X size={18} />
                  </button>
                </div>

                {/* Body (Read Only) */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                  {/* Khối thông tin câu hỏi */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
                    <div className="flex items-start">
                      <span className="w-24 shrink-0 text-[15px] font-bold text-slate-500">ID (STT)</span>
                      <span className="text-[15px] font-black text-slate-900">#{selectedQuestion.id}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="w-24 shrink-0 text-[15px] font-bold text-slate-500">Câu số</span>
                      <span className="text-[15px] font-black text-slate-900">{questionNumberLabel(selectedQuestion)}</span>
                    </div>
                    <div className="flex items-start">
                      <span className="w-24 shrink-0 text-[15px] font-bold text-slate-500">Loại</span>
                      <span className="text-[15px] text-slate-900"><QuestionTypeName value={selectedQuestion.questionType} /></span>
                    </div>
                    <div className="flex items-start pt-1 border-t border-slate-200/60 mt-1">
                      <span className="w-24 shrink-0 text-[15px] font-bold text-slate-500 mt-0.5">Nội dung</span>
                      <span className="text-[15px] text-slate-800 whitespace-pre-line leading-relaxed">{selectedQuestion.questionText}</span>
                    </div>
                  </div>

                  {/* Answers / Options */}
                  <div>
                    <h3 className="text-[14px] font-black uppercase tracking-wider text-slate-500 mb-2">
                      {isNoteCompletion ? "Đáp án Note Completion" : "Lựa chọn đáp án"}
                    </h3>

                    {isNoteCompletion ? (
                        blankAnswers.length ? (
                            <div className="space-y-2">
                              {[...blankAnswers].sort((a, b) => Number(a.blankNumber) - Number(b.blankNumber)).map((blank, index) => (
                                  <div key={blank.id ?? index} className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-emerald-100 text-[14px] font-black text-emerald-700">
                            {Number(selectedQuestion.questionNumber) + Number(blank.blankNumber) - 1}
                          </span>
                                    <p className="text-base font-semibold text-slate-800">{blank.correctAnswer}</p>
                                  </div>
                              ))}
                            </div>
                        ) : (
                            <p className="text-[15px] text-slate-500 italic">Chưa có đáp án.</p>
                        )
                    ) : options.length ? (
                        <div className="space-y-2">
                          {[...options].sort((a, b) => String(a.optionKey).localeCompare(String(b.optionKey))).map((option, index) => (
                              <div
                                  key={option.id ?? index}
                                  className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 ${
                                      option.isCorrect ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white"
                                  }`}
                              >
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-[14px] font-black ${
                            option.isCorrect ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-600"
                        }`}>
                          {option.optionKey}
                        </span>
                                <p className="flex-1 text-base text-slate-800 mt-0.5">{option.optionText}</p>
                                {option.isCorrect && <Check size={16} className="text-emerald-600 shrink-0 mt-0.5" />}
                              </div>
                          ))}
                        </div>
                    ) : (
                        <p className="text-[15px] text-slate-500 italic">Chưa có lựa chọn.</p>
                    )}
                  </div>

                  {/* Explanation */}
                  <div>
                    <h3 className="text-[14px] font-black uppercase tracking-wider text-slate-500 mb-2">Giải thích</h3>
                    {selectedQuestion.explanation ? (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-base text-slate-800 whitespace-pre-line leading-relaxed">
                          {selectedQuestion.explanation}
                        </div>
                    ) : (
                        <p className="text-[15px] text-slate-500 italic">Không có giải thích cho câu hỏi này.</p>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 flex justify-end">
                  <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="admin-button"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
        )}

        {/* DIALOG XÁC NHẬN XÓA */}
        {deletingId && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
              <div className="admin-dialog w-full max-w-[400px]">
                <div className="flex items-center gap-3 text-red-600 mb-4">
                  <div className="p-2 bg-red-100 rounded-full">
                    <Trash2 size={20} />
                  </div>
                  <h3 className="text-lg font-black text-slate-900">Xóa câu hỏi?</h3>
                </div>
                <p className="text-base text-slate-500 mb-6 leading-relaxed">
                  Bạn có chắc chắn muốn xóa câu hỏi này không? Câu hỏi sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                      type="button"
                      onClick={() => setDeletingId(null)}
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