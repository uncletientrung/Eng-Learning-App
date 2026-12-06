import { useEffect, useState } from "react";
import { ArrowUpRight, Pencil, RefreshCw, Search, Trash2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  deleteAdminSpeakingSubmission,
  getAdminSpeakingSubmissions,
} from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";

const typeNames = { INTRODUCTION_INTERVIEW: "Part 1", TOPIC: "Part 2", TOPIC_DISCUSS: "Part 3" };
const statusNames = { IN_PROGRESS: "Đang làm dở", SUBMITTED: "Đã nộp", GRADING: "Đang chấm", GRADING_FAILED: "Chấm lỗi", GRADED: "Đã hoàn thành" };

function StatusBadge({ status }) {
  const colors = status === "GRADED"
    ? "bg-[#e7f7ee] text-[#188452]"
    : "bg-[#fff3d8] text-[#a76a00]";
  return <span className={`
    inline-flex min-h-[23px] items-center whitespace-nowrap rounded-full px-2
    py-[3px] text-[9px] font-black ${colors}
  `}>{statusNames[status] || status}</span>;
}

export default function AdminSpeakingSubmissionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const exerciseId = searchParams.get("exerciseId") || "";
  const [data, setData] = useState(null);
  const [topics, setTopics] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    topicId: "",
    speakingType: "",
    minimumScore: "",
    maximumScore: "",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;
    getTopicByModule("SPEAKING")
      .then((result) => { if (active) setTopics(Array.isArray(result) ? result : []); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getAdminSpeakingSubmissions({ ...filters, exerciseId, page, pageSize: 10 })
      .then((result) => { if (active) setData(result); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, exerciseId, page, refresh]);

  function changeFilter(field, value) {
    setLoading(true);
    setError("");
    setPage(1);
    setFilters((current) => ({ ...current, [field]: value }));
  }
  async function deleteSubmission(item) {
    if (!window.confirm(
      `Xóa bài nộp #${item.attemptId} của ${item.userName}? Thao tác này sẽ xóa cả kết quả chấm và file ghi âm, không thể hoàn tác.`,
    )) return;

    setDeletingId(item.attemptId);
    setError("");
    try {
      await deleteAdminSpeakingSubmission(item.attemptId);
      setLoading(true);
      if (data?.items.length === 1 && page > 1)
        setPage((currentPage) => currentPage - 1);
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDeletingId(null);
    }
  }
  const controlClass = [
    "min-h-10 min-w-0 w-full rounded-[10px] border border-[#e4e7ed] bg-white px-[11px] py-[9px] text-xs text-[#1b1d22] placeholder:text-[#9aa0ad]",
    "focus-visible:outline-2 focus-visible:outline-offset-2",
    "focus-visible:outline-[#4f7cf7]",
  ].join(" ");
  const pageCount = Math.max(1, Math.ceil((data?.totalCount || 0) / (data?.pageSize || 10)));

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <header className="mb-5">
        <AdminPageTitle title="Bài nộp Speaking" />
        {exerciseId && <button type="button" className="mt-2 rounded-lg border bg-white px-3 py-2 text-xs font-bold" onClick={() => {
          const next = new URLSearchParams(searchParams);
          next.delete("exerciseId");
          setLoading(true);
          setError("");
          setPage(1);
          setSearchParams(next, { replace: true });
        }}>Hiển thị tất cả bài nộp (đang lọc đề #{exerciseId})</button>}
      </header>
      {error && <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert"><p>{error}</p><button className="rounded-lg border bg-white px-3 py-2 text-xs font-bold" type="button" onClick={() => setRefresh((value) => value + 1)}><RefreshCw size={14} /> Thử lại</button></div>}
      <div className="
        mb-[14px] grid grid-cols-2 items-end gap-2 min-[761px]:grid-cols-4
        min-[1101px]:grid-cols-[minmax(170px,1.8fr)_repeat(3,minmax(125px,1fr))]
      ">
        <label className="relative min-w-0 [&_input]:pl-[37px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7080]" size={16} /><input className={controlClass} aria-label="Tìm học viên hoặc đề" placeholder="Tên, email học viên hoặc tên đề..." value={filters.search} onChange={(event) => changeFilter("search", event.target.value)} /></label>
        <select className={controlClass} aria-label="Lọc chủ đề" value={filters.topicId} onChange={(event) => changeFilter("topicId", event.target.value)}><option value="">Tất cả chủ đề</option>{topics.map((topic) => <option value={topic.id} key={topic.id}>{topic.name}</option>)}</select>
        <select className={controlClass} aria-label="Lọc trạng thái" value={filters.status} onChange={(event) => changeFilter("status", event.target.value)}><option value="">Mọi trạng thái</option>{Object.entries(statusNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select>
        <select className={controlClass} aria-label="Lọc Part" value={filters.speakingType} onChange={(event) => changeFilter("speakingType", event.target.value)}><option value="">Tất cả Part</option>{Object.entries(typeNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select>
        <input className={controlClass} aria-label="Điểm tối thiểu" type="number" min="0" max="9" step="0.5" placeholder="Điểm từ" value={filters.minimumScore} onChange={(event) => changeFilter("minimumScore", event.target.value)} />
        <input className={controlClass} aria-label="Điểm tối đa" type="number" min="0" max="9" step="0.5" placeholder="Điểm đến" value={filters.maximumScore} onChange={(event) => changeFilter("maximumScore", event.target.value)} />
        <label className="grid gap-1 text-[10px] font-bold text-slate-500">Từ ngày<input className={controlClass} type="date" value={filters.from} onChange={(event) => changeFilter("from", event.target.value)} /></label>
        <label className="grid gap-1 text-[10px] font-bold text-slate-500">Đến ngày<input className={controlClass} type="date" value={filters.to} onChange={(event) => changeFilter("to", event.target.value)} /></label>
      </div>
      <section className="
        min-w-0 rounded-2xl border border-[#e4e7ed] bg-white
        shadow-[0_7px_22px_#17203308]
      ">
        {loading ? (
          <div className="
            rounded-xl border border-[#e4e7ed] bg-white px-[15px] py-[35px] text-center
            text-xs text-[#6b7080]
          " role="status">Đang tải bài nộp...</div>
        ) : data?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[1120px] border-collapse text-left text-xs">
                <thead className="bg-[#f7f8fa] text-[10px] tracking-wide text-[#6b7080]"><tr>{["STT", "Học viên", "Đề Speaking", "Part", "Điểm", "Trạng thái", "Thời gian", "Thao tác"].map((item, index) => <th className="px-4 py-3 text-xs!" key={`${item}-${index}`}>{item}</th>)}</tr></thead>
                <tbody>
                  {data.items.map((item, index) => <tr key={item.attemptId}>
                  <td className="px-4 py-3">{(page - 1) * (data.pageSize || 10) + index + 1}</td>
                  <td className="px-4 py-3"><strong className="block">{item.userName}</strong><span className="text-[10px] text-[#6b7080]">{item.userEmail}</span></td>
                  <td className="px-4 py-3"><strong className="block">{item.exerciseTitle}</strong><span className="text-[10px] text-[#6b7080]">{item.topicName} · #{item.exerciseId}</span></td>
                  <td className="px-4 py-3"><span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">{typeNames[item.speakingType] || "Chưa xác định"}</span></td>
                  <td className="px-4 py-3 font-bold">{item.overallScore == null ? "—" : Number(item.overallScore).toFixed(1)}</td>
                  <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                  <td className="px-4 py-3">{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.completedAt || item.startedAt))}</td>
                  <td className="px-4 py-3"><div className="flex items-center gap-1">
                    <Link className="
                      inline-flex min-h-[39px] shrink-0 cursor-pointer items-center justify-center
                      gap-[7px] rounded-[10px] border border-[#4f7cf7] bg-[#4f7cf7]
                      px-2 py-[5px] text-[10px] font-extrabold text-white no-underline
                      whitespace-nowrap shadow-[0_3px_8px_#315fc52e]
                      hover:translate-y-[-1px] hover:border-[#3d68d8]
                      hover:bg-[#3d68d8] hover:shadow-[0_5px_12px_#315fc545]
                      focus-visible:outline-2 focus-visible:outline-offset-2
                      focus-visible:outline-[#4f7cf7]
                    " to={`/admin/speaking/submissions/${item.attemptId}`}>Xem chi tiết <ArrowUpRight size={14} /></Link>
                    {item.status === "GRADED" && <Link className="
                      inline-flex min-h-[30px] shrink-0 items-center gap-1 whitespace-nowrap
                      rounded-lg border border-[#d8e2ff] bg-[#f3f6ff] px-2 py-1.5 text-[10px]
                      font-extrabold text-[#315fc5] no-underline hover:bg-[#e8eeff]
                    " to={`/admin/speaking/submissions/${item.attemptId}?edit=true`} aria-label={`Sửa kết quả bài nộp ${item.attemptId}`}><Pencil size={13} />Sửa</Link>}
                    <button type="button" className="
                      inline-flex min-h-[30px] shrink-0 items-center gap-1 whitespace-nowrap
                      rounded-lg border border-[#f1c1c5] bg-white px-2 py-1.5 text-[10px]
                      font-extrabold text-[#a63240] hover:bg-[#fff4f5] disabled:cursor-not-allowed
                      disabled:opacity-55
                    " onClick={() => deleteSubmission(item)} disabled={deletingId === item.attemptId} aria-label={`Xóa bài nộp ${item.attemptId}`}><Trash2 size={13} />{deletingId === item.attemptId ? "Đang xóa..." : "Xóa"}</button>
                  </div></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <div className="
              admin-table-pagination flex items-center justify-between gap-3 rounded-b-2xl
              px-4 py-3 text-xs text-slate-500
            ">
              <span>{data.totalCount} lượt làm</span>
              <div className="flex items-center gap-2">
                <button type="button" className="rounded-lg border bg-white px-3 py-2 disabled:opacity-40" disabled={page <= 1} onClick={() => { setLoading(true); setPage((value) => value - 1); }}>Trước</button>
                <span>Trang {page} / {pageCount}</span>
                <button type="button" className="rounded-lg border bg-white px-3 py-2 disabled:opacity-40" disabled={page >= pageCount} onClick={() => { setLoading(true); setPage((value) => value + 1); }}>Sau</button>
              </div>
            </div>
          </>
        ) : (
          <div className="
            rounded-xl border border-[#e4e7ed] bg-white px-[15px] py-[35px] text-center
            text-xs text-[#6b7080]
          "><strong className="mb-1 block text-[#1b1d22]">Chưa có bài nộp phù hợp</strong>Hãy thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.</div>
        )}
      </section>
    </div>
  );
}
