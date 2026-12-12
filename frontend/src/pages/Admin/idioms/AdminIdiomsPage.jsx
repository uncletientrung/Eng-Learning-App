import Toast from "../../../components/ui/Toast";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronDown, Eye, EyeOff, LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { VocabularyDeleteDialog, VocabularyEmpty, VocabularyLoadState, VocabularyNotice, VocabularyPageHeader, VocabularySearch } from "../vocabulary/AdminVocabularyUi";
import { createAdminIdiom, deleteAdminIdiom, getAdminIdiomTopics, getAdminTopicIdioms, updateAdminIdiom, updateAdminIdiomStatus, updateAdminTopicStatus } from "../../../services/adminApi";
import "../vocabulary/AdminVocabulary.css";

const blank = { text: "", topicId: "", phonetic: "", meaningEn: "", meaningVi: "", exampleEn: "", exampleVi: "" };
const modalAnimationMs = 220;
const formatCreatedAt = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
};

export default function AdminIdiomsPage() {
  const [topics, setTopics] = useState([]), [topicsLoading, setTopicsLoading] = useState(true), [topicsError, setTopicsError] = useState(null);
  const [idiomsByTopic, setIdiomsByTopic] = useState({}), [expanded, setExpanded] = useState({}), [topicLoading, setTopicLoading] = useState({}), [topicErrors, setTopicErrors] = useState({});
  const [search, setSearch] = useState(""), [editing, setEditing] = useState(null), [formOpen, setFormOpen] = useState(false), [formEntered, setFormEntered] = useState(false), [formClosing, setFormClosing] = useState(false);
  const [values, setValues] = useState(blank), [saving, setSaving] = useState(false), [formError, setFormError] = useState("");
  const [deleting, setDeleting] = useState(null), [notice, setNotice] = useState(""), [statusUpdating, setStatusUpdating] = useState({});
  const [darkMode, setDarkMode] = useState(() => document.querySelector(".admin-layout")?.classList.contains("is-dark") ?? false);
  const closeTimer = useRef(null);
  const enterFrame = useRef(null);
  const loadTopics = useCallback(async () => {
    setTopicsLoading(true); setTopicsError(null);
    try { setTopics(await getAdminIdiomTopics()); }
    catch (failure) { setTopicsError(failure); }
    finally { setTopicsLoading(false); }
  }, []);
  useEffect(() => { loadTopics(); return () => { clearTimeout(closeTimer.current); cancelAnimationFrame(enterFrame.current); }; }, [loadTopics]);
  useEffect(() => {
    const layout = document.querySelector(".admin-layout");
    if (!layout) return undefined;
    setDarkMode(layout.classList.contains("is-dark"));
    const observer = new MutationObserver(() => setDarkMode(layout.classList.contains("is-dark")));
    observer.observe(layout, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  const loadTopicIdioms = useCallback(async (topicId) => {
    setTopicLoading((current) => ({ ...current, [topicId]: true })); setTopicErrors((current) => ({ ...current, [topicId]: null }));
    try { const idioms = await getAdminTopicIdioms(topicId); setIdiomsByTopic((current) => ({ ...current, [topicId]: idioms })); }
    catch (failure) { setTopicErrors((current) => ({ ...current, [topicId]: failure })); }
    finally { setTopicLoading((current) => ({ ...current, [topicId]: false })); }
  }, []);
  const toggleTopic = async (topic) => {
    const opening = !expanded[topic.id];
    setExpanded((current) => ({ ...current, [topic.id]: opening }));
    if (opening && !idiomsByTopic[topic.id] && !topicLoading[topic.id]) loadTopicIdioms(topic.id);
  };
  const openForm = (idiom = null) => {
    clearTimeout(closeTimer.current); cancelAnimationFrame(enterFrame.current); setEditing(idiom); setFormClosing(false); setFormEntered(false); setFormOpen(true);
    enterFrame.current = requestAnimationFrame(() => setFormEntered(true));
    setValues(idiom ? { text: idiom.text, topicId: String(idiom.topicId), phonetic: idiom.phonetic || "", meaningEn: idiom.meaningEn, meaningVi: idiom.meaningVi, exampleEn: idiom.exampleEn || "", exampleVi: idiom.exampleVi || "" } : { ...blank, topicId: String(topics.find((topic) => topic.isActive)?.id || "") }); setFormError("");
  };
  const closeForm = () => {
    if (saving || formClosing) return;
    setFormClosing(true); setFormEntered(false);
    closeTimer.current = setTimeout(() => { setFormOpen(false); setFormClosing(false); setEditing(null); setFormError(""); }, modalAnimationMs);
  };
  const refreshTopic = async (topicId) => { await loadTopicIdioms(topicId); await loadTopics(); };
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setFormError("");
    try {
      const payload = { ...values, topicId: Number(values.topicId) };
      if (editing) await updateAdminIdiom(editing.id, payload); else await createAdminIdiom(payload);
      const affected = new Set([Number(values.topicId), editing?.topicId].filter(Boolean));
      clearTimeout(closeTimer.current); setFormOpen(false); setFormEntered(false); setFormClosing(false); setEditing(null);
      setNotice(editing ? "Đã cập nhật thành ngữ." : "Đã thêm thành ngữ.");
      await Promise.all([...affected].map(refreshTopic));
    } catch (failure) { setFormError(failure.message); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    await deleteAdminIdiom(deleting.id);
    const topicId = deleting.topicId;
    setDeleting(null); setNotice("Đã xóa thành ngữ."); await refreshTopic(topicId);
  };
  const toggleIdiomVisibility = async (idiom) => {
    const key = `idiom-${idiom.id}`;
    setStatusUpdating((current) => ({ ...current, [key]: true }));
    try {
      await updateAdminIdiomStatus(idiom.id, !idiom.isActive);
      setIdiomsByTopic((current) => ({ ...current, [idiom.topicId]: current[idiom.topicId].map((item) => item.id === idiom.id ? { ...item, isActive: !item.isActive } : item) }));
      setNotice(idiom.isActive ? `Đã ẩn “${idiom.text}”.` : `Đã hiển thị “${idiom.text}”.`);
    } catch (failure) { setNotice(failure.message); }
    finally { setStatusUpdating((current) => ({ ...current, [key]: false })); }
  };
  const toggleVisibility = async (event, topic) => {
    event.stopPropagation(); setStatusUpdating((current) => ({ ...current, [topic.id]: true }));
    try { await updateAdminTopicStatus(topic.id, !topic.isActive); setTopics((current) => current.map((item) => item.id === topic.id ? { ...item, isActive: !item.isActive } : item)); setNotice(topic.isActive ? `Đã ẩn các thành ngữ trong “${topic.name}”.` : `Đã hiển thị lại các thành ngữ trong “${topic.name}”.`); }
    catch (failure) { setNotice(failure.message); }
    finally { setStatusUpdating((current) => ({ ...current, [topic.id]: false })); }
  };
  const searchIdioms = (value) => {
    setSearch(value);
    if (value.trim()) topics.forEach((topic) => { if (!idiomsByTopic[topic.id] && !topicLoading[topic.id]) loadTopicIdioms(topic.id); });
  };
  const setField = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  const filter = search.trim().toLocaleLowerCase();
  const visibleTopics = topics.map((topic) => ({ ...topic, filteredIdioms: (idiomsByTopic[topic.id] || []).filter((idiom) => !filter || [idiom.text, idiom.meaningVi, idiom.meaningEn, topic.name].some((value) => value?.toLocaleLowerCase().includes(filter))) }))
    .filter((topic) => !filter || topic.name.toLocaleLowerCase().includes(filter) || topic.filteredIdioms.length > 0);

  return <section className="av-page mx-auto w-full max-w-[1440px] text-sm leading-6">
    <VocabularyPageHeader title="Quản lý Idioms" links={[{ label: "Idioms" }]} description="Quản lý thành ngữ theo chủ đề, cùng nghĩa và ví dụ cho người học.">
      <button type="button" className="av-button av-primary" onClick={() => openForm()}><Plus size={17} />Thêm thành ngữ</button>
    </VocabularyPageHeader>
    <VocabularyNotice message={notice} onClose={() => setNotice("")} />
    <div className="av-card mb-[22px] overflow-hidden rounded-lg border border-[#e8e8e8] bg-white [.admin-layout.is-dark_&]:border-[#343b47] [.admin-layout.is-dark_&]:bg-[#1f232b]">
      <div className="av-table-toolbar"><VocabularySearch value={search} placeholder="Tìm chủ đề hoặc thành ngữ" onSearch={searchIdioms}/><span className="av-muted">{topics.length} chủ đề</span></div>
      <VocabularyLoadState loading={topicsLoading} error={topicsError} onRetry={loadTopics}/>
      {!topicsLoading && !topicsError && <div className="space-y-2.5 px-2.5 pb-3.5 sm:px-[18px] sm:pb-[18px]">
        {visibleTopics.map((topic) => {
          const isExpanded = !!expanded[topic.id];
          const shownIdioms = filter && idiomsByTopic[topic.id] ? topic.filteredIdioms : idiomsByTopic[topic.id];
          const shownCount = filter && idiomsByTopic[topic.id] ? topic.filteredIdioms.length : topic.idiomCount;
          return <article className={`overflow-hidden rounded-xl border bg-white transition-[border-color,box-shadow,opacity] duration-200 hover:shadow-md [.admin-layout.is-dark_&]:bg-[#1f232b] ${isExpanded ? "border-blue-300 shadow-sm [.admin-layout.is-dark_&]:border-sky-700" : "border-[#e8e8e8] [.admin-layout.is-dark_&]:border-[#343b47]"} ${topic.isActive ? "" : "opacity-80"}`} key={topic.id}>
            <div className="flex items-center gap-2 px-2 py-1.5 sm:gap-2.5 sm:pr-3">
              <button className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border-0 bg-transparent p-2 text-left text-[#262626] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 [.admin-layout.is-dark_&]:text-[#eef0f4] [.admin-layout.is-dark_&]:hover:bg-[#232833]" type="button" aria-expanded={isExpanded} onClick={() => toggleTopic(topic)}>
                <span className="grid min-w-0 flex-1 gap-1"><strong className="break-words text-sm font-bold leading-5">{topic.name}</strong><small className="text-xs leading-4 text-[#808080] [.admin-layout.is-dark_&]:text-[#a1a7b3]">{shownCount} thành ngữ{!topic.isActive && <span className="ml-2 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 [.admin-layout.is-dark_&]:bg-[#343b47] [.admin-layout.is-dark_&]:text-slate-300">Đang ẩn</span>}</small></span><ChevronDown className={`shrink-0 text-[#808080] transition-transform duration-200 [.admin-layout.is-dark_&]:text-[#a1a7b3] ${isExpanded ? "rotate-180" : ""}`} size={19}/>
              </button>
              <button type="button" className={`inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors hover:-translate-y-px disabled:cursor-wait disabled:opacity-60 ${topic.isActive ? "border-amber-500/25 bg-amber-500/10 text-amber-700 hover:border-amber-500/50 [.admin-layout.is-dark_&]:text-amber-300" : "border-emerald-600/25 bg-emerald-600/10 text-emerald-700 hover:border-emerald-600/50 [.admin-layout.is-dark_&]:text-emerald-300"}`} title={topic.isActive ? "Ẩn toàn bộ thành ngữ trong chủ đề" : "Hiển thị lại toàn bộ thành ngữ trong chủ đề"} aria-label={topic.isActive ? `Ẩn thành ngữ trong ${topic.name}` : `Hiển thị thành ngữ trong ${topic.name}`} disabled={statusUpdating[topic.id]} onClick={(event) => toggleVisibility(event, topic)}>
                {statusUpdating[topic.id] ? <LoaderCircle size={15} className="animate-spin"/> : <span>{topic.isActive ? "Ẩn chủ đề" : "Hiển thị"}</span>}
              </button>
            </div>
            <div aria-hidden={!isExpanded} inert={!isExpanded} className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><div className="min-h-0 overflow-hidden">
              {topicLoading[topic.id] && <div className="flex min-h-[70px] items-center gap-2.5 px-5 py-4 text-xs text-[#808080] [.admin-layout.is-dark_&]:text-[#a1a7b3]"><LoaderCircle className="animate-spin" size={19}/>Đang tải thành ngữ…</div>}
              {topicErrors[topic.id] && <div className="flex min-h-[70px] items-center gap-2.5 px-5 py-4 text-xs text-red-600" role="alert"><Toast message={topicErrors[topic.id].message} type="error" />{topicErrors[topic.id].message}<button type="button" className="av-reset" onClick={() => loadTopicIdioms(topic.id)}>Thử lại</button></div>}
              {!topicLoading[topic.id] && !topicErrors[topic.id] && <>
                {!shownIdioms?.length && <div className="flex min-h-[70px] items-center px-5 py-4 text-xs text-[#808080] [.admin-layout.is-dark_&]:text-[#a1a7b3]">{filter ? "Không có thành ngữ khớp với nội dung tìm kiếm." : "Chủ đề này chưa có thành ngữ."}</div>}
                {!!shownIdioms?.length && <div className="hidden grid-cols-[minmax(0,1fr)_auto_auto] gap-3.5 border-t border-[#e8e8e8] bg-[#fafafa] px-5 py-3 text-[10px] font-extrabold uppercase tracking-wide text-[#808080] sm:grid sm:grid-cols-[minmax(0,1fr)_220px_205px] [.admin-layout.is-dark_&]:border-[#343b47] [.admin-layout.is-dark_&]:bg-[#232833] [.admin-layout.is-dark_&]:text-[#a1a7b3]"><span>Thành ngữ</span><span className="text-center">Trạng thái</span><span className="text-left">Thao tác</span></div>}
                {shownIdioms?.map((idiom) => <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-2 border-t border-[#e8e8e8] px-2.5 py-3 sm:grid-cols-[minmax(0,1fr)_220px_205px] sm:gap-3.5 sm:px-5 sm:py-4 [.admin-layout.is-dark_&]:border-[#343b47]" key={idiom.id}>
                  <div className="col-span-2 min-w-0 sm:col-span-1"><strong className="block text-[15px] font-bold leading-6 text-[#262626] [.admin-layout.is-dark_&]:text-[#f2f4f7]">{idiom.text}</strong><div className="mt-1.5 flex flex-wrap items-center gap-2 mb-3">{idiom.phonetic && <span className="font-mono text-[13px] font-medium tracking-wide text-slate-600 [.admin-layout.is-dark_&]:text-slate-300">{idiom.phonetic}</span>}<time dateTime={idiom.createdAt || undefined} className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold leading-none text-blue-700 [.admin-layout.is-dark_&]:border-[#315d7d] [.admin-layout.is-dark_&]:bg-[#193b56] [.admin-layout.is-dark_&]:text-[#a7dcfb]"><CalendarDays size={12} aria-hidden="true"/><span>Ngày tạo · {formatCreatedAt(idiom.createdAt)}</span></time></div><p className="mb-0 mt-2 whitespace-pre-wrap text-sm leading-6 text-[#30343b] [.admin-layout.is-dark_&]:text-[#e1e5eb]">{idiom.meaningVi}</p>{idiom.exampleEn && <blockquote className="mb-0 mt-2 border-l-2 border-blue-300 pl-2.5 text-[13px] italic leading-5 text-slate-600 [.admin-layout.is-dark_&]:border-sky-700 [.admin-layout.is-dark_&]:text-slate-300">{idiom.exampleEn}{idiom.exampleVi && <small className="mt-1 block text-xs not-italic text-slate-500 [.admin-layout.is-dark_&]:text-slate-400">{idiom.exampleVi}</small>}</blockquote>}</div>
                  <div className="flex items-start justify-center"><span className={`inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-bold ${idiom.isActive ? "text-emerald-700 [.admin-layout.is-dark_&]:text-emerald-300" : "text-red-700 [.admin-layout.is-dark_&]:text-red-300"}`}><span className={`h-2.5 w-2.5 rounded-full ${idiom.isActive ? "bg-emerald-500" : "bg-red-500"}`} aria-hidden="true"/>{idiom.isActive ? "Đang hiển thị" : "Đang ẩn"}</span></div>
                  <div className="col-start-2 row-start-2 flex items-center justify-start gap-1.5 sm:col-start-3 sm:row-start-1 sm:items-start sm:gap-2"><button type="button" className={`inline-flex min-h-[30px] items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors hover:-translate-y-px disabled:cursor-wait disabled:opacity-60 ${idiom.isActive ? "border-amber-500/25 bg-amber-500/10 text-amber-700 hover:border-amber-500/50 [.admin-layout.is-dark_&]:text-amber-300" : "border-emerald-600/25 bg-emerald-600/10 text-emerald-700 hover:border-emerald-600/50 [.admin-layout.is-dark_&]:text-emerald-300"}`} disabled={statusUpdating[`idiom-${idiom.id}`]} aria-label={`${idiom.isActive ? "Ẩn" : "Hiển thị"} ${idiom.text}`} onClick={() => toggleIdiomVisibility(idiom)}>{statusUpdating[`idiom-${idiom.id}`] ? <LoaderCircle size={15} className="animate-spin"/> : idiom.isActive ? <EyeOff size={15}/> : <Eye size={15}/>}<span>{statusUpdating[`idiom-${idiom.id}`] ? "Đang lưu…" : idiom.isActive ? "Ẩn" : "Hiển thị"}</span></button><button className="av-icon-button inline-flex h-[30px] w-[30px] items-center justify-center rounded-md border border-[#e8e8e8] bg-white p-0 text-[#262626] transition-colors hover:border-blue-400 hover:text-blue-600 [.admin-layout.is-dark_&]:border-[#343b47] [.admin-layout.is-dark_&]:bg-[#1f232b] [.admin-layout.is-dark_&]:text-[#eef0f4]" type="button" title="Chỉnh sửa" aria-label={`Chỉnh sửa ${idiom.text}`} onClick={() => openForm(idiom)}><Pencil size={14}/></button><button className="av-icon-button av-delete inline-flex h-[30px] w-[30px] items-center justify-center rounded-md border border-[#e8e8e8] bg-white p-0 text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 [.admin-layout.is-dark_&]:border-[#343b47] [.admin-layout.is-dark_&]:bg-[#1f232b]" type="button" title="Xóa" aria-label={`Xóa ${idiom.text}`} onClick={() => setDeleting(idiom)}><Trash2 size={14}/></button></div>
                </div>)}
              </>}
            </div></div>
          </article>;
        })}
        {!visibleTopics.length && <VocabularyEmpty filtered={!!search}>Tạo một chủ đề Idioms để nhóm thành ngữ.</VocabularyEmpty>}
      </div>}
    </div>
    {formOpen && createPortal(<div className={`fixed inset-0 z-[10000] grid place-items-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${formEntered ? "opacity-100" : "opacity-0"}`} onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); closeForm(); } }}>
      <form className={`my-auto flex max-h-[90dvh] w-full max-w-[680px] flex-col overflow-y-auto rounded-[18px] border p-5 shadow-2xl transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none sm:p-6 ${darkMode ? "border-[#343b47] bg-[#1f232b] text-[#eef0f4]" : "border-[#e8e8e8] bg-white text-[#262626]"} ${formEntered ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-[.985] opacity-0"}`} style={{ colorScheme: darkMode ? "dark" : "light", fontFamily: '"AdminNunito", "Quicksand", ui-sans-serif, system-ui, sans-serif' }} onSubmit={submit} aria-labelledby="ai-form-title">
        <div className="mb-5 flex items-center gap-3"><div className="min-w-0 flex-1"><h2 id="ai-form-title" className="m-0 text-xl font-bold tracking-tight">{editing ? "Chỉnh sửa thành ngữ" : "Thêm thành ngữ mới"}</h2><p className={`mt-1 text-xs ${darkMode ? "text-[#a1a7b3]" : "text-[#808080]"}`}>Thêm nghĩa và ví dụ cho thành ngữ.</p></div><button type="button" className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border bg-transparent text-xl transition-colors ${darkMode ? "border-[#343b47] text-slate-200 hover:bg-[#343b47]" : "border-[#e8e8e8] text-slate-600 hover:bg-slate-50"}`} aria-label="Đóng" onClick={closeForm}>×</button></div>
        {formError && <div className={`mb-4 rounded-lg border px-3 py-2 text-xs ${darkMode ? "border-red-900/60 bg-red-950/40 text-red-200" : "border-red-200 bg-red-50 text-red-700"}`} role="alert"><Toast message={formError} type="error" />{formError}</div>}
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-sm font-semibold sm:col-span-2"><span>Thành ngữ <span className="text-red-500">*</span></span><input className={`min-h-10 w-full rounded-[10px] border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${darkMode ? "border-[#343b47] bg-[#232833] text-[#eef0f4] placeholder:text-[#a1a7b3]" : "border-[#e8e8e8] bg-white text-[#262626] placeholder:text-[#808080]"}`} name="text" value={values.text} onChange={setField} required maxLength={255} placeholder="Ví dụ: a piece of cake" autoFocus/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-sm font-semibold"><span>Chủ đề <span className="text-red-500">*</span></span><select className={`min-h-10 w-full rounded-[10px] border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${darkMode ? "border-[#343b47] bg-[#232833] text-[#eef0f4]" : "border-[#e8e8e8] bg-white text-[#262626]"}`} name="topicId" value={values.topicId} onChange={setField} required><option value="">Chọn chủ đề</option>{topics.filter((topic) => topic.isActive || topic.id === Number(values.topicId)).map((topic) => <option value={topic.id} key={topic.id}>{topic.name}</option>)}</select></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-sm font-semibold"><span>Phiên âm</span><input className={`min-h-10 w-full rounded-[10px] border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${darkMode ? "border-[#343b47] bg-[#232833] text-[#eef0f4] placeholder:text-[#a1a7b3]" : "border-[#e8e8e8] bg-white text-[#262626] placeholder:text-[#808080]"}`} name="phonetic" value={values.phonetic} onChange={setField} maxLength={255} placeholder="/ə piːs əv keɪk/"/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-sm font-semibold sm:col-span-2"><span>Nghĩa tiếng Anh <span className="text-red-500">*</span></span><textarea className={`min-h-[86px] w-full resize-y rounded-[10px] border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${darkMode ? "border-[#343b47] bg-[#232833] text-[#eef0f4]" : "border-[#e8e8e8] bg-white text-[#262626]"}`} name="meaningEn" value={values.meaningEn} onChange={setField} required rows={3}/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-sm font-semibold sm:col-span-2"><span>Nghĩa tiếng Việt <span className="text-red-500">*</span></span><textarea className={`min-h-[86px] w-full resize-y rounded-[10px] border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${darkMode ? "border-[#343b47] bg-[#232833] text-[#eef0f4]" : "border-[#e8e8e8] bg-white text-[#262626]"}`} name="meaningVi" value={values.meaningVi} onChange={setField} required rows={3}/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-sm font-semibold sm:col-span-2"><span>Ví dụ tiếng Anh</span><textarea className={`min-h-[72px] w-full resize-y rounded-[10px] border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${darkMode ? "border-[#343b47] bg-[#232833] text-[#eef0f4]" : "border-[#e8e8e8] bg-white text-[#262626]"}`} name="exampleEn" value={values.exampleEn} onChange={setField} rows={2}/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-sm font-semibold sm:col-span-2"><span>Bản dịch tiếng Việt</span><textarea className={`min-h-[72px] w-full resize-y rounded-[10px] border px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 ${darkMode ? "border-[#343b47] bg-[#232833] text-[#eef0f4]" : "border-[#e8e8e8] bg-white text-[#262626]"}`} name="exampleVi" value={values.exampleVi} onChange={setField} rows={2}/></label>
        </div>
        <div className={`mt-2 flex justify-end gap-2 border-t pt-4 ${darkMode ? "border-[#343b47]" : "border-[#e8e8e8]"}`}><button type="button" className={`min-h-10 rounded-[10px] border px-3 text-xs font-bold transition-colors disabled:opacity-50 ${darkMode ? "border-[#343b47] bg-[#1f232b] text-[#eef0f4] hover:bg-[#343b47]" : "border-[#e8e8e8] bg-white text-[#262626] hover:bg-slate-50"}`} disabled={saving} onClick={closeForm}>Hủy</button><button className="min-h-10 rounded-[10px] border border-blue-600 bg-blue-600 px-3 text-xs font-bold text-white shadow-sm transition-colors hover:border-blue-700 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50" disabled={saving || (!editing && !topics.some((topic) => topic.isActive))}>{saving ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Thêm thành ngữ"}</button></div>
      </form>
    </div>, document.body)}
    {deleting && <VocabularyDeleteDialog item={{ type: "thành ngữ", name: deleting.text, description: "Thành ngữ sẽ bị xóa khỏi thư viện học." }} onCancel={() => setDeleting(null)} onDelete={remove}/>}
  </section>;
}
