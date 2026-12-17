import Toast from "../../ui/Toast";
import AdminSortHeader from "../AdminSortHeader";
import useAdminTableSort from "../useAdminTableSort";
import AdminPagination from "../AdminPagination";
import AdminRowActions from "../AdminRowActions";
import {useEffect, useMemo, useState} from "react";
import { ArrowUpRight, CheckCircle2, ClipboardList, RefreshCw, Search, X, XCircle } from "lucide-react";
import AdminPageTitle from "../AdminPageTitle";
import { getAdminExamSubmission, getAdminExamSubmissions } from "../../../services/adminExamSubmissionApi.js";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });
const smallButton = "admin-button";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

function formatDuration(attempt) {
  const start = Date.parse(attempt.startedAt);
  const end = Date.parse(attempt.completedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return "—";
  const seconds = Math.floor((end - start) / 1000);
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
}

function formatAnswer(value) {
  if (value == null || value === "") return "Chưa trả lời";
  if (Array.isArray(value)) return value.length ? value.map(formatAnswer).join(" · ") : "Chưa trả lời";
  if (typeof value === "string" && value.trim().startsWith("[")) {
    try { const parsed = JSON.parse(value); if (Array.isArray(parsed)) return formatAnswer(parsed); } catch { /* Keep original text. */ }
  }
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

function ResultDialog({ title, module, attemptId, onClose }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getAdminExamSubmission(module, attemptId, controller.signal)
      .then(data => { if (!controller.signal.aborted) setDetail(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [module, attemptId, retry]);

  useEffect(() => {
    const handler = event => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const answers = detail?.answers ?? detail?.userReadingAnswers ?? detail?.userListeningAnswers ?? [];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="exam-submission-title" className="admin-dialog is-split flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-4 border-b border-[#e4e7ed] px-6 py-4">
          <div>
            <h2 id="exam-submission-title" className="text-base font-black text-[#1b1d22]">Chi tiết bài nộp {title} #{attemptId}</h2>
            <p className="mt-1 text-[15px] text-[#6b7080]">Kết quả và đáp án đã lưu của người học.</p>
          </div>
          <button type="button" autoFocus aria-label="Đóng" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
        </header>
        <div className="overflow-y-auto p-6">
          {loading ? <p role="status" className="py-10 text-center text-[15px] text-slate-500">Đang tải chi tiết...</p> : error ? (
            <div role="alert" className="rounded-xl bg-red-50 p-4 text-base text-red-700"><Toast message={error} type="error" />{error}<button type="button" className={`${smallButton} ml-3`} onClick={() => { setLoading(true); setError(""); setDetail(null); setRetry(v => v + 1); }}>Thử lại</button></div>
          ) : detail && (
            <>
              <div className="mb-5 grid grid-cols-2 gap-3 text-[15px] sm:grid-cols-4">
                {[["Người dùng", detail.userName || detail.email || `#${detail.userId ?? "—"}`], ["Đề thi", detail.testTitle || `#${detail.testId ?? "—"}`], ["Số câu đúng", `${detail.correctAnswersNum ?? "—"}/${detail.totalQuestions ?? "—"}`], ["Thời gian", formatDuration(detail)]].map(([label, value]) => (
                  <div key={label} className="min-w-0 rounded-xl border border-[#e4e7ed] bg-[#f7f8fb] p-3"><p className="text-[#6b7080]">{label}</p><p className="mt-1 break-words font-extrabold text-[#1b1d22]">{value}</p></div>
                ))}
              </div>
              <p className="mb-4 text-[15px] text-slate-500">Ngày nộp: {formatDate(detail.completedAt)} · Điểm: {detail.score ?? "—"}</p>
              <div className="overflow-x-auto rounded-xl border border-[#e4e7ed]">
                <table className="admin-data-table is-compact w-full">
                  <thead>
                  <tr>
                    <th className="w-[45%]">Câu hỏi</th>
                    <th className="w-[20%] whitespace-nowrap">Đáp án đã chọn</th>
                    <th className="w-[20%] whitespace-nowrap">Đáp án đúng</th>
                    <th className="w-[15%] min-w-[96px] whitespace-nowrap">Kết quả</th>
                  </tr>
                  </thead>
                  <tbody>
                    {Array.isArray(answers) && answers.length ? answers.map((answer, i) => (
                      <tr key={answer.id ?? `${answer.questionId}-${i}`}>
                        <td><span className="font-bold">{answer.questionNumber != null ? `Câu ${answer.questionNumber}` : `ID #${answer.questionId ?? "—"}`}</span>{answer.questionText && <p className="mt-1 whitespace-pre-wrap break-words text-slate-500">{answer.questionText}</p>}</td>
                        <td className="whitespace-pre-wrap break-words">{formatAnswer(answer.userAnswer)}</td>
                        <td className="whitespace-pre-wrap break-words">{answer.correctAnswer == null ? "—" : formatAnswer(answer.correctAnswer)}</td>
                        <td>{answer.isCorrect === true ? <span className="inline-flex items-center gap-1 font-bold text-emerald-700"><CheckCircle2 size={14}/> Đúng</span> : answer.isCorrect === false ? <span className="inline-flex items-center gap-1 font-bold text-red-600"><XCircle size={14}/> Sai</span> : "—"}</td>
                      </tr>
                    )) : <tr><td colSpan={4}>Không có đáp án được trả về.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <footer className="flex justify-end border-t border-[#e4e7ed] px-6 py-3"><button type="button" className={smallButton} onClick={onClose}>Đóng</button></footer>
      </section>
    </div>
  );
}

export default function AdminExamSubmissionsPage({ module }) {
  return <ExamSubmissionsContent key={module} module={module} />;
}

function ExamSubmissionsContent({ module }) {
  const title = module === "reading" ? "Reading" : "Listening";
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const sorting = useAdminTableSort(() => setPage(1));
  const [search, setSearch] = useState("");
  const [testId, setTestId] = useState("");
  const [filters, setFilters] = useState({ search: "", testId: "" });
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();


    getAdminExamSubmissions(module, controller.signal)
        .then(result => {
          if (!controller.signal.aborted) {
            setData(Array.isArray(result) ? result : []);
          }
        })
        .catch(err => {
          if (!controller.signal.aborted) {
            setError(err.message);
            setData([]);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });

    return () => controller.abort();
  }, [module, refresh]);

  const filtered = useMemo(() => {
    const keyword = filters.search.toLocaleLowerCase("vi");

    return data.filter(attempt => {
      const matchSearch = [
        attempt.userName,
        attempt.email,
        attempt.testTitle
      ].some(value =>
          String(value ?? "")
              .toLocaleLowerCase("vi")
              .includes(keyword)
      );

      const matchTest =
          !filters.testId ||
          String(attempt.testId) === filters.testId;

      return matchSearch && matchTest;
    });
  }, [data, filters]);

  const total = filtered.length;

  const pageCount = Math.max(
      1,
      Math.ceil(total / pageSize)
  );

  const currentPage = Math.min(page, pageCount);

  const rows = sorting.sortRows(filtered, { duration: row => Date.parse(row.completedAt) - Date.parse(row.startedAt) }).slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
  );
  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setFilters({ search: search.trim(), testId: testId.trim() });
  }

  function clearFilters() {
    setSearch(""); setTestId(""); setPage(1); setFilters({ search: "", testId: "" });
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><AdminPageTitle title={`Quản lý bài nộp ${title}`} /><p className="mt-1 text-[15px] text-[#6b7080]">Tra cứu kết quả, thời gian và đáp án của người học.</p></div>
        <button type="button" onClick={() => { setLoading(true); setError(""); setRefresh(v => v + 1); }} disabled={loading} className={smallButton}><RefreshCw size={15} className={loading ? "animate-spin" : ""}/> Làm mới</button>
      </div>
      <form onSubmit={applyFilters} className="admin-list-filters">
        <label>
          <Search size={16} />
          <input value={search} onChange={e => setSearch(e.target.value)} aria-label="Tìm bài nộp" placeholder="Tìm tên, email hoặc tên đề..." />
        </label>
        <input type="number" min="1" step="1" value={testId} onChange={e => setTestId(e.target.value)} aria-label="ID đề thi" placeholder="ID đề thi" className="w-40" />
        <button type="submit" className="admin-button is-primary"><Search size={14}/> Lọc</button>
        <button type="button" onClick={clearFilters} className={smallButton}>Bỏ lọc</button>
      </form>
      <section className="admin-list-table-wrap">
        {loading ? <div role="status" className="admin-list-empty">Đang tải bài nộp {title}...</div> : error ? (
          <div role="alert" className="p-6 text-center text-[15px] text-red-700"><Toast message={error} type="error" /><p>{error}</p><button type="button" onClick={() => { setLoading(true); setError(""); setRefresh(v => v + 1); }} className={`${smallButton} mt-3`}>Thử lại</button></div>
        ) : !rows.length ? (
          <div className="admin-list-empty"><ClipboardList size={28} className="mb-3 text-slate-400"/><strong className="mb-1 text-[#1b1d22]">Không tìm thấy bài nộp {title}</strong>Thử đổi bộ lọc hoặc kiểm tra lại dữ liệu.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "5%" }} />
                  <col style={{ width: "17%" }} />
                  <col style={{ width: "24%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "12%" }} />
                </colgroup>
              <thead>
                <tr>
                  <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                  <AdminSortHeader column="userName" {...sorting}>Người dùng</AdminSortHeader>
                  <th scope="col">Tên đề</th>
                  <AdminSortHeader column="correctAnswersNum" {...sorting}>Số câu đúng</AdminSortHeader>
                  <AdminSortHeader column="score" {...sorting}>Điểm</AdminSortHeader>
                  <AdminSortHeader column="duration" {...sorting}>Thời gian</AdminSortHeader>
                  <AdminSortHeader column="completedAt" {...sorting}>Ngày nộp</AdminSortHeader>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((attempt) => (
                  <tr key={attempt.id}>
                    <td className="admin-list-id">#{attempt.id}</td>
                    <td><p className="admin-list-strong">{attempt.userName || `User #${attempt.userId ?? "—"}`}</p>{attempt.email && <p className="admin-list-sub">{attempt.email}</p>}</td>
                    <td className="admin-list-title break-words">{attempt.testTitle || `Đề #${attempt.testId ?? "—"}`}</td>
                    <td><span className="admin-badge">{attempt.correctAnswersNum ?? "—"}/{attempt.totalQuestions ?? "—"}</span></td>
                    <td className="font-extrabold">{attempt.score ?? "—"}</td>
                    <td>{formatDuration(attempt)}</td>
                    <td>{formatDate(attempt.completedAt)}</td>
                    <td><AdminRowActions><button type="button" onClick={() => setSelectedId(attempt.id)}>Xem chi tiết <ArrowUpRight size={13}/></button></AdminRowActions></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!error && (
            <AdminPagination page={currentPage} pageSize={pageSize} totalCount={total} disabled={loading} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
        )}
      </section>
      {selectedId != null && <ResultDialog key={`${module}-${selectedId}`} title={title} module={module} attemptId={selectedId} onClose={() => setSelectedId(null)} />}
    </div>
  );
}
