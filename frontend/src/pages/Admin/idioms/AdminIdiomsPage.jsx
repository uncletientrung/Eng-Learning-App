import Toast from "../../../components/ui/Toast";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronDown, Eye, EyeOff, LoaderCircle, Pencil, Plus, Trash2, X } from "lucide-react";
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
  const closeTimer = useRef(null);
  const enterFrame = useRef(null);
  const loadTopics = useCallback(async () => {
    setTopicsLoading(true); setTopicsError(null);
    try { setTopics(await getAdminIdiomTopics()); }
    catch (failure) { setTopicsError(failure); }
    finally { setTopicsLoading(false); }
  }, []);
  useEffect(() => { loadTopics(); return () => { clearTimeout(closeTimer.current); cancelAnimationFrame(enterFrame.current); }; }, [loadTopics]);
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

  return <section className="av-page leading-6">
    <VocabularyPageHeader title="Quản lý Idioms" links={[{ label: "Idioms" }]} description="Quản lý thành ngữ theo chủ đề, cùng nghĩa và ví dụ cho người học.">
      <button type="button" className="av-button av-primary" onClick={() => openForm()}><Plus size={17} />Thêm thành ngữ</button>
    </VocabularyPageHeader>
    <VocabularyNotice message={notice} onClose={() => setNotice("")} />
    <div className="av-table-toolbar"><VocabularySearch value={search} placeholder="Tìm chủ đề hoặc thành ngữ" onSearch={searchIdioms}/><span className="av-muted">{topics.length} chủ đề</span></div>
    {(topicsLoading || topicsError) && <div className="av-card"><VocabularyLoadState loading={topicsLoading} error={topicsError} onRetry={loadTopics}/></div>}
      {!topicsLoading && !topicsError && <div className="space-y-3.5">
        {visibleTopics.map((topic) => {
          const isExpanded = !!expanded[topic.id];
          const shownIdioms = filter && idiomsByTopic[topic.id] ? topic.filteredIdioms : idiomsByTopic[topic.id];
          const shownCount = filter && idiomsByTopic[topic.id] ? topic.filteredIdioms.length : topic.idiomCount;
          return <article className={`overflow-hidden rounded-[28px] border bg-white transition-[border-color,opacity] duration-200 [.admin-layout.is-dark_&]:bg-[#1f232b] ${isExpanded ? "border-blue-300 shadow-sm [.admin-layout.is-dark_&]:border-sky-700" : "border-[#e8e8e8] [.admin-layout.is-dark_&]:border-[#343b47]"} ${topic.isActive ? "" : "opacity-80"}`} key={topic.id}>
            <div className="flex items-center gap-2 px-3 py-2.5 sm:gap-2.5 sm:px-5">
              <button className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border-0 bg-transparent p-2 text-left text-[#262626] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 [.admin-layout.is-dark_&]:text-[#eef0f4] [.admin-layout.is-dark_&]:hover:bg-[#232833]" type="button" aria-expanded={isExpanded} onClick={() => toggleTopic(topic)}>
                <span className="grid min-w-0 flex-1 gap-1"><strong className="break-words text-xl font-extrabold leading-7">{topic.name}</strong><small className="text-[15px] leading-4 text-[#808080] [.admin-layout.is-dark_&]:text-[#a1a7b3]">{shownCount} thành ngữ{!topic.isActive && <span className="ml-2 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[13px] font-bold text-slate-600 [.admin-layout.is-dark_&]:bg-[#343b47] [.admin-layout.is-dark_&]:text-slate-300">Đang ẩn</span>}</small></span><ChevronDown className={`shrink-0 text-[#808080] transition-transform duration-200 [.admin-layout.is-dark_&]:text-[#a1a7b3] ${isExpanded ? "rotate-180" : ""}`} size={19}/>
              </button>
              <button type="button" className="admin-button is-small" title={topic.isActive ? "Ẩn toàn bộ thành ngữ trong chủ đề" : "Hiển thị lại toàn bộ thành ngữ trong chủ đề"} aria-label={topic.isActive ? `Ẩn thành ngữ trong ${topic.name}` : `Hiển thị thành ngữ trong ${topic.name}`} disabled={statusUpdating[topic.id]} onClick={(event) => toggleVisibility(event, topic)}>
                {statusUpdating[topic.id] ? <LoaderCircle size={15} className="animate-spin"/> : <span>{topic.isActive ? "Ẩn chủ đề" : "Hiển thị"}</span>}
              </button>
            </div>
            <div aria-hidden={!isExpanded} inert={!isExpanded} className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><div className="min-h-0 overflow-hidden">
              {topicLoading[topic.id] && <div className="flex min-h-[70px] items-center gap-2.5 px-5 py-4 text-[15px] text-[#808080] [.admin-layout.is-dark_&]:text-[#a1a7b3]"><LoaderCircle className="animate-spin" size={19}/>Đang tải thành ngữ…</div>}
              {topicErrors[topic.id] && <div className="flex min-h-[70px] items-center gap-2.5 px-5 py-4 text-[15px] text-red-600" role="alert"><Toast message={topicErrors[topic.id].message} type="error" />{topicErrors[topic.id].message}<button type="button" className="av-reset" onClick={() => loadTopicIdioms(topic.id)}>Thử lại</button></div>}
              {!topicLoading[topic.id] && !topicErrors[topic.id] && <>
                {!shownIdioms?.length && <div className="flex min-h-[70px] items-center px-5 py-4 text-[15px] text-[#808080] [.admin-layout.is-dark_&]:text-[#a1a7b3]">{filter ? "Không có thành ngữ khớp với nội dung tìm kiếm." : "Chủ đề này chưa có thành ngữ."}</div>}
                {!!shownIdioms?.length && <div className="hidden grid-cols-[minmax(0,1fr)_auto_auto] gap-3.5 border-t border-[#e8e8e8] bg-[#fafafa] px-5 py-3 text-[13px] font-extrabold uppercase tracking-wide text-[#808080] sm:grid sm:grid-cols-[minmax(0,1fr)_160px_240px] [.admin-layout.is-dark_&]:border-[#343b47] [.admin-layout.is-dark_&]:bg-[#232833] [.admin-layout.is-dark_&]:text-[#a1a7b3]"><span>Thành ngữ</span><span className="text-center">Trạng thái</span><span className="text-left">Thao tác</span></div>}
                {shownIdioms?.map((idiom) => <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-2 border-t border-[#e8e8e8] px-2.5 py-3 sm:grid-cols-[minmax(0,1fr)_160px_240px] sm:gap-3.5 sm:px-5 sm:py-4 [.admin-layout.is-dark_&]:border-[#343b47]" key={idiom.id}>
                  <div className="col-span-2 min-w-0 sm:col-span-1"><strong className="admin-list-name">{idiom.text}</strong><div className="mt-1.5 flex flex-wrap items-center gap-2 mb-3">{idiom.phonetic && <span className="font-mono text-[15px] font-medium tracking-wide text-slate-600 [.admin-layout.is-dark_&]:text-slate-300">{idiom.phonetic}</span>}<time dateTime={idiom.createdAt || undefined} className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[14px] font-semibold leading-none text-blue-700 [.admin-layout.is-dark_&]:border-[#315d7d] [.admin-layout.is-dark_&]:bg-[#193b56] [.admin-layout.is-dark_&]:text-[#a7dcfb]"><CalendarDays size={12} aria-hidden="true"/><span>Ngày tạo · {formatCreatedAt(idiom.createdAt)}</span></time></div><p className="mb-0 mt-2 whitespace-pre-wrap text-base leading-6 text-[#30343b] [.admin-layout.is-dark_&]:text-[#e1e5eb]">{idiom.meaningVi}</p>{idiom.exampleEn && <blockquote className="mb-0 mt-2 border-l-2 border-blue-300 pl-2.5 text-[15px] italic leading-5 text-slate-600 [.admin-layout.is-dark_&]:border-sky-700 [.admin-layout.is-dark_&]:text-slate-300">{idiom.exampleEn}{idiom.exampleVi && <small className="mt-1 block text-[15px] not-italic text-slate-500 [.admin-layout.is-dark_&]:text-slate-400">{idiom.exampleVi}</small>}</blockquote>}</div>
                  <div className="flex items-start justify-center"><span className={`admin-badge ${idiom.isActive ? "admin-badge-green" : "admin-badge-red"}`}>{idiom.isActive ? "Đang hiển thị" : "Đang ẩn"}</span></div>
                  <div className="col-start-2 row-start-2 flex items-center justify-start gap-1.5 sm:col-start-3 sm:row-start-1 sm:items-start sm:gap-2"><button type="button" className="admin-button is-small" disabled={statusUpdating[`idiom-${idiom.id}`]} aria-label={`${idiom.isActive ? "Ẩn" : "Hiển thị"} ${idiom.text}`} onClick={() => toggleIdiomVisibility(idiom)}>{statusUpdating[`idiom-${idiom.id}`] ? <LoaderCircle size={15} className="animate-spin"/> : idiom.isActive ? <EyeOff size={15}/> : <Eye size={15}/>}<span>{statusUpdating[`idiom-${idiom.id}`] ? "Đang lưu…" : idiom.isActive ? "Ẩn" : "Hiển thị"}</span></button><button className="admin-button is-small is-icon" type="button" title="Chỉnh sửa" aria-label={`Chỉnh sửa ${idiom.text}`} onClick={() => openForm(idiom)}><Pencil size={14}/></button><button className="admin-button is-small is-icon is-danger" type="button" title="Xóa" aria-label={`Xóa ${idiom.text}`} onClick={() => setDeleting(idiom)}><Trash2 size={14}/></button></div>
                </div>)}
              </>}
            </div></div>
          </article>;
        })}
        {!visibleTopics.length && <div className="av-card"><VocabularyEmpty filtered={!!search}>Tạo một chủ đề Idioms để nhóm thành ngữ.</VocabularyEmpty></div>}
      </div>}
    {formOpen && createPortal(<div className={`admin-management fixed inset-0 z-[10000] grid place-items-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${formEntered ? "opacity-100" : "opacity-0"}`} onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); closeForm(); } }}>
      <form className={`my-auto flex max-h-[90dvh] w-full max-w-[680px] flex-col overflow-y-auto admin-dialog shadow-2xl transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${formEntered ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-[.985] opacity-0"}`} onSubmit={submit} aria-labelledby="ai-form-title">
        <div className="mb-5 flex items-center gap-3"><div className="min-w-0 flex-1"><h2 id="ai-form-title">{editing ? "Chỉnh sửa thành ngữ" : "Thêm thành ngữ mới"}</h2><p className="mt-1 text-[15px] text-slate-500">Thêm nghĩa và ví dụ cho thành ngữ.</p></div><button type="button" className="admin-button is-icon is-small" aria-label="Đóng" onClick={closeForm}><X size={18} /></button></div>
        {formError && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-700" role="alert"><Toast message={formError} type="error" />{formError}</div>}
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-base font-semibold sm:col-span-2"><span>Thành ngữ <span className="text-red-500">*</span></span><input className="admin-field" name="text" value={values.text} onChange={setField} required maxLength={255} placeholder="Ví dụ: a piece of cake" autoFocus/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-base font-semibold"><span>Chủ đề <span className="text-red-500">*</span></span><select className="admin-field" name="topicId" value={values.topicId} onChange={setField} required><option value="">Chọn chủ đề</option>{topics.filter((topic) => topic.isActive || topic.id === Number(values.topicId)).map((topic) => <option value={topic.id} key={topic.id}>{topic.name}</option>)}</select></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-base font-semibold"><span>Phiên âm</span><input className="admin-field" name="phonetic" value={values.phonetic} onChange={setField} maxLength={255} placeholder="/ə piːs əv keɪk/"/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-base font-semibold sm:col-span-2"><span>Nghĩa tiếng Anh <span className="text-red-500">*</span></span><textarea className="admin-field min-h-[86px] resize-y" name="meaningEn" value={values.meaningEn} onChange={setField} required rows={3}/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-base font-semibold sm:col-span-2"><span>Nghĩa tiếng Việt <span className="text-red-500">*</span></span><textarea className="admin-field min-h-[86px] resize-y" name="meaningVi" value={values.meaningVi} onChange={setField} required rows={3}/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-base font-semibold sm:col-span-2"><span>Ví dụ tiếng Anh</span><textarea className="admin-field min-h-[72px] resize-y" name="exampleEn" value={values.exampleEn} onChange={setField} rows={2}/></label>
          <label className="mb-4 flex min-w-0 flex-col gap-2 text-base font-semibold sm:col-span-2"><span>Bản dịch tiếng Việt</span><textarea className="admin-field min-h-[72px] resize-y" name="exampleVi" value={values.exampleVi} onChange={setField} rows={2}/></label>
        </div>
        <div className="mt-2 flex justify-end gap-2 border-t border-slate-200 pt-5"><button type="button" className="admin-button" disabled={saving} onClick={closeForm}>Hủy</button><button className="admin-button is-primary" disabled={saving || (!editing && !topics.some((topic) => topic.isActive))}>{saving ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Thêm thành ngữ"}</button></div>
      </form>
    </div>, document.querySelector(".admin-layout"))}
    {deleting && <VocabularyDeleteDialog item={{ type: "thành ngữ", name: deleting.text, description: "Thành ngữ sẽ bị xóa khỏi thư viện học." }} onCancel={() => setDeleting(null)} onDelete={remove}/>}
  </section>;
}
