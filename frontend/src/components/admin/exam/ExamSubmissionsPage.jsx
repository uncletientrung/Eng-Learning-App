import Toast from "../../ui/Toast";
import useAdminConfirm from "../useAdminConfirm";
import AdminSortHeader from "../AdminSortHeader";
import AdminPagination from "../AdminPagination";
import AdminRowActions from "../AdminRowActions";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, RefreshCw, SlidersHorizontal, Trash2, X } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { deleteAdminExamSubmission, getAdminExamSubmissions } from "../../../services/adminExamSubmissionApi";
import AdminPageTitle from "../AdminPageTitle";
import { SearchFilter, ScoreDateFilters } from "../AdminSubmissionFilters";
import ExamStatusBadge from "./ExamStatusBadge";
import { examModules, formatCorrect, formatDate, formatScore, getLearnerName, getPartsLabel, getSubmittedAt, getTestTitle, hasScore, isInProgress, statusNames } from "./examSubmission";

const filterKeys = ["search", "status", "testId", "minimumScore", "maximumScore", "from", "to", "userId"];
const mobileQuery = "(max-width: 999px)";
function subscribeMobile(callback) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function isMobileScreen() {
  return window.matchMedia(mobileQuery).matches;
}

const collator = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
const sortValues = {
  userName: getLearnerName,
  testTitle: getTestTitle,
  correctAnswersNum: (item) => (isInProgress(item) ? null : item.correctAnswersNum),
  score: (item) => (hasScore(item) ? item.score : null),
  completedAt: (item) => Date.parse(getSubmittedAt(item)) || null,
};

// API trả toàn bộ bài nộp nên lọc và sắp xếp ngay tại trình duyệt.
function matchesFilters(item, filters) {
  const keyword = filters.search.toLocaleLowerCase("vi");
  const submittedAt = Date.parse(getSubmittedAt(item));
  return (!keyword || [item.fullName, item.username, item.email, getTestTitle(item)].some((value) => String(value ?? "").toLocaleLowerCase("vi").includes(keyword)))
    && (!filters.status || item.status === filters.status)
    && (!(filters.minimumScore || filters.maximumScore) || hasScore(item))
    && (!filters.testId || String(item.testId) === filters.testId)
    && (!filters.userId || String(item.userId) === filters.userId)
    && (!filters.minimumScore || item.score >= Number(filters.minimumScore))
    && (!filters.maximumScore || item.score <= Number(filters.maximumScore))
    && (!filters.from || submittedAt >= Date.parse(`${filters.from}T00:00:00`))
    && (!filters.to || submittedAt <= Date.parse(`${filters.to}T23:59:59.999`));
}

function sortItems(items, sortBy, sortDirection) {
  const getValue = sortValues[sortBy];
  return items.sort((a, b) => {
    const left = getValue(a), right = getValue(b);
    if (left == null || right == null) return Number(left == null) - Number(right == null);
    const result = typeof left === "number" ? left - right : collator.compare(left, right);
    return (sortDirection === "desc" ? -result : result) || b.id - a.id;
  });
}

function FilterSelects({ tests, filters, changeFilters }) {
  return <>
    <select className="admin-field" aria-label="Lọc trạng thái" value={filters.status} onChange={(event) => changeFilters({ status: event.target.value })}><option value="">Mọi trạng thái</option>{Object.entries(statusNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select>
    <select className="admin-field" aria-label="Lọc đề" value={filters.testId} onChange={(event) => changeFilters({ testId: event.target.value })}><option value="">Tất cả đề</option>{tests.map(([id, title]) => <option value={id} key={id}>{title}</option>)}</select>
  </>;
}

export default function ExamSubmissionsPage({ module }) {
  const ask = useAdminConfirm();
  const exam = examModules[module];
  const location = useLocation();
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  // Mặc định bài mới nộp lên đầu.
  const sortBy = Object.hasOwn(sortValues, searchParams.get("sortBy") ?? "") ? searchParams.get("sortBy") : "completedAt";
  const sortDirection = (searchParams.get("sortDirection") || (searchParams.get("sortBy") ? "asc" : "desc")) === "desc" ? "desc" : "asc";
  const sorting = { sortBy, sortDirection, onSort: (column) => changeFilters({ sortBy: column, sortDirection: sortBy === column && sortDirection === "asc" ? "desc" : "asc" }) };
  const filters = useMemo(() => {
    const params = new URLSearchParams(query);
    return Object.fromEntries(filterKeys.map((key) => [key, params.get(key) || ""]));
  }, [query]);
  const requestedPage = Number(searchParams.get("page"));
  const requestedSize = Number(searchParams.get("pageSize"));
  const pageSize = [10, 20, 50].includes(requestedSize) ? requestedSize : 10;
  const [result, setResult] = useState(null);
  const [actionError, setActionError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchReset, setSearchReset] = useState(0);
  const isMobile = useSyncExternalStore(subscribeMobile, isMobileScreen, () => false);
  const panel = useRef(null);
  const loading = result?.key !== refreshVersion;
  const items = result?.data;
  const error = actionError || (!loading && result.error);

  useEffect(() => {
    const controller = new AbortController();
    getAdminExamSubmissions(module, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult({ key: refreshVersion, data: Array.isArray(data) ? data : [], error: "" }); })
      .catch((requestError) => { if (!controller.signal.aborted) setResult((current) => ({ key: refreshVersion, data: current?.data, error: requestError.message })); });
    return () => controller.abort();
  }, [module, refreshVersion]);

  const tests = useMemo(() => [...new Map((items ?? []).map((item) => [String(item.testId), getTestTitle(item)]))]
    .sort((a, b) => collator.compare(a[1], b[1])), [items]);
  const matched = useMemo(() => sortItems((items ?? []).filter((item) => matchesFilters(item, filters)), sortBy, sortDirection), [items, filters, sortBy, sortDirection]);
  const pageCount = Math.max(1, Math.ceil(matched.length / pageSize));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pageCount) : 1;
  const rows = matched.slice((page - 1) * pageSize, page * pageSize);
  const learner = filters.userId && items?.find((item) => String(item.userId) === filters.userId);
  const learnerName = learner ? getLearnerName(learner) : `học viên #${filters.userId}`;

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

  const changeFilters = (changes) => {
    setActionError("");
    const next = new URLSearchParams(window.location.search);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    next.delete("page");
    setSearchParams(next, { replace: true });
  };
  const changePage = (nextPage, nextSize = pageSize) => {
    const next = new URLSearchParams(window.location.search);
    next.set("pageSize", String(nextSize));
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setSearchParams(next);
  };
  const refresh = () => {
    setActionError("");
    setRefreshVersion((version) => version + 1);
  };
  const deleteSubmission = async (item) => {
    if (!await ask({
      title: `Xóa bài nộp ${exam.name}?`,
      message: <>Bạn có chắc muốn xóa bài nộp <strong>#{item.id}</strong> của <strong>{getLearnerName(item)}</strong>?</>,
      note: "Thao tác này sẽ xóa cả câu trả lời và không thể hoàn tác.",
    })) return;

    setNotice("");
    setDeletingId(item.id);
    setActionError("");
    try {
      await deleteAdminExamSubmission(module, item.userId, item.id);
      setNotice(`Đã xóa bài nộp ${exam.name}.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setDeletingId(null);
    }
  };
  const hiddenCount = Number(!!(filters.minimumScore || filters.maximumScore)) +
    Number(!!(filters.from || filters.to)) + (isMobile ? Number(!!filters.status) + Number(!!filters.testId) : 0);
  const chips = [
    filters.search && { label: `Tìm: ${filters.search}`, clear: { search: "" } },
    filters.status && { label: `Trạng thái: ${statusNames[filters.status] || filters.status}`, clear: { status: "" } },
    filters.testId && { label: `Đề: ${tests.find(([id]) => id === filters.testId)?.[1] || `#${filters.testId}`}`, clear: { testId: "" } },
    filters.userId && { label: `Học viên: ${learner ? learnerName : `#${filters.userId}`}`, clear: { userId: "" } },
    (filters.minimumScore || filters.maximumScore) && { label: `Điểm: ${filters.minimumScore || "0"}–${filters.maximumScore || "9"}`, clear: { minimumScore: "", maximumScore: "" } },
    (filters.from || filters.to) && { label: `Ngày: ${filters.from || "…"} – ${filters.to || "…"}`, clear: { from: "", to: "" } },
  ].filter(Boolean);

  return (
    <div>
      <div className="
        mb-[22px] flex items-start justify-between gap-4 [&_p]:mt-[5px] [&_p]:mb-0 [&_p]:text-[15px]
        [&_p]:text-[#6b7080] max-[760px]:mb-4 max-[760px]:items-stretch
        max-[760px]:flex-col
      ">
        <div>
          <AdminPageTitle title={`Bài nộp ${exam.name}`} />
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.userId && <span className="admin-badge">Lịch sử làm bài của {learnerName}</span>}
        </div>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />
      {error && <div className="
        mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px]
        py-[13px] text-[15px] text-[#a63240] [&_p]:mb-2 [&_p]:mt-0
      " role="alert"><Toast message={error} type="error" /><p>{error}</p><button type="button" className="admin-button" onClick={refresh}><RefreshCw size={14} /> Thử lại</button></div>}
      <div className="my-7">
        <div className="admin-list-filters m-0!">
          <SearchFilter key={searchReset} value={filters.search} onSearch={(search) => changeFilters({ search })} />
          <div className="hidden w-[460px] shrink-0 grid-cols-2 gap-2 min-[1000px]:grid"><FilterSelects tests={tests} filters={filters} changeFilters={changeFilters} /></div>
          <button type="button" className="admin-button" aria-expanded={filtersOpen} aria-controls="submission-filters" onClick={() => setFiltersOpen((open) => !open)}>
            <SlidersHorizontal size={15} /><span className="hidden min-[1000px]:inline">Bộ lọc nâng cao</span><span className="min-[1000px]:hidden">Bộ lọc</span>{hiddenCount > 0 && <span>({hiddenCount})</span>}
          </button>
        </div>
        {filtersOpen && <>
          <button type="button" className="fixed inset-0 z-[100] bg-black/50 min-[1000px]:hidden" aria-label="Đóng bộ lọc" tabIndex={-1} onClick={() => setFiltersOpen(false)} />
          <div ref={panel} id="submission-filters" role={isMobile ? "dialog" : "region"} aria-modal={isMobile ? true : undefined} aria-label={`Bộ lọc bài nộp ${exam.name}`} className="fixed inset-x-0 bottom-0 z-[101] max-h-[85dvh] overflow-y-auto rounded-t-2xl border border-[#d2d7e0] bg-white p-4 shadow-xl min-[1000px]:static min-[1000px]:mt-3 min-[1000px]:max-h-none min-[1000px]:rounded-xl min-[1000px]:shadow-none">
            <div className="mb-3 flex items-center justify-between min-[1000px]:hidden"><h2 className="m-0 text-base font-bold">Bộ lọc</h2><button type="button" className="rounded-lg p-2" aria-label="Đóng bộ lọc" onClick={() => setFiltersOpen(false)}><X size={18} /></button></div>
            <div className="mb-3 grid grid-cols-2 gap-2 min-[1000px]:hidden"><FilterSelects tests={tests} filters={filters} changeFilters={changeFilters} /></div>
            <div className="grid gap-3 min-[1101px]:grid-cols-[minmax(170px,1fr)_minmax(300px,1.5fr)]">
              <ScoreDateFilters filters={filters} changeFilters={changeFilters} />
            </div>
            <button type="button" className="admin-button is-primary mt-4 w-full min-[1000px]:hidden!" onClick={() => setFiltersOpen(false)}>Xong</button>
          </div>
        </>}
        {chips.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">
          {chips.map((chip) => <button key={chip.label} type="button" className="inline-flex items-center gap-1 rounded-full bg-[#edf0f5] px-3 py-1 text-[15px]! text-[#1b1d22]" aria-label={`Xóa lọc ${chip.label}`} onClick={() => { if ("search" in chip.clear) setSearchReset((value) => value + 1); changeFilters(chip.clear); }}>{chip.label}<X size={13} /></button>)}
          <button type="button" className="text-[15px]! font-bold text-[#315fc5]" onClick={() => { setSearchReset((value) => value + 1); changeFilters(Object.fromEntries(filterKeys.map((key) => [key, ""]))); }}>Xóa tất cả</button>
        </div>}
      </div>
      <section className="admin-list-table-wrap">
        {!items ? loading && <div className="admin-list-empty" role="status">Đang tải bài nộp...</div> : rows.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "19%" }} />
                  <col style={{ width: "26%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "13%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <AdminSortHeader column="userName" {...sorting}>Học viên</AdminSortHeader>
                    <AdminSortHeader column="testTitle" {...sorting}>Đề bài</AdminSortHeader>
                    <AdminSortHeader column="correctAnswersNum" {...sorting}>Câu đúng</AdminSortHeader>
                    <AdminSortHeader column="score" {...sorting}>Điểm</AdminSortHeader>
                    <th scope="col">Trạng thái</th>
                    <AdminSortHeader column="completedAt" {...sorting}>Thời gian nộp</AdminSortHeader>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item) => (
                    <tr key={item.id}>
                      <td><span className="admin-list-strong">{getLearnerName(item)}</span><span className="admin-list-sub">{[item.username, item.email].filter(Boolean).join(" · ")}</span></td>
                      <td><span className="admin-list-name">{getTestTitle(item)}</span><span className="admin-list-sub">{getPartsLabel(item, exam)}</span></td>
                      <td>{isInProgress(item) ? "—" : <span className="admin-badge">{formatCorrect(item)}</span>}</td>
                      <td><strong>{formatScore(item)}</strong></td>
                      <td><ExamStatusBadge attempt={item} /></td>
                      <td>{formatDate(getSubmittedAt(item))}</td>
                      <td><AdminRowActions>
                        <Link to={`${exam.path}/${item.id}`}>Xem chi tiết <ArrowUpRight size={14} />
                        </Link>
                        <button type="button" onClick={() => deleteSubmission(item)} disabled={deletingId === item.id} aria-label={`Xóa bài nộp ${item.id}`}><Trash2 size={13} />{deletingId === item.id ? "Đang xóa..." : "Xóa"}</button>
                      </AdminRowActions></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} totalCount={matched.length} disabled={loading} onChange={changePage} />
          </>
        ) : <div className="admin-list-empty"><strong>Chưa có bài nộp phù hợp</strong>Hãy thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.</div>}
      </section>
    </div>
  );
}
