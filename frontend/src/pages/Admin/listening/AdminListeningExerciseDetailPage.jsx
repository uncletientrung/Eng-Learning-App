import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Pencil, Plus, Trash2, Headphones, Search } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  getListeningExercise,
  getListeningQuestions,
  deleteListeningQuestion,
} from "../../../services/listeningAdminApi.js";
import ListeningBreadcrumb from "./ListeningBreadcrumb.jsx";
import { findPart, rememberPart, useEnsureListeningTest } from "./listeningStore.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminConfirmDialog from "../../../components/admin/AdminConfirmDialog";
import AdminQuestionDetail from "../../../components/admin/AdminQuestionDetail";
import useUrlState, { listUrl } from "../../../components/admin/useUrlState";

const QUESTION_TYPES = [
  { value: "Multiple-Choice", label: "Multiple Choice" },
  { value: "Note-Completion", label: "Note Completion" },
];


const isNoteType = type => type === "Note-Completion";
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
  const [search, setSearch] = useUrlState("search", "");
  const [levelFilter, setLevelFilter] = useUrlState("type", "");
  // State cho Phân trang
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
  const sorting = useAdminTableSort(() => { setPage(1); });

  const [loading, setLoading] = useState(() => !findPart(testId, exerciseId));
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
    setDeleteError("");
    setNotice("");

    try {
      await deleteListeningQuestion(exerciseId, deletingId);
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
        <ListeningBreadcrumb testId={testId} exerciseId={exerciseId} />
        <div className="mb-5.5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <AdminPageTitle title={exercise?.title || `Listening Exercise #${exerciseId}`} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={listUrl(`/admin/listening/${testId}`)} className="admin-button">
              <ArrowLeft size={15} /> Danh sách Part
            </Link>
            {exercise && <Link to={`/admin/listening/${testId}/exercises/${exerciseId}/questions/create`} className="admin-list-create">
              <Plus size={16} /> Thêm câu hỏi
            </Link>}
          </div>
        </div>

        <Toast message={notice} onClose={() => setNotice("")} />
        <AdminErrorBox message={error} onRetry={() => { setLoading(true); reload(); }} />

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
              <div className="admin-list-empty">{questions.length ? "Không tìm thấy câu hỏi phù hợp." : "Chưa có câu hỏi trong Part này."}</div>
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
                number={questionNumberLabel(selectedQuestion)}
                question={selectedQuestion}
                typeLabel={<QuestionTypeName value={selectedQuestion.questionType} />}
                blanks={isNoteCompletion ? [...blankAnswers].sort((a, b) => Number(a.blankNumber) - Number(b.blankNumber)).map((blank) => ({ key: Number(selectedQuestion.questionNumber) + Number(blank.blankNumber) - 1, text: blank.correctAnswer, isCorrect: true })) : null}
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