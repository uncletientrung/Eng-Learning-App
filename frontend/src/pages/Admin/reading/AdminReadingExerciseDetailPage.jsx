import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronDown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  getReadingExercise,
  getReadingQuestions,
  deleteReadingQuestion,
} from "../../../services/readingAdminApi";
import ReadingBreadcrumb from "./ReadingBreadcrumb.jsx";
import { findPassage, rememberPassage, useEnsureReadingTest } from "./readingStore.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminConfirmDialog from "../../../components/admin/AdminConfirmDialog";
import AdminQuestionDetail from "../../../components/admin/AdminQuestionDetail";
import useUrlState, { listUrl } from "../../../components/admin/useUrlState";

const QUESTION_TYPES = [
  { value: "True-False", label: "True / False / Not Given" },
  { value: "Yes-No", label: "Yes / No / Not Given" },
  { value: "Multiple-Choice", label: "Multiple Choice" },
  { value: "Fill-in-Blank", label: "Fill in the Blank" },
];



function QuestionTypeName({ value }) {
  return (
      <span className="admin-badge">
      {QUESTION_TYPES.find((item) => item.value === value)?.label ?? value}
    </span>
  );
}

export default function AdminReadingExerciseDetailPage() {
  const { testId, exerciseId } = useParams();
  return <AdminReadingExerciseDetailPageContent key={`${testId}-${exerciseId}`} />;
}

function AdminReadingExerciseDetailPageContent() {
  const { testId, exerciseId } = useParams();
  useEnsureReadingTest(testId);
  const location = useLocation();

  const [exercise, setExercise] = useState(() => findPassage(testId, exerciseId));
  const [questions, setQuestions] = useState(() => findPassage(testId, exerciseId)?.readingQuestions ?? []);
  const [selectedId, setSelectedId] = useState(null); // Dùng cho Dialog Chi tiết
  const [deletingId, setDeletingId] = useState(null); // Dùng cho Dialog Xóa

  // State cho Phân trang
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
  const sorting = useAdminTableSort(() => { setPage(1); });
  const [search, setSearch] = useUrlState("search", "");
  const [levelFilter, setLevelFilter] = useUrlState("type", "");
  const [loading, setLoading] = useState(() => !findPassage(testId, exerciseId));
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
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
          getReadingExercise(testId, exerciseId),
          getReadingQuestions(exerciseId),
        ]);
        if (!active) return;
        setExercise(exerciseData);
        const loaded = Array.isArray(questionData) ? questionData : questionData?.items ?? [];
        setQuestions(loaded);
        rememberPassage(testId, { ...exerciseData, readingQuestions: loaded });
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
      () => [...questions].sort((a, b) => Number(a.questionNumber) - Number(b.questionNumber)),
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
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages); // Tự động lùi trang nếu xóa hết
  const paginatedQuestions = sorting.sortRows(filtered).slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
  );

  const selectedQuestion = questions.find((item) => String(item.id) === String(selectedId)) ?? null;
  const isFillBlank = selectedQuestion?.questionType === "Fill-in-Blank";

  const options = selectedQuestion?.readingQuestionOptions ?? [];
  const blankAnswers =
      selectedQuestion?.readingFillBlankAnswers ??
      selectedQuestion?.fillinBlanksAnswers ??
      selectedQuestion?.readingFillBlankAnswerDtos ??
      [];

  const handleDelete = async () => {
    if (!deletingId || isDeleting) return;
    setIsDeleting(true);
    setDeleteError("");
    setNotice("");

    try {
      await deleteReadingQuestion(exerciseId,deletingId);
      setNotice("Đã xóa câu hỏi thành công.");
      setQuestions((prev) => prev.filter((item) => item.id !== deletingId));
      setDeletingId(null);
      reload();
    } catch (err) {
      setDeleteError(err.message || "Không thể xóa câu hỏi.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
      <div>
        <ReadingBreadcrumb testId={testId} exerciseId={exerciseId} />
        <div className="mb-5.5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <AdminPageTitle title={exercise?.title || `Passage #${exerciseId}`} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={listUrl(`/admin/reading/${testId}`)} className="admin-button">
              <ArrowLeft size={15} /> Danh sách Passage
            </Link>
            <Link to={`/admin/reading/${testId}/exercises/${exerciseId}/questions/create`} className="admin-list-create">
              <Plus size={16} /> Thêm câu hỏi
            </Link>
          </div>
        </div>

        <Toast message={notice} onClose={() => setNotice("")} />
        <AdminErrorBox message={error} onRetry={() => { setLoading(true); reload(); }} />

        {exercise && (
            <details key={exercise.id} className="admin-detail-card group mb-4">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-base font-black [&::-webkit-details-marker]:hidden">
                <BookOpen size={17} className="shrink-0" />
                <span className="min-w-0 flex-1">Bài đọc · Passage {exercise.passage}</span>
                <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              {exercise.content?.trim()
                ? <div className="mt-3 max-h-96 overflow-y-auto whitespace-pre-wrap pr-3 [scrollbar-color:var(--am-line)_transparent] [scrollbar-width:thin] text-[15px] leading-7 text-slate-600">{exercise.content.trim()}</div>
                : <p className="mt-3 text-[15px] text-slate-500">Chưa có nội dung bài đọc.</p>}
            </details>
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
              <option value="">Tất cả loại câu hỏi</option>

              {QUESTION_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>

          </div>

        {(loading || !error || exercise) && <section className="admin-list-table-wrap">
          {loading && !exercise ? (
              <div className="admin-list-empty" role="status">Đang tải câu hỏi...</div>
          ) : !filtered.length ? (
              <div className="admin-list-empty">{questions.length ? "Không tìm thấy câu hỏi phù hợp." : "Chưa có câu hỏi trong Passage này."}</div>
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
                            {question.questionNumber}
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
                                  to={`/admin/reading/${testId}/exercises/${exerciseId}/questions/${question.id}/edit`}
                              >
                                <Pencil size={13} /> Sửa
                              </Link>
                              <button
                                  type="button"
                                  onClick={() => { setDeleteError(""); setDeletingId(question.id); }}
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

        {selectedQuestion && (
            <AdminQuestionDetail
                number={selectedQuestion.questionNumber}
                question={selectedQuestion}
                typeLabel={<QuestionTypeName value={selectedQuestion.questionType} />}
                blanks={isFillBlank ? [...blankAnswers].sort((a, b) => Number(a.blankNumber) - Number(b.blankNumber)).map((blank) => ({ key: blank.blankNumber, text: blank.correctAnswer, isCorrect: true })) : null}
                options={options}
                onClose={() => setSelectedId(null)}
            />
        )}

        {deletingId && (
            <AdminConfirmDialog
                title="Xóa câu hỏi?"
                message="Bạn có chắc muốn xóa câu hỏi này?"
                note="Câu hỏi sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại."
                pending={isDeleting}
                error={deleteError}
                onCancel={() => setDeletingId(null)}
                onConfirm={handleDelete}
            />
        )}
      </div>
  );
}