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
const control = "min-h-10 rounded-xl border border-[#e4e7ed] bg-white px-3 text-xs text-[#1b1d22] outline-none focus:border-[#4f7cf7]";
const smallButton = "inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e4e7ed] bg-white px-3 py-2 text-xs font-bold text-[#1b1d22] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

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
      <section role="dialog" aria-modal="true" aria-labelledby="exam-submission-title" className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between gap-4 border-b border-[#e4e7ed] px-6 py-4">
          <div>
            <h2 id="exam-submission-title" className="text-base font-black text-[#1b1d22]">Chi tiết bài nộp {title} #{attemptId}</h2>
            <p className="mt-1 text-xs text-[#6b7080]">Kết quả và đáp án đã lưu của người học.</p>
          </div>
          <button type="button" autoFocus aria-label="Đóng" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
        </header>
        <div className="overflow-y-auto p-6">
          {loading ? <p role="status" className="py-10 text-center text-xs text-slate-500">Đang tải chi tiết...</p> : error ? (
            <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700"><Toast message={error} type="error" />{error}<button type="button" className={`${smallButton} ml-3`} onClick={() => { setLoading(true); setError(""); setDetail(null); setRetry(v => v + 1); }}>Thử lại</button></div>
          ) : detail && (
            <>
              <div className="mb-5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                {[["Người dùng", detail.userName || detail.email || `#${detail.userId ?? "—"}`], ["Đề thi", detail.testTitle || `#${detail.testId ?? "—"}`], ["Số câu đúng", `${detail.correctAnswersNum ?? "—"}/${detail.totalQuestions ?? "—"}`], ["Thời gian", formatDuration(detail)]].map(([label, value]) => (
                  <div key={label} className="min-w-0 rounded-xl border border-[#e4e7ed] bg-[#f7f8fb] p-3"><p className="text-[#6b7080]">{label}</p><p className="mt-1 break-words font-extrabold text-[#1b1d22]">{value}</p></div>
                ))}
              </div>
              <p className="mb-4 text-xs text-slate-500">Ngày nộp: {formatDate(detail.completedAt)} · Điểm: {detail.score ?? "—"}</p>
              <div className="overflow-x-auto rounded-xl border border-[#e4e7ed]">
                <table className="w-full min-w-[550px] border-collapse text-left text-xs">
                  <thead className="bg-[#f1f3f7] text-[#6b7080]"><tr>{["Câu hỏi", "Đáp án đã chọn", "Đáp án đúng", "Kết quả"].map(x => <th key={x} className="px-4 py-3 font-black">{x}</th>)}</tr></thead>
                  <tbody>
                    {Array.isArray(answers) && answers.length ? answers.map((answer, i) => (
                      <tr key={answer.id ?? `${answer.questionId}-${i}`} className="border-t border-[#e4e7ed] align-top">
                        <td className="max-w-[260px] px-4 py-3"><span className="font-bold">{answer.questionNumber != null ? `Câu ${answer.questionNumber}` : `ID #${answer.questionId ?? "—"}`}</span>{answer.questionText && <p className="mt-1 whitespace-pre-wrap break-words text-slate-500">{answer.questionText}</p>}</td>
                        <td className="max-w-[220px] whitespace-pre-wrap break-words px-4 py-3">{formatAnswer(answer.userAnswer)}</td>
                        <td className="max-w-[220px] whitespace-pre-wrap break-words px-4 py-3">{answer.correctAnswer == null ? "—" : formatAnswer(answer.correctAnswer)}</td>
                        <td className="px-4 py-3">{answer.isCorrect === true ? <span className="inline-flex items-center gap-1 font-bold text-emerald-700"><CheckCircle2 size={14}/> Đúng</span> : answer.isCorrect === false ? <span className="inline-flex items-center gap-1 font-bold text-red-600"><XCircle size={14}/> Sai</span> : "—"}</td>
                      </tr>
                    )) : <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Không có đáp án được trả về.</td></tr>}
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
    <div className="mx-auto w-full max-w-[1440px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><AdminPageTitle title={`Quản lý bài nộp ${title}`} /><p className="mt-1 text-xs text-[#6b7080]">Tra cứu kết quả, thời gian và đáp án của người học.</p></div>
        <button type="button" onClick={() => { setLoading(true); setError(""); setRefresh(v => v + 1); }} disabled={loading} className={smallButton}><RefreshCw size={15} className={loading ? "animate-spin" : ""}/> Làm mới</button>
      </div>
      <form onSubmit={applyFilters} className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[230px] max-w-lg flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} aria-label="Tìm bài nộp" placeholder="Tìm tên, email hoặc tên đề..." className={`${control} w-full pl-10`} />
        </label>
        <input type="number" min="1" step="1" value={testId} onChange={e => setTestId(e.target.value)} aria-label="ID đề thi" placeholder="ID đề thi" className={`${control} w-32`} />
        <button type="submit" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#4f7cf7] px-4 text-xs font-extrabold text-white hover:bg-[#3d68d8]"><Search size={14}/> Lọc</button>
        <button type="button" onClick={clearFilters} className={smallButton}>Bỏ lọc</button>
      </form>
      <section className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
        {loading ? <div role="status" className="px-4 py-12 text-center text-xs text-slate-500">Đang tải bài nộp {title}...</div> : error ? (
          <div role="alert" className="p-6 text-center text-xs text-red-700"><Toast message={error} type="error" /><p>{error}</p><button type="button" onClick={() => { setLoading(true); setError(""); setRefresh(v => v + 1); }} className={`${smallButton} mt-3`}>Thử lại</button></div>
        ) : !rows.length ? (
          <div className="flex flex-col items-center px-4 py-12 text-xs text-[#6b7080]"><ClipboardList size={28} className="mb-3 text-slate-400"/><strong className="mb-1 text-[#1b1d22]">Không tìm thấy bài nộp {title}</strong>Thử đổi bộ lọc hoặc kiểm tra lại dữ liệu.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-data-table admin-table-exam-submissions w-full min-w-[920px] border-collapse text-left text-xs">
                <colgroup>
                  <col style={{ width: "4%" }} />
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
                  <th scope="col">STT</th>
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
                {rows.map((attempt, index) => (
                  <tr key={attempt.id} className="border-b border-[#e4e7ed] last:border-b-0 hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500">{(currentPage - 1) * pageSize + index + 1}</td>
                    <td className="px-4 py-3 text-slate-500">#{attempt.id}</td>
                    <td className="px-4 py-3"><p className="font-bold text-[#1b1d22]">{attempt.userName || `User #${attempt.userId ?? "—"}`}</p>{attempt.email && <p className="mt-1 text-[10px] text-slate-500">{attempt.email}</p>}</td>
                    <td className="max-w-[220px] break-words px-4 py-3 font-extrabold text-[#355fc8]">{attempt.testTitle || `Đề #${attempt.testId ?? "—"}`}</td>
                    <td className="px-4 py-3"><span className="admin-badge inline-flex rounded-md bg-emerald-50 px-2 py-1 font-bold text-emerald-700">{attempt.correctAnswersNum ?? "—"}/{attempt.totalQuestions ?? "—"}</span></td>
                    <td className="px-4 py-3 font-bold">{attempt.score ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDuration(attempt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(attempt.completedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3"><AdminRowActions><button type="button" onClick={() => setSelectedId(attempt.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-600 hover:bg-blue-100">Xem chi tiết <ArrowUpRight size={13}/></button></AdminRowActions></td>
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
