import Toast from "../../../components/ui/Toast";
import { useCallback, useEffect, useState } from "react";
import { BookOpen, ChevronDown, Eye, EyeOff, FileText, Pencil, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import GrammarDeleteDialog from "./GrammarDeleteDialog";
import { createAdminGrammarCategory, deleteAdminGrammarCategory, deleteAdminGrammarLesson, getAdminGrammar, updateAdminGrammarCategory } from "../../../services/adminApi";

const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-[#dfe3ea] bg-white px-3 py-2 text-xs font-extrabold text-[#424956] transition hover:bg-[#f1f3f7] disabled:opacity-50 [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#e5e7eb]";
const orderInput = "w-[4.5rem] rounded-lg border border-[#dfe3ea] bg-white px-2 py-2 text-center text-xs font-bold text-[#424956] outline-none focus:border-[#82965d] [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#e5e7eb]";
const deleteButton = "inline-flex items-center justify-center gap-2 rounded-lg border border-[#f0c7cb] bg-[#fff7f7] px-3 py-2 text-xs font-extrabold text-[#a63240] transition hover:bg-[#ffebed] disabled:opacity-50 [.is-dark_&]:border-[#6b2630] [.is-dark_&]:bg-[#2e161b] [.is-dark_&]:text-[#fda4af]";
const preloadGrammarLessonEditor = () => import("./AdminGrammarLessonPage");
let grammarAdminCache = null;

function getCategoryCascade(categories, id) {
  const ids = new Set([id]);
  let found = true;
  while (found) {
    found = false;
    for (const category of categories) {
      if (category.parentId != null && ids.has(category.parentId) && !ids.has(category.id)) {
        ids.add(category.id);
        found = true;
      }
    }
  }
  return ids;
}

export default function AdminGrammarPage() {
  const location = useLocation();
  const [data, setData] = useState(() => {
    const routeData = location.state?.grammarAdminData;
    if (routeData) grammarAdminCache = routeData;
    return routeData || grammarAdminCache;
  });
  const [open, setOpen] = useState({});
  const [loading, setLoading] = useState(!data);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null);
  const [orderDrafts, setOrderDrafts] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSucceeded, setDeleteSucceeded] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "", displayOrder: 0, isActive: true });
  const [categoryCreateError, setCategoryCreateError] = useState("");
  const [categoryCreateBusy, setCategoryCreateBusy] = useState(false);
  const load = useCallback(async () => {
    const showLoading = !grammarAdminCache;
    if (showLoading) setLoading(true);
    setError(""); setOrderDrafts({});
    try {
      const freshData = await getAdminGrammar();
      grammarAdminCache = freshData;
      setData(freshData);
      setOrderDrafts({});
    } catch (e) { setError(e.message || "Không thể tải nội dung ngữ pháp."); }
    finally { setOrderDrafts({}); if (showLoading) setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const toggleStatus = async (category) => {
    setBusy(category.id);
    try {
      await updateAdminGrammarCategory(category.id, { displayOrder: category.displayOrder, isActive: !category.isActive });
      setData((current) => {
        const updated = { ...current, categories: current.categories.map((item) => item.id === category.id ? { ...item, isActive: !item.isActive } : item) };
        grammarAdminCache = updated;
        return updated;
      });
    } catch (e) { setError(e.message || "Không thể cập nhật trạng thái."); }
    finally { setBusy(null); }
  };
  const saveOrder = async (category) => {
    const rawOrder = orderDrafts[category.id] ?? category.displayOrder;
    const displayOrder = Number(rawOrder);
    if (String(rawOrder).trim() === "" || !Number.isInteger(displayOrder) || displayOrder < 0) {
      setError("Thứ tự hiển thị của “" + category.name + "” phải là số nguyên từ 0 trở lên.");
      setOrderDrafts((current) => ({ ...current, [category.id]: category.displayOrder }));
      return;
    }
    if (displayOrder === category.displayOrder) {
      setOrderDrafts((current) => { const next = { ...current }; delete next[category.id]; return next; });
      return;
    }
    setError("");
    setBusy(category.id);
    try {
      await updateAdminGrammarCategory(category.id, { displayOrder, isActive: category.isActive });
      const updated = await getAdminGrammar();
      grammarAdminCache = updated;
      setData(updated);
      setOrderDrafts((current) => { const next = { ...current }; delete next[category.id]; return next; });
    } catch (e) { setError(e.message || "Không thể cập nhật thứ tự hiển thị."); }
    finally { setBusy(null); }
  };
  const askDelete = (kind, item) => {
    setDeleteError("");
    setDeleteSucceeded(false);
    setDeleting({ kind, item });
  };
  const startCategoryCreate = (parentId) => {
    const siblings = (data?.categories || []).filter((category) => category.parentId === parentId);
    const nextOrder = siblings.length ? Math.max(...siblings.map((category) => category.displayOrder)) + 1 : 1;
    setCategoryForm({ name: "", description: "", displayOrder: nextOrder, isActive: true });
    setCategoryCreateError("");
    setCreatingCategory({ parentId });
  };
  const saveNewCategory = async (event) => {
    event.preventDefault();
    const order = Number(categoryForm.displayOrder);
    if (!categoryForm.name.trim()) { setCategoryCreateError("Nhập tên nhóm hoặc chủ đề."); return; }
    if (String(categoryForm.displayOrder).trim() === "" || !Number.isInteger(order) || order < 0) {
      setCategoryCreateError("Thứ tự hiển thị phải là số nguyên từ 0 trở lên.");
      return;
    }
    setCategoryCreateBusy(true);
    setCategoryCreateError("");
    try {
      await createAdminGrammarCategory({ ...categoryForm, name: categoryForm.name.trim(), parentId: creatingCategory.parentId, displayOrder: order });
      setCreatingCategory(null);
      await load();
    } catch (e) { setCategoryCreateError(e.message || "Không thể tạo nhóm/chủ đề."); }
    finally { setCategoryCreateBusy(false); }
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      if (deleting.kind === "category") await deleteAdminGrammarCategory(deleting.item.id);
      else await deleteAdminGrammarLesson(deleting.item.id);
      setDeleteSucceeded(true);
      return true;
    } catch (e) {
      setDeleteError(e.message || "Không thể xóa nội dung Grammar.");
      return false;
    } finally {
      setDeleteBusy(false);
    }
  };
  const roots = (data?.categories || []).filter((item) => item.parentId == null);
  const cascadeIds = deleting?.kind === "category" ? getCategoryCascade(data?.categories || [], deleting.item.id) : new Set();
  const cascadeDetails = {
    childCount: Math.max(0, cascadeIds.size - 1),
    nestedCount: Math.max(0, cascadeIds.size - 1),
    lessonCount: (data?.lessons || []).filter((lesson) => cascadeIds.has(lesson.categoryId)).length,
  };
  return <section className="min-h-full p-4 sm:p-6 lg:p-8">
    <Toast message={location.state?.notice} />
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><p className="mb-2 text-xs font-black uppercase tracking-[.16em] text-[#89909e]">Nội dung học tập</p><AdminPageTitle title="Quản lý Grammar" /><p className="mb-0 mt-2 text-sm text-[#737987]">Quản lý nhóm, chủ đề và bài học ngữ pháp.</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => startCategoryCreate(null)}><Plus size={15}/>Thêm nhóm</button>
        <button type="button" className={button} onClick={load}><RefreshCw size={15} />Tải lại</button>
      </div>
    </header>
    {error && <div className="mb-4 rounded-xl border border-[#f1c1c5] bg-[#fff4f5] p-3 text-sm text-[#a63240]" role="alert"><Toast message={error} type="error" />{error}</div>}
    {loading ? <div className="rounded-2xl border border-[#e4e7ed] bg-white p-8 text-center text-sm text-[#737987]">Đang tải danh mục ngữ pháp…</div> : roots.length === 0 ? <div className="rounded-2xl border border-[#e4e7ed] bg-white p-8 text-center text-sm text-[#737987]">Chưa có danh mục ngữ pháp.</div> : <div className="space-y-4">
      {roots.map((root) => {
        const children = data.categories.filter((item) => item.parentId === root.id);
        const isOpen = open[root.id] ?? false;
        return <article key={root.id} className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-sm [.is-dark_&]:border-[#2a2f39] [.is-dark_&]:bg-[#1f232b]">
          <div className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
            <button type="button" aria-expanded={isOpen} onClick={() => setOpen((v) => ({ ...v, [root.id]: !isOpen }))} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f1f3f7] text-[#5c6e3c] [.is-dark_&]:bg-[#2b3028]"><BookOpen size={19} /></span>
              <span className="min-w-0"><strong className="block truncate text-sm font-black text-[#1b1d22] [.is-dark_&]:text-[#eef0f4]">{root.name}</strong><small className="mt-0.5 block text-xs text-[#8a909d]">{children.length} chủ đề</small></span>
              <ChevronDown size={18} className={`ml-auto shrink-0 text-[#7a8090] transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
            </button>
            <label className="flex items-center gap-1.5 text-[10px] font-bold text-[#8a909d]" title="Nhập thứ tự rồi bấm Lưu">Thứ tự
              <input aria-label={"Thứ tự hiển thị của " + root.name} className={orderInput} type="number" min="0" step="1" value={orderDrafts[root.id] ?? root.displayOrder} disabled={busy === root.id} onChange={(event) => setOrderDrafts((current) => ({ ...current, [root.id]: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); saveOrder(root); } }} />
            </label>
            <button type="button" className={button} title="Lưu thứ tự nhóm" aria-label={"Lưu thứ tự của " + root.name} disabled={busy === root.id} onClick={() => saveOrder(root)}><Save size={14}/></button>
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${root.isActive ? "bg-[#eaf7ef] text-[#217548]" : "bg-[#f1f2f4] text-[#737987]"}`}>{root.isActive ? "ĐANG HIỂN THỊ" : "ĐÃ ẨN"}</span>
            <button type="button" className={button} disabled={busy === root.id} onClick={() => toggleStatus(root)}>{root.isActive ? <EyeOff size={15} /> : <Eye size={15} />}{root.isActive ? "Ẩn nhóm" : "Hiện nhóm"}</button>
            <button type="button" className={button} title="Thêm chủ đề con vào nhóm" onClick={() => startCategoryCreate(root.id)}><Plus size={14}/><span className="hidden sm:inline">Thêm chủ đề</span></button>
            <button type="button" className={deleteButton} title="Xóa nhóm và toàn bộ nội dung bên trong" onClick={() => askDelete("category", root)}><Trash2 size={15}/><span className="hidden sm:inline">Xóa nhóm</span></button>
          </div>
          <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><div className="overflow-hidden"><div className="border-t border-[#e9ecf1] bg-[#fafbfc] p-3 sm:p-4 [.is-dark_&]:border-[#2a2f39] [.is-dark_&]:bg-[#191c22]">
            {children.length === 0 ? <p className="m-0 rounded-xl border border-dashed border-[#dfe3ea] p-5 text-center text-xs text-[#8a909d]">Nhóm này chưa có chủ đề con.</p> : <div className="space-y-3">{children.map((child) => {
              const lessons = data.lessons.filter((lesson) => lesson.categoryId === child.id);
              return <div key={child.id} className="rounded-xl border border-[#e5e8ee] bg-white p-3 sm:p-4 [.is-dark_&]:border-[#303641] [.is-dark_&]:bg-[#20242c]">
                <div className="flex flex-wrap items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-[#f1f3f7] text-[#5c6e3c] [.is-dark_&]:bg-[#2b3028]"><FileText size={17}/></span><div className="min-w-0 flex-1"><strong className="block truncate text-sm font-extrabold text-[#343943] [.is-dark_&]:text-[#e7e9ed]">{child.name}</strong><small className="text-xs text-[#8a909d]">{lessons.length} bài học</small></div><label className="flex items-center gap-1.5 text-[10px] font-bold text-[#8a909d]" title="Nhập thứ tự rồi bấm Lưu">Thứ tự<input aria-label={"Thứ tự hiển thị của " + child.name} className={orderInput} type="number" min="0" step="1" value={orderDrafts[child.id] ?? child.displayOrder} disabled={busy === child.id} onChange={(event) => setOrderDrafts((current) => ({ ...current, [child.id]: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); saveOrder(child); } }} /></label><button type="button" className={button} title="Lưu thứ tự chủ đề" aria-label={"Lưu thứ tự của " + child.name} disabled={busy === child.id} onClick={() => saveOrder(child)}><Save size={14}/></button><span className={`rounded-full px-2.5 py-1 text-[10px] font-black ${child.isActive ? "bg-[#eaf7ef] text-[#217548]" : "bg-[#f1f2f4] text-[#737987]"}`}>{child.isActive ? "HIỂN THỊ" : "ĐÃ ẨN"}</span><button type="button" className={button} disabled={busy === child.id} onClick={() => toggleStatus(child)}>{child.isActive ? <EyeOff size={15}/> : <Eye size={15}/>}<span className="hidden sm:inline">{child.isActive ? "Ẩn chủ đề" : "Hiện chủ đề"}</span></button><Link to={`/admin/grammar/lessons/new?categoryId=${child.id}`} className={button} title="Thêm bài học" onMouseEnter={preloadGrammarLessonEditor} onFocus={preloadGrammarLessonEditor}><Plus size={14}/><span className="hidden sm:inline">Thêm bài học</span></Link><button type="button" className={deleteButton} title="Xóa chủ đề và các bài học bên trong" onClick={() => askDelete("category", child)}><Trash2 size={14}/><span className="hidden sm:inline">Xóa chủ đề</span></button></div>
                {lessons.length > 0 && <div className="mt-3 space-y-2 border-t border-[#edf0f3] pt-3 [.is-dark_&]:border-[#303641]">{lessons.map((lesson) => <div key={lesson.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f8f9fb] px-3 py-2 [.is-dark_&]:bg-[#191c22]"><span className="min-w-0 flex-1 truncate text-xs font-bold text-[#4d5360] [.is-dark_&]:text-[#d6d9df]">{lesson.title}</span><span className="text-[10px] text-[#9096a1]">#{lesson.displayOrder}</span><Link to={`/admin/grammar/lessons/${lesson.id}`} className={button} onMouseEnter={preloadGrammarLessonEditor} onFocus={preloadGrammarLessonEditor}><Pencil size={14}/>Chi tiết & sửa</Link><button type="button" className={deleteButton} title="Xóa bài học" aria-label={"Xóa bài học " + lesson.title} onClick={() => askDelete("lesson", lesson)}><Trash2 size={14}/></button></div>)}</div>}
              </div>;
            })}</div>}
          </div></div></div>
        </article>;
      })}
    </div>}
    {deleting && <GrammarDeleteDialog
      target={deleting}
      details={cascadeDetails}
      busy={deleteBusy}
      error={deleteError}
      onClose={() => {
        const shouldReload = deleteSucceeded;
        setDeleting(null);
        setDeleteError("");
        setDeleteSucceeded(false);
        if (shouldReload) load();
      }}
      onConfirm={confirmDelete}
    />}
    {creatingCategory && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#111827a8] p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !categoryCreateBusy) setCreatingCategory(null); }}>
      <form onSubmit={saveNewCategory} className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-2xl [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#1f232b]">
        <header className="border-b border-[#e9ecf1] px-5 py-4 [.is-dark_&]:border-[#343944]"><h2 className="m-0 text-base font-black text-[#1b1d22] [.is-dark_&]:text-[#eef0f4]">{creatingCategory.parentId == null ? "Thêm nhóm Grammar" : "Thêm chủ đề con"}</h2><p className="mb-0 mt-1 text-xs text-[#737987]">Nhập thông tin hiển thị của danh mục mới.</p></header>
        <div className="grid gap-4 px-5 py-5">
          {categoryCreateError && <p className="m-0 rounded-lg border border-[#f1c1c5] bg-[#fff4f5] p-3 text-xs text-[#a63240]" role="alert"><Toast message={categoryCreateError} type="error" />{categoryCreateError}</p>}
          <label className="grid gap-1.5 text-xs font-extrabold text-[#6b7080]">Tên nhóm/chủ đề<input autoFocus required maxLength={255} className="w-full rounded-xl border border-[#dfe3ea] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#343943] outline-none focus:border-[#82965d] [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#eef0f4]" value={categoryForm.name} onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))}/></label>
          <label className="grid gap-1.5 text-xs font-extrabold text-[#6b7080]">Mô tả<input maxLength={1000} className="w-full rounded-xl border border-[#dfe3ea] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#343943] outline-none focus:border-[#82965d] [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#eef0f4]" value={categoryForm.description} onChange={(event) => setCategoryForm((current) => ({ ...current, description: event.target.value }))}/></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-extrabold text-[#6b7080]">Thứ tự hiển thị<input type="number" min="0" step="1" required className="w-full rounded-xl border border-[#dfe3ea] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#343943] outline-none focus:border-[#82965d] [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#eef0f4]" value={categoryForm.displayOrder} onChange={(event) => setCategoryForm((current) => ({ ...current, displayOrder: event.target.value }))}/></label>
            <label className="grid gap-1.5 text-xs font-extrabold text-[#6b7080]">Trạng thái<select className="w-full rounded-xl border border-[#dfe3ea] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#343943] outline-none focus:border-[#82965d] [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#eef0f4]" value={categoryForm.isActive ? "true" : "false"} onChange={(event) => setCategoryForm((current) => ({ ...current, isActive: event.target.value === "true" }))}><option value="true">Đang hiển thị</option><option value="false">Đã ẩn</option></select></label>
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t border-[#e9ecf1] bg-[#f7f8fa] px-5 py-4 [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#171a20]">
          <button type="button" className={button} disabled={categoryCreateBusy} onClick={() => setCreatingCategory(null)}>Hủy</button>
          <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-[#3a4526] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#4b5b30] disabled:opacity-50" disabled={categoryCreateBusy}><Plus size={14}/>{categoryCreateBusy ? "Đang tạo…" : "Tạo danh mục"}</button>
        </footer>
      </form>
    </div>}
  </section>;
}
