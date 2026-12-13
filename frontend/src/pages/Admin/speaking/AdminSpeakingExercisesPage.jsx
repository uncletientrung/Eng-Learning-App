import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useState } from "react";
import { ArrowUpRight, Mic, Plus, RefreshCw, Search, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { deleteAdminSpeakingExercise, getAdminSpeakingExercises, updateAdminSpeakingExerciseStatus } from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";

const typeNames = {
  INTRODUCTION_INTERVIEW: "Part 1",
  TOPIC: "Part 2",
  TOPIC_DISCUSS: "Part 3",
};

export default function AdminSpeakingExercisesPage() {
  const [data, setData] = useState(null);
  const [topics, setTopics] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [topicId, setTopicId] = useState("");
  const [speakingType, setSpeakingType] = useState("");
  const [isActive, setIsActive] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const sorting = useAdminTableSort(() => { setPage(1); setError(""); });
  const { sortBy, sortDirection } = sorting;

  useEffect(() => {
    let active = true;
    getAdminSpeakingExercises({ sortBy, sortDirection,
      page,
      pageSize,
      search,
      topicId,
      speakingType,
      isActive,
    })
      .then((result) => { if (active) setData(result); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, pageSize, sortBy, sortDirection, search, topicId, speakingType, isActive, refreshVersion]);

  useEffect(() => {
    let active = true;
    getTopicByModule("SPEAKING")
      .then((result) => { if (active) setTopics(Array.isArray(result) ? result : []); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, []);

  async function toggleActive(exercise) {
    setBusyId(exercise.id);
    setError("");
    setNotice("");
    try {
      await updateAdminSpeakingExerciseStatus(exercise.id, !exercise.isActive);
      setNotice(`Đã ${exercise.isActive ? "ngừng hoạt động" : "kích hoạt"} đề Speaking.`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
      setLoading(false);
    }
  }

  async function removeExercise(exercise) {
    if (!window.confirm(`Xóa đề "${exercise.title}"? Đề đã có bài làm sẽ không thể xóa.`)) return;
    setBusyId(exercise.id);
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await deleteAdminSpeakingExercise(exercise.id);
      setNotice("Đã xóa đề Speaking.");
      if (page > 1 && data?.items.length === 1) {
        setPage((current) => current - 1);
      } else {
        setRefreshVersion((version) => version + 1);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
      setLoading(false);
    }
  }
  const controlClass = [
    "h-10 min-w-0 rounded-[10px] border border-[#d2d7e0] bg-white px-[11px] text-xs! text-[#1b1d22] placeholder:text-[#9aa0ad]",
    "focus-visible:outline-2 focus-visible:outline-offset-2",
    "focus-visible:outline-[#4f7cf7]",
  ].join(" ");

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <AdminPageTitle title="Quản lý đề Speaking" />
        </div>
        <Link to="/admin/speaking/create" className="
          inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-[#4f7cf7] px-4
          text-xs font-extrabold text-white no-underline hover:bg-[#3d68d8]
        "><Plus size={16} />Thêm đề Speaking</Link>
      </header>
      <Toast message={notice} onClose={() => setNotice("")} />
      {error && <div className="
        mb-3 rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-4 py-3 text-xs
        text-[#a63240]
      " role="alert"><Toast message={error} type="error" /><p className="mt-0">{error}</p><button type="button" className="
        inline-flex items-center gap-2 rounded-lg border border-[#e4e7ed] bg-white
        px-3 py-2 font-bold
      " onClick={() => setRefreshVersion((version) => version + 1)}><RefreshCw size={14} />Thử lại</button></div>}
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="relative min-w-[220px] flex-1 [&_input]:pl-[37px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7080]" size={16} /><input className={`${controlClass} w-full`} aria-label="Tìm đề hoặc chủ đề" placeholder="Tìm đề hoặc chủ đề..." value={search} onChange={(event) => { setLoading(true); setError(""); setPage(1); setSearch(event.target.value); }} /></label>
        <select className={controlClass} aria-label="Lọc chủ đề" value={topicId} onChange={(event) => { setLoading(true); setError(""); setPage(1); setTopicId(event.target.value); }}><option value="">Tất cả chủ đề</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select>
        <select className={controlClass} aria-label="Lọc Part" value={speakingType} onChange={(event) => { setLoading(true); setError(""); setPage(1); setSpeakingType(event.target.value); }}><option value="">Tất cả Part</option>{Object.entries(typeNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
        <select className={controlClass} aria-label="Lọc trạng thái" value={isActive} onChange={(event) => { setLoading(true); setError(""); setPage(1); setIsActive(event.target.value); }}><option value="">Mọi trạng thái</option><option value="true">Đang hoạt động</option><option value="false">Đã ẩn</option></select>
      </div>
      <section className="
        min-w-0 overflow-hidden rounded-2xl border border-[#d2d7e0] bg-white
        shadow-[0_7px_22px_#17203308]
      ">
        {loading ? (
          <div className="
            rounded-xl border border-[#d2d7e0] bg-white px-[15px] py-[35px] text-center
            text-xs text-[#6b7080]
          " role="status">Đang tải đề Speaking...</div>
        ) : data?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table admin-table-speaking
                w-full min-w-[900px] border-collapse text-left text-xs
                [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-[#e4e7ed]
                [&_th]:bg-[#f1f3f7] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-xs!
                [&_th]:font-black [&_th]:tracking-[.04em] [&_th]:text-[#6b7080]
                [&_th:first-child]:rounded-tl-[10px] [&_th:last-child]:rounded-tr-[10px]
                [&_td]:border-b [&_td]:border-[#e4e7ed] [&_td]:px-[14px] [&_td]:py-3
                [&_td]:align-middle [&_tbody_tr:last-child_td]:border-b-0
                [&_tbody_tr:hover]:bg-[#f7f8fb]
              ">
                <colgroup>
                  <col style={{ width: "4%" }} />
                  <col style={{ width: "5%" }} />
                  <col style={{ width: "25%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "6%" }} />
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "29%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">STT</th>
                    <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                    <AdminSortHeader column="title" {...sorting}>Tiêu đề</AdminSortHeader>
                    <th scope="col">Chủ đề</th>
                    <th scope="col">Part</th>
                    <AdminSortHeader column="questionCount" {...sorting}>Câu hỏi</AdminSortHeader>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((exercise, index) => (
                  <tr key={exercise.id}>
                    <td>{(page - 1) * pageSize + index + 1}</td>
                    <td>#{exercise.id}</td>
                    <td><Link className="
                      block max-w-[320px] overflow-hidden text-ellipsis whitespace-nowrap
                      text-xs! font-extrabold! text-[#355fc8] no-underline hover:underline
                    " to={`/admin/speaking/${exercise.id}`}>{exercise.title}</Link><span className="mt-0.5 block text-[10px] text-[#6b7080]">{exercise.submissionCount} bài nộp</span></td>
                    <td>{exercise.topicName}</td>
                    <td><span className="admin-badge">{typeNames[exercise.speakingType] || exercise.speakingType}</span></td>
                    <td><span className="admin-badge">{exercise.questionCount} câu</span></td>
                    <td><span className={`admin-badge
                      inline-flex min-h-[23px] items-center whitespace-nowrap rounded-full px-2 py-[3px] text-[9px] font-black ${exercise.isActive ? "bg-[#e7f7ee] text-[#188452]" : "bg-[#fce9eb] text-[#b63a48]"}
                    `}>{exercise.isActive ? "Hoạt động" : "Đã ẩn"}</span></td>
                    <td>
                    <AdminRowActions>
                      <Link className="
                        inline-flex min-h-[39px] shrink-0 cursor-pointer items-center justify-center
                        gap-[7px] rounded-[10px] border border-[#4f7cf7] bg-[#4f7cf7]
                        px-2 py-[5px] text-[10px] font-extrabold text-white no-underline
                        whitespace-nowrap shadow-[0_3px_8px_#315fc52e]
                        hover:translate-y-[-1px] hover:border-[#3d68d8]
                        hover:bg-[#3d68d8] hover:shadow-[0_5px_12px_#315fc545]
                        focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-[#4f7cf7]
                      " to={`/admin/speaking/${exercise.id}`}>Xem chi tiết <ArrowUpRight size={14} /></Link>
                      <Link className={`
                        inline-flex min-h-[30px] shrink-0 cursor-pointer items-center justify-center
                        gap-1 rounded-[8px] border border-[#d8e2ff] bg-[#f3f6ff] px-2 py-[5px]
                        text-[10px] font-extrabold text-[#315fc5] no-underline hover:bg-[#e8eeff]
                        focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-[#4f7cf7] ${exercise.submissionCount ? "pointer-events-none opacity-55" : ""}
                      `} aria-disabled={exercise.submissionCount > 0} title={exercise.submissionCount ? "Đề có bài làm nên không thể sửa để bảo toàn lịch sử." : "Chỉnh sửa đề"} to={`/admin/speaking/edit/${exercise.id}`}><Mic size={13} />Sửa</Link>
                      <button type="button" disabled={busyId === exercise.id} onClick={() => toggleActive(exercise)} className="
                        inline-flex min-h-[30px] shrink-0 cursor-pointer items-center justify-center
                        gap-1 rounded-[8px] border border-[#e4e7ed] bg-white px-2 py-[5px]
                        text-[10px] font-extrabold text-[#1b1d22] hover:bg-[#f1f3f7]
                        focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-[#4f7cf7] disabled:cursor-not-allowed
                        disabled:opacity-55
                      ">{exercise.isActive ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}{exercise.isActive ? "Ẩn" : "Hiện"}</button>
                      <button type="button" className="
                        inline-flex min-h-[30px] shrink-0 cursor-pointer items-center justify-center
                        gap-1 rounded-[8px] border border-[#f1c1c5] bg-white px-2 py-[5px]
                        text-[10px] font-extrabold text-[#a63240] hover:bg-[#fff4f5]
                        focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-[#4f7cf7] disabled:cursor-not-allowed
                        disabled:opacity-55
                      " disabled={busyId === exercise.id || exercise.submissionCount > 0} title={exercise.submissionCount ? "Không thể xóa đề đã có bài làm" : undefined} onClick={() => removeExercise(exercise)}><Trash2 size={13} /> Xóa</button>
                    </AdminRowActions></td>
                  </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} totalCount={(data?.totalCount || 0)} disabled={loading} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); setLoading(true); }} />
          </>
        ) : (
          <div className="
            rounded-xl border border-[#d2d7e0] bg-white px-[15px] py-[35px] text-center
            text-xs text-[#6b7080]
          "><strong className="mb-1 block text-[#1b1d22]">Không tìm thấy đề Speaking</strong>Thử đổi bộ lọc hoặc tạo đề mới.</div>
        )}
      </section>
    </div>
  );
}
