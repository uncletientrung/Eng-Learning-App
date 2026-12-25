import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Pencil, SlidersHorizontal, Trash2, X } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  deleteAdminSpeakingSubmission,
  getAdminSpeakingSubmissions,
} from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { SearchFilter, ScoreDateFilters } from "../../../components/admin/AdminSubmissionFilters";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";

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
    <select className="admin-field" aria-label="Lọc trạng thái" value={filters.status} onChange={(event) => changeFilters({ status: event.target.value })}><option value="">Mọi trạng thái</option>{Object.entries(statusNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select>
    <select className="admin-field" aria-label="Lọc Part" value={filters.speakingType} onChange={(event) => changeFilters({ speakingType: event.target.value })}><option value="">Tất cả Part</option>{Object.entries(typeNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select>
  </>;
}

function AdvancedFilters({ filters, topics, changeFilters }) {
  return <div className="grid gap-3 min-[1101px]:grid-cols-[minmax(150px,1fr)_minmax(170px,1fr)_minmax(300px,1.5fr)]">
    <label className="grid gap-1 text-[15px]! font-bold text-[#6b7080]">Chủ đề
      <select className="admin-field" value={filters.topicId} onChange={(event) => changeFilters({ topicId: event.target.value })}><option value="">Tất cả chủ đề</option>{topics.map((topic) => <option value={topic.id} key={topic.id}>{topic.name}</option>)}</select>
    </label>
    <ScoreDateFilters filters={filters} changeFilters={changeFilters} />
  </div>;
}

function StatusBadge({ status }) {
  const colors = status === "GRADED"
    ? "admin-badge-green"
    : "admin-badge-amber";
  return <span className={`admin-badge ${colors}`}>{statusNames[status] || status}</span>;
}

export default function AdminSpeakingSubmissionsPage() {
  const ask = useAdminConfirm();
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
    if (!await ask({
      title: "Xóa bài nộp Speaking?",
      message: <>Bạn có chắc muốn xóa bài nộp <strong>#{item.attemptId}</strong> của <strong>{item.userName}</strong>?</>,
      note: "Thao tác này sẽ xóa cả kết quả chấm, file ghi âm và không thể hoàn tác.",
    })) return;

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
    <div>
      <AdminBreadcrumb items={[{ label: "Bài nộp Speaking" }]} />
      <header className="mb-5">
        <AdminPageTitle title="Bài nộp Speaking" />
      </header>
      <Toast message={notice} onClose={() => setNotice("")} />
      <AdminErrorBox message={error} onRetry={() => { setActionError(""); setTopicError(""); setRefresh((value) => value + 1); }} />
      <div className="my-7">
        <div className="admin-list-filters m-0!">
          <SearchFilter key={searchReset} value={filters.search} onSearch={(search) => changeFilters({ search })} />
          <div className="hidden w-[380px] shrink-0 grid-cols-2 gap-2 min-[1000px]:grid"><FilterSelects filters={filters} changeFilters={changeFilters} /></div>
          <button type="button" className="admin-button" aria-expanded={filtersOpen} aria-controls="speaking-filters" onClick={() => setFiltersOpen((open) => !open)}>
            <SlidersHorizontal size={15} /><span className="hidden min-[1000px]:inline">Bộ lọc nâng cao</span><span className="min-[1000px]:hidden">Bộ lọc</span>{hiddenCount > 0 && <span>({hiddenCount})</span>}
          </button>
        </div>
        {filtersOpen && <>
          <button type="button" className="fixed inset-0 z-[100] bg-black/50 min-[1000px]:hidden" aria-label="Đóng bộ lọc" tabIndex={-1} onClick={() => setFiltersOpen(false)} />
          <div ref={panel} id="speaking-filters" role={isMobile ? "dialog" : "region"} aria-modal={isMobile ? true : undefined} aria-label="Bộ lọc bài nộp Speaking" className="fixed inset-x-0 bottom-0 z-[101] max-h-[85dvh] overflow-y-auto rounded-t-2xl border border-[#d2d7e0] bg-white p-4 shadow-xl min-[1000px]:static min-[1000px]:mt-3 min-[1000px]:max-h-none min-[1000px]:rounded-xl min-[1000px]:shadow-none">
            <div className="mb-3 flex items-center justify-between min-[1000px]:hidden">
              <h2 className="m-0 text-base font-bold">Bộ lọc</h2>
              <button type="button" className="admin-dialog-close" aria-label="Đóng bộ lọc" onClick={() => setFiltersOpen(false)}><X size={18} /></button>
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2 min-[1000px]:hidden"><FilterSelects filters={filters} changeFilters={changeFilters} /></div>
            <AdvancedFilters filters={filters} topics={topics} changeFilters={changeFilters} />
            <button type="button" className="admin-button is-primary mt-4 w-full min-[1000px]:hidden!" onClick={() => setFiltersOpen(false)}>Xong</button>
          </div>
        </>}
        {chips.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">
          {chips.map((chip) => <button key={chip.label} type="button" className="inline-flex items-center gap-1 rounded-full bg-[#edf0f5] px-3 py-1 text-[15px]! text-[#1b1d22]" aria-label={`Xóa lọc ${chip.label}`} onClick={() => { if ("search" in chip.clear) setSearchReset((value) => value + 1); changeFilters(chip.clear); }}>{chip.label}<X size={13} /></button>)}
          <button type="button" className="min-h-9 text-[15px]! font-bold text-(--am-on-sky) underline underline-offset-3" onClick={() => { setSearchReset((value) => value + 1); changeFilters(Object.fromEntries(filterKeys.map((key) => [key, ""]))); }}>Xóa tất cả</button>
        </div>}
      </div>
      {(loading || data) && <section className="admin-list-table-wrap">
        {loading && !data ? (
          <div className="admin-list-empty" role="status">Đang tải bài nộp...</div>
        ) : data?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "17%" }} />
                  <col style={{ width: "23%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "19%" }} />
                </colgroup>
                <thead>
                  <tr>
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
                  {data.items.map((item) => <tr key={item.attemptId}>
                  <td><strong className="admin-list-strong">{item.userName}</strong><span className="admin-list-sub">{item.userEmail}</span></td>
                  <td><strong className="admin-list-name">{item.exerciseTitle}</strong><span className="admin-list-sub">{item.topicName} · #{item.exerciseId}</span></td>
                  <td><span className="admin-badge">{typeNames[item.speakingType] || "Chưa xác định"}</span></td>
                  <td className="font-extrabold">{item.overallScore == null ? "—" : Number(item.overallScore).toFixed(1)}</td>
                  <td><StatusBadge status={item.status} /></td>
                  <td>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.completedAt || item.startedAt))}</td>
                  <td><AdminRowActions>
                    <Link to={`/admin/speaking/submissions/${item.attemptId}`}>Xem chi tiết <ArrowUpRight size={14} /></Link>
                    {item.status === "GRADED" && <Link to={`/admin/speaking/submissions/${item.attemptId}?edit=true`} aria-label={`Sửa kết quả bài nộp ${item.attemptId}`}><Pencil size={13} />Sửa</Link>}
                    <button type="button" onClick={() => deleteSubmission(item)} disabled={deletingId === item.attemptId} aria-label={`Xóa bài nộp ${item.attemptId}`}><Trash2 size={13} />{deletingId === item.attemptId ? "Đang xóa..." : "Xóa"}</button>
                  </AdminRowActions></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} totalCount={(data?.totalCount || 0)} disabled={loading} onChange={changePage} />
          </>
        ) : (
          <div className="admin-list-empty"><strong className="mb-1 block text-[#1b1d22]">Chưa có bài nộp phù hợp</strong>Hãy thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.</div>
        )}
      </section>}
    </div>
  );
}
