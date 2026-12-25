import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { ScoreDateFilters, SearchFilter } from "../../../components/admin/AdminSubmissionFilters";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Pencil, SlidersHorizontal, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getAdminTranslationParents, getAdminTranslationSubmissions } from "../../../services/adminApi";
import ErrorBox from "../../../components/admin/AdminErrorBox";
import { GradeBadge } from "./TranslationUi";
import { formatDate, isGraded, pageHeaderClass } from "./translationUtils";

const gradingNames = { graded: "Đã chấm điểm", ungraded: "Chưa chấm" };
const filterKeys = ["search", "grading", "exerciseId", "contentId", "minimumScore", "maximumScore", "from", "to", "userId"];
const mobileQuery = "(max-width: 999px)";
function subscribeMobile(callback) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function isMobileScreen() {
  return window.matchMedia(mobileQuery).matches;
}
const readFilters = (params) => Object.fromEntries(filterKeys.map((key) => [key, params.get(key) || ""]));

function FilterSelects({ groups, filters, changeFilters }) {
  return <>
    <select className="admin-field" aria-label="Lọc trạng thái chấm" value={filters.grading} onChange={(event) => changeFilters({
      grading: event.target.value,
      // Bài chưa chấm thì không có điểm để lọc.
      ...(event.target.value === "ungraded" ? { minimumScore: "", maximumScore: "" } : {}),
    })}><option value="">Mọi trạng thái</option>{Object.entries(gradingNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select>
    <select className="admin-field" aria-label="Lọc bài dịch" value={filters.exerciseId} onChange={(event) => changeFilters({ exerciseId: event.target.value })}>
      <option value="">Tất cả bài dịch</option>
      {groups.map((group) => <optgroup label={group.title} key={group.id}>{group.exercises.map((exercise) => <option value={exercise.id} key={exercise.id}>{exercise.title}</option>)}</optgroup>)}
    </select>
  </>;
}

export default function AdminTranslationSubmissionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const filters = readFilters(searchParams);
  const requestedPage = Number(searchParams.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const requestedSize = Number(searchParams.get("pageSize"));
  const pageSize = [10, 20, 50].includes(requestedSize) ? requestedSize : 10;
  const [result, setResult] = useState(null);
  const [groups, setGroups] = useState([]);
  const [groupError, setGroupError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchReset, setSearchReset] = useState(0);
  const isMobile = useSyncExternalStore(subscribeMobile, isMobileScreen, () => false);
  const panel = useRef(null);
  const requestKey = `${query}|${refreshVersion}`;
  const loading = result?.key !== requestKey;
  const pageData = result?.data;
  const error = groupError || (!loading && result.error) || "";

  useEffect(() => {
    let active = true;
    const requested = readFilters(new URLSearchParams(query));
    // Gõ điểm hoặc mã câu đổi bộ lọc theo từng phím, nên chờ một chút rồi mới gọi API.
    const timer = window.setTimeout(() => {
      getAdminTranslationSubmissions({
        page,
        pageSize,
        search: requested.search,
        userId: requested.userId,
        exerciseId: requested.exerciseId,
        contentId: requested.contentId,
        ungradedOnly: requested.grading ? requested.grading === "ungraded" : "",
        minScore: requested.minimumScore,
        maxScore: requested.maximumScore,
        fromDate: requested.from,
        toDate: requested.to,
      })
        .then((data) => { if (active) setResult({ key: requestKey, data, error: "" }); })
        .catch((requestError) => { if (active) setResult({ key: requestKey, data: null, error: requestError.message }); });
    }, 200);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, page, pageSize, requestKey]);

  useEffect(() => {
    let active = true;
    getAdminTranslationParents()
      .then((data) => { if (active) { setGroups(Array.isArray(data) ? data : []); setGroupError(""); } })
      .catch((requestError) => { if (active) setGroupError(requestError.message); });
    return () => { active = false; };
  }, [refreshVersion]);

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
    const next = new URLSearchParams(window.location.search);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    // Lọc theo điểm thì chỉ còn bài đã chấm.
    if ((changes.minimumScore || changes.maximumScore) && next.get("grading") === "ungraded") next.delete("grading");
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
    setGroupError("");
    setRefreshVersion((version) => version + 1);
  };

  const exerciseGroup = filters.exerciseId && groups.find((group) => group.exercises.some((exercise) => String(exercise.id) === filters.exerciseId));
  const exerciseTitle = exerciseGroup && exerciseGroup.exercises.find((exercise) => String(exercise.id) === filters.exerciseId).title;
  const hiddenCount = Number(!!filters.contentId) + Number(!!(filters.minimumScore || filters.maximumScore)) +
    Number(!!(filters.from || filters.to)) + (isMobile ? Number(!!filters.grading) + Number(!!filters.exerciseId) : 0);
  const chips = [
    filters.search && { label: `Tìm: ${filters.search}`, clear: { search: "" } },
    filters.grading && { label: `Trạng thái: ${gradingNames[filters.grading] || filters.grading}`, clear: { grading: "" } },
    filters.exerciseId && { label: `Bài dịch: ${exerciseTitle || `#${filters.exerciseId}`}`, clear: { exerciseId: "" } },
    filters.contentId && { label: `Câu #${filters.contentId}`, clear: { contentId: "" } },
    filters.userId && { label: `Học viên #${filters.userId}`, clear: { userId: "" } },
    (filters.minimumScore || filters.maximumScore) && { label: `Điểm: ${filters.minimumScore || "0"}–${filters.maximumScore || "100"}`, clear: { minimumScore: "", maximumScore: "" } },
    (filters.from || filters.to) && { label: `Ngày: ${filters.from || "…"} – ${filters.to || "…"}`, clear: { from: "", to: "" } },
  ].filter(Boolean);

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Bài nộp Translation" }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title="Bài nộp Translation" /></div>
        <div className="flex flex-wrap gap-2">
          {exerciseGroup && <Link className="admin-button" to={`/admin/translation/${exerciseGroup.id}/exercises/${filters.exerciseId}`}>Quay lại bài dịch #{filters.exerciseId}</Link>}
        </div>
      </div>
      <ErrorBox message={error} onRetry={refresh} />
      <div className="my-7">
        <div className="admin-list-filters m-0!">
          <SearchFilter key={searchReset} value={filters.search} onSearch={(search) => changeFilters({ search })} />
          <div className="hidden w-[460px] shrink-0 grid-cols-2 gap-2 min-[1000px]:grid"><FilterSelects groups={groups} filters={filters} changeFilters={changeFilters} /></div>
          <button type="button" className="admin-button" aria-expanded={filtersOpen} aria-controls="translation-filters" onClick={() => setFiltersOpen((open) => !open)}>
            <SlidersHorizontal size={15} /><span className="hidden min-[1000px]:inline">Bộ lọc nâng cao</span><span className="min-[1000px]:hidden">Bộ lọc</span>{hiddenCount > 0 && <span>({hiddenCount})</span>}
          </button>
        </div>
        {filtersOpen && <>
          <button type="button" className="fixed inset-0 z-[100] bg-black/50 min-[1000px]:hidden" aria-label="Đóng bộ lọc" tabIndex={-1} onClick={() => setFiltersOpen(false)} />
          <div ref={panel} id="translation-filters" role={isMobile ? "dialog" : "region"} aria-modal={isMobile ? true : undefined} aria-label="Bộ lọc bài nộp Translation" className="fixed inset-x-0 bottom-0 z-[101] max-h-[85dvh] overflow-y-auto rounded-t-2xl border border-[#d2d7e0] bg-white p-4 shadow-xl min-[1000px]:static min-[1000px]:mt-3 min-[1000px]:max-h-none min-[1000px]:rounded-xl min-[1000px]:shadow-none">
            <div className="mb-3 flex items-center justify-between min-[1000px]:hidden"><h2 className="m-0 text-base font-bold">Bộ lọc</h2><button type="button" className="admin-dialog-close" aria-label="Đóng bộ lọc" onClick={() => setFiltersOpen(false)}><X size={18} /></button></div>
            <div className="mb-3 grid grid-cols-2 gap-2 min-[1000px]:hidden"><FilterSelects groups={groups} filters={filters} changeFilters={changeFilters} /></div>
            <div className="grid gap-3 min-[1101px]:grid-cols-[minmax(150px,1fr)_minmax(170px,1fr)_minmax(300px,1.5fr)]">
              <label className="grid gap-1 text-[15px]! font-bold text-[#6b7080]">Mã câu dịch
                <input className="admin-field" type="number" min="1" placeholder="Ví dụ: 12" value={filters.contentId} onChange={(event) => changeFilters({ contentId: event.target.value })} />
              </label>
              <ScoreDateFilters filters={filters} changeFilters={changeFilters} maxScore={100} scoreStep={1} />
            </div>
            <button type="button" className="admin-button is-primary mt-4 w-full min-[1000px]:hidden!" onClick={() => setFiltersOpen(false)}>Xong</button>
          </div>
        </>}
        {chips.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">
          {chips.map((chip) => <button key={chip.label} type="button" className="inline-flex items-center gap-1 rounded-full bg-[#edf0f5] px-3 py-1 text-[15px]! text-[#1b1d22]" aria-label={`Xóa lọc ${chip.label}`} onClick={() => { if ("search" in chip.clear) setSearchReset((value) => value + 1); changeFilters(chip.clear); }}>{chip.label}<X size={13} /></button>)}
          <button type="button" className="min-h-9 text-[15px]! font-bold text-(--am-on-sky) underline underline-offset-3" onClick={() => { setSearchReset((value) => value + 1); changeFilters(Object.fromEntries(filterKeys.map((key) => [key, ""]))); }}>Xóa tất cả</button>
        </div>}
      </div>
      {(loading || pageData) && <section className="admin-list-table-wrap">
        {loading && !pageData ? <div className="admin-list-empty" role="status">Đang tải bài nộp...</div> : pageData?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "23%" }} />
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "11%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">Học viên</th>
                    <th scope="col">Bài dịch</th>
                    <th scope="col">Bài làm</th>
                    <th scope="col">Điểm</th>
                    <th scope="col">Kết quả</th>
                    <th scope="col">Thời gian nộp</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.items.map((item) => (
                    <tr key={item.attemptId}>
                      <td><span className="admin-list-strong">{item.studentName}</span><span className="admin-list-sub">{item.username} · {item.email}</span></td>
                      <td><span className="admin-list-name">{item.exerciseTitle}</span><span className="admin-list-sub">{[item.parentTitle, item.contentId != null && `Câu #${item.contentId}`].filter(Boolean).join(" · ")}</span></td>
                      <td><span className="line-clamp-2">{item.userResponse?.trim() || "—"}</span></td>
                      <td><strong>{isGraded(item) ? item.score : "—"}</strong></td>
                      <td><GradeBadge submission={item} /></td>
                      <td>{formatDate(item.createdAt)}</td>
                      <td><AdminRowActions>
                        <Link to={`/admin/translation/submissions/${item.attemptId}`}>Xem chi tiết <ArrowUpRight size={14} /></Link>
                        <Link to={`/admin/translation/submissions/${item.attemptId}?edit=true`} aria-label={`Sửa kết quả bài nộp ${item.attemptId}`}><Pencil size={13} /> Sửa</Link>
                      </AdminRowActions></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} totalCount={pageData.totalCount || 0} disabled={loading} onChange={changePage} />
          </>
        ) : <div className="admin-list-empty"><strong>Chưa có bài nộp phù hợp</strong>Hãy thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.</div>}
      </section>}
    </div>
  );
}
