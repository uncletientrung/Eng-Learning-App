import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Pencil, RefreshCw, SlidersHorizontal, Trash2, X } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  deleteAdminSpeakingSubmission,
  getAdminSpeakingSubmissions,
} from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { SearchFilter, ScoreDateFilters } from "../../../components/admin/AdminSubmissionFilters";
import { submissionControlClass as controlClass } from "../../../components/admin/adminSubmissionStyles";

const typeNames = { INTRODUCTION_INTERVIEW: "Part 1", TOPIC: "Part 2", TOPIC_DISCUSS: "Part 3" };
const statusNames = { IN_PROGRESS: "Đang làm dở", SUBMITTED: "Đã nộp", GRADING: "Đang chấm", GRADING_FAILED: "Chấm lỗi", GRADED: "Đã hoàn thành" };
const filterKeys = ["search", "status", "speakingType", "topicId", "minimumScore", "maximumScore", "from", "to", "exerciseId"];
const mobileQuery = "(max-width: 999px)";
function subscribeMobile(callback) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function isMobileScreen() {
  return window.matchMedia(mobileQuery).matches;
}
function FilterSelects({ filters, changeFilters }) {
  return <>
    <select className={controlClass} aria-label="Lọc trạng thái" value={filters.status} onChange={(event) => changeFilters({ status: event.target.value })}><option value="">Mọi trạng thái</option>{Object.entries(statusNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select>
    <select className={controlClass} aria-label="Lọc Part" value={filters.speakingType} onChange={(event) => changeFilters({ speakingType: event.target.value })}><option value="">Tất cả Part</option>{Object.entries(typeNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select>
  </>;
}

function AdvancedFilters({ filters, topics, changeFilters }) {
  return <div className="grid gap-3 min-[1101px]:grid-cols-[minmax(150px,1fr)_minmax(170px,1fr)_minmax(300px,1.5fr)]">
    <label className="grid gap-1 text-xs! font-bold text-[#6b7080]">Chủ đề
      <select className={controlClass} value={filters.topicId} onChange={(event) => changeFilters({ topicId: event.target.value })}><option value="">Tất cả chủ đề</option>{topics.map((topic) => <option value={topic.id} key={topic.id}>{topic.name}</option>)}</select>
    </label>
    <ScoreDateFilters filters={filters} changeFilters={changeFilters} />
  </div>;
}

function StatusBadge({ status }) {
  const colors = status === "GRADED"
    ? "bg-[#e7f7ee] text-[#188452]"
    : "bg-[#fff3d8] text-[#a76a00]";
  return <span className={`admin-badge
    inline-flex min-h-[23px] items-center whitespace-nowrap rounded-full px-2
    py-[3px] text-[9px] font-black ${colors}
  `}>{statusNames[status] || status}</span>;
}

export default function AdminSpeakingSubmissionsPage() {
  const location = useLocation();
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const sortBy = searchParams.get("sortBy") || "";
  const sortDirection = searchParams.get("sortDirection") === "desc" ? "desc" : "asc";
  const sorting = { sortBy, sortDirection, onSort: (column) => changeFilters({ sortBy: column, sortDirection: sortBy === column && sortDirection === "asc" ? "desc" : "asc" }) };
  const filters = Object.fromEntries(filterKeys.map((key) => [key, searchParams.get(key) || ""]));
  const requestedPage = Number(searchParams.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const requestedSize = Number(searchParams.get("pageSize"));
  const pageSize = [10, 20, 50].includes(requestedSize) ? requestedSize : 10;
  const [result, setResult] = useState(null);
  const [topics, setTopics] = useState([]);
  const [topicError, setTopicError] = useState("");
  const [actionError, setActionError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchReset, setSearchReset] = useState(0);
  const isMobile = useSyncExternalStore(subscribeMobile, isMobileScreen, () => false);
  const panel = useRef(null);
  const requestKey = `${query}|${refresh}`;
  const loading = result?.key !== requestKey;
  const data = result?.data;
  const error = actionError || topicError || (!loading && result.error);

  useEffect(() => {
    let active = true;
    getTopicByModule("SPEAKING")
      .then((result) => { if (active) { setTopics(Array.isArray(result) ? result : []); setTopicError(""); } })
      .catch((requestError) => { if (active) setTopicError(requestError.message); });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(query);
    const requestFilters = Object.fromEntries(filterKeys.map((key) => [key, params.get(key) || ""]));
    getAdminSpeakingSubmissions({ ...requestFilters, page, pageSize, sortBy: params.get("sortBy"), sortDirection: params.get("sortDirection") })
      .then((data) => { if (active) setResult({ key: requestKey, data, error: "" }); })
      .catch((requestError) => { if (active) setResult({ key: requestKey, data: null, error: requestError.message }); });
    return () => { active = false; };
  }, [query, page, pageSize, requestKey]);

  useEffect(() => {
    if (!filtersOpen || !isMobile) return undefined;
    const previousFocus = document.activeElement;
    const container = panel.current;
    container?.querySelector("select, input, button")?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setFiltersOpen(false);
      } else if (event.key === "Tab") {
        const focusable = [...container.querySelectorAll("button:not(:disabled), select:not(:disabled), input:not(:disabled)")];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [filtersOpen, isMobile]);

  function changeFilters(changes) {
    setActionError("");
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      next.delete("page");
      return next;
    }, { replace: true });
  }
  function changePage(nextPage, nextSize = pageSize) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("pageSize", String(nextSize));
      if (nextPage > 1) next.set("page", String(nextPage));
      else next.delete("page");
      return next;
    });
  }
  async function deleteSubmission(item) {
    if (!window.confirm(
      `Xóa bài nộp #${item.attemptId} của ${item.userName}? Thao tác này sẽ xóa cả kết quả chấm và file ghi âm, không thể hoàn tác.`,
    )) return;

    setNotice("");
    setDeletingId(item.attemptId);
    setActionError("");
    try {
      await deleteAdminSpeakingSubmission(item.attemptId);
      setNotice("Đã xóa bài nộp Speaking.");
      if (data?.items.length === 1 && page > 1)
        changePage(page - 1);
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setDeletingId(null);
    }
  }
  const advancedCount = Number(!!filters.topicId) + Number(!!(filters.minimumScore || filters.maximumScore)) + Number(!!(filters.from || filters.to));
  const hiddenCount = advancedCount + (isMobile ? Number(!!filters.status) + Number(!!filters.speakingType) : 0);
  const chips = [
    filters.search && { label: `Tìm: ${filters.search}`, clear: { search: "" } },
    filters.status && { label: `Trạng thái: ${statusNames[filters.status] || filters.status}`, clear: { status: "" } },
    filters.speakingType && { label: typeNames[filters.speakingType] || filters.speakingType, clear: { speakingType: "" } },
    filters.exerciseId && { label: `Đề #${filters.exerciseId}`, clear: { exerciseId: "" } },
    filters.topicId && { label: `Chủ đề: ${topics.find((topic) => String(topic.id) === filters.topicId)?.name || `#${filters.topicId}`}`, clear: { topicId: "" } },
    (filters.minimumScore || filters.maximumScore) && { label: `Điểm: ${filters.minimumScore || "0"}–${filters.maximumScore || "9"}`, clear: { minimumScore: "", maximumScore: "" } },
    (filters.from || filters.to) && { label: `Ngày: ${filters.from || "…"} – ${filters.to || "…"}`, clear: { from: "", to: "" } },
  ].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <header className="mb-5">
        <AdminPageTitle title="Bài nộp Speaking" />
      </header>
      <Toast message={notice} onClose={() => setNotice("")} />
      {error && <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert"><Toast message={error} type="error" /><p>{error}</p><button className="rounded-lg border bg-white px-3 py-2 text-xs font-bold" type="button" onClick={() => { setActionError(""); setTopicError(""); setRefresh((value) => value + 1); }}><RefreshCw size={14} /> Thử lại</button></div>}
      <div className="mb-[14px]">
        <div className="flex items-center gap-2">
          <SearchFilter key={searchReset} value={filters.search} onSearch={(search) => changeFilters({ search })} />
          <div className="hidden w-[290px] shrink-0 grid-cols-2 gap-2 min-[1000px]:grid"><FilterSelects filters={filters} changeFilters={changeFilters} /></div>
          <button type="button" className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#d2d7e0] bg-white px-3 text-xs! font-bold text-[#1b1d22]" aria-expanded={filtersOpen} aria-controls="speaking-filters" onClick={() => setFiltersOpen((open) => !open)}>
            <SlidersHorizontal size={15} /><span className="hidden min-[1000px]:inline">Bộ lọc nâng cao</span><span className="min-[1000px]:hidden">Bộ lọc</span>{hiddenCount > 0 && <span>({hiddenCount})</span>}
          </button>
        </div>
        {filtersOpen && <>
          <button type="button" className="fixed inset-0 z-[100] bg-black/50 min-[1000px]:hidden" aria-label="Đóng bộ lọc" tabIndex={-1} onClick={() => setFiltersOpen(false)} />
          <div ref={panel} id="speaking-filters" role={isMobile ? "dialog" : "region"} aria-modal={isMobile ? true : undefined} aria-label="Bộ lọc bài nộp Speaking" className="fixed inset-x-0 bottom-0 z-[101] max-h-[85dvh] overflow-y-auto rounded-t-2xl border border-[#d2d7e0] bg-white p-4 shadow-xl min-[1000px]:static min-[1000px]:mt-3 min-[1000px]:max-h-none min-[1000px]:rounded-xl min-[1000px]:shadow-none">
            <div className="mb-3 flex items-center justify-between min-[1000px]:hidden">
              <h2 className="m-0 text-base font-bold">Bộ lọc</h2>
              <button type="button" className="rounded-lg p-2" aria-label="Đóng bộ lọc" onClick={() => setFiltersOpen(false)}><X size={18} /></button>
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2 min-[1000px]:hidden"><FilterSelects filters={filters} changeFilters={changeFilters} /></div>
            <AdvancedFilters filters={filters} topics={topics} changeFilters={changeFilters} />
            <button type="button" className="mt-4 h-10 w-full rounded-[10px] bg-[#4f7cf7] text-xs! font-bold text-white min-[1000px]:hidden" onClick={() => setFiltersOpen(false)}>Xong</button>
          </div>
        </>}
        {chips.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">
          {chips.map((chip) => <button key={chip.label} type="button" className="inline-flex items-center gap-1 rounded-full bg-[#edf0f5] px-3 py-1 text-xs! text-[#1b1d22]" aria-label={`Xóa lọc ${chip.label}`} onClick={() => { if ("search" in chip.clear) setSearchReset((value) => value + 1); changeFilters(chip.clear); }}>{chip.label}<X size={13} /></button>)}
          <button type="button" className="text-xs! font-bold text-[#315fc5]" onClick={() => { setSearchReset((value) => value + 1); changeFilters(Object.fromEntries(filterKeys.map((key) => [key, ""]))); }}>Xóa tất cả</button>
        </div>}
      </div>
      <section className="
        min-w-0 overflow-hidden rounded-2xl border border-[#d2d7e0] bg-white
        shadow-[0_7px_22px_#17203308]
      ">
        {loading && !data ? (
          <div className="
            rounded-xl border border-[#d2d7e0] bg-white px-[15px] py-[35px] text-center
            text-xs text-[#6b7080]
          " role="status">Đang tải bài nộp...</div>
        ) : data?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table admin-table-speaking-submissions w-full min-w-[1120px] border-collapse text-left text-xs">
                <colgroup>
                  <col style={{ width: "4%" }} />
                  <col style={{ width: "16%" }} />
                  <col style={{ width: "24%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "18%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">STT</th>
                    <AdminSortHeader column="userName" {...sorting}>Học viên</AdminSortHeader>
                    <AdminSortHeader column="exerciseTitle" {...sorting}>Đề Speaking</AdminSortHeader>
                    <th scope="col">Part</th>
                    <th scope="col">Điểm</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thời gian</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item, index) => <tr key={item.attemptId}>
                  <td className="px-4 py-3">{(page - 1) * (data.pageSize || 10) + index + 1}</td>
                  <td className="px-4 py-3"><strong className="block">{item.userName}</strong><span className="text-[10px] text-[#6b7080]">{item.userEmail}</span></td>
                  <td className="px-4 py-3"><strong className="block font-extrabold text-[#355fc8]">{item.exerciseTitle}</strong><span className="text-[10px] text-[#6b7080]">{item.topicName} · #{item.exerciseId}</span></td>
                  <td className="px-4 py-3"><span className="admin-badge inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">{typeNames[item.speakingType] || "Chưa xác định"}</span></td>
                  <td className="px-4 py-3 font-bold">{item.overallScore == null ? "—" : Number(item.overallScore).toFixed(1)}</td>
                  <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                  <td className="px-4 py-3">{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.completedAt || item.startedAt))}</td>
                  <td className="px-4 py-3"><AdminRowActions>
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
                  </AdminRowActions></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} totalCount={(data?.totalCount || 0)} disabled={loading} onChange={changePage} />
          </>
        ) : (
          <div className="
            rounded-xl border border-[#d2d7e0] bg-white px-[15px] py-[35px] text-center
            text-xs text-[#6b7080]
          "><strong className="mb-1 block text-[#1b1d22]">Chưa có bài nộp phù hợp</strong>Hãy thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.</div>
        )}
      </section>
    </div>
  );
}
