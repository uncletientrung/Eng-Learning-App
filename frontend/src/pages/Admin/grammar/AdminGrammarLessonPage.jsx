import Toast from "../../../components/ui/Toast";
import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { AlertCircle, ArrowLeft, Bold, Heading2, Italic, List, ListOrdered, Save, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { createAdminGrammarLesson, deleteAdminGrammarLesson, getAdminGrammar, updateAdminGrammarLesson } from "../../../services/adminApi";
import GrammarDeleteDialog from "./GrammarDeleteDialog";

const input = "w-full rounded-xl border border-[#dfe3ea] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#343943] outline-none transition focus:border-[#82965d] focus:ring-2 focus:ring-[#82965d]/15 [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#eef0f4]";
const tool = "grid h-9 w-9 place-items-center rounded-lg border border-[#dfe3ea] bg-white text-[#515866] transition hover:bg-[#f1f3f7] [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#e5e7eb]";

function EditorToolButton({ label, onClick, children }) {
  return <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={`${tool} group relative`}
  >
    {children}
    <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#20242c] px-2.5 py-1.5 text-[11px] font-bold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
      {label}
    </span>
  </button>;
}

export default function AdminGrammarLessonPage() {
  const { id } = useParams(); const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isCreate = id === "new" || location.pathname.endsWith("/new") || !id;
  const requestedCategoryId = Number(searchParams.get("categoryId"));
  const [lesson, setLesson] = useState(null); const [category, setCategory] = useState(null);
  const [grammarData, setGrammarData] = useState(null);
  const [title, setTitle] = useState(""); const [order, setOrder] = useState(0); const [initialOrder, setInitialOrder] = useState(1); const [active, setActive] = useState(true);
  const [titleError, setTitleError] = useState(""); const [orderError, setOrderError] = useState("");
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false); const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(""); const [deleteComplete, setDeleteComplete] = useState(false);
  const [deletedGrammarData, setDeletedGrammarData] = useState(null);
  const editor = useEditor({ extensions: [StarterKit], content: "", editorProps: { attributes: { class: "grammar-tiptap-editor h-auto min-h-full w-full px-5 py-4 text-sm leading-7 outline-none prose max-w-none focus:outline-none", style: "height:auto;min-height:100%;width:100%;box-sizing:border-box;background-color:#ffffff;color:#343943;" } } });
  useEffect(() => {
    let alive = true;
    getAdminGrammar().then((data) => {
      if (!alive) return;
      setGrammarData(data);
      if (isCreate) {
        const selectedCategory = data.categories.find((item) => item.id === requestedCategoryId && item.parentId != null);
        const siblings = selectedCategory ? data.lessons.filter((item) => item.categoryId === selectedCategory.id) : [];
        const nextOrder = siblings.length ? Math.max(...siblings.map((item) => item.displayOrder)) + 1 : 1;
        setLesson(null); setCategory(selectedCategory || null); setTitle(""); setOrder(nextOrder); setInitialOrder(nextOrder); setActive(true); setError(""); setTitleError(""); setOrderError("");
        editor?.commands.setContent("<p></p>");
        return;
      }
      const found = data.lessons.find((item) => item.id === Number(id));
      if (!found) { setError("Không tìm thấy bài học."); return; }
      setLesson(found); setTitle(found.title); setOrder(found.displayOrder); setInitialOrder(found.displayOrder); setActive(found.isActive);
      setCategory(data.categories.find((item) => item.id === found.categoryId)); editor?.commands.setContent(found.content || "");
    }).catch((e) => alive && setError(e.message || "Không thể tải bài học." )).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [id, isCreate, requestedCategoryId, editor]);
  const save = async () => {
    if (!isCreate && !lesson) { setError("Không tìm thấy bài học."); return; }
    if (!title.trim()) { setTitleError("Nhập tên bài học."); return; }
    setTitleError("");
    if (isCreate && !category) { setError("Chưa chọn chủ đề cho bài học."); return; }
    const displayOrder = Number(order);
    if (String(order).trim() === "" || !Number.isInteger(displayOrder) || displayOrder < 0) {
      setOrderError("Nhập số nguyên từ 0 trở lên.");
      return;
    }
    setOrderError("");
    if (!window.confirm(isCreate ? "Tạo bài học mới với thông tin này?" : "Lưu các thay đổi cho bài học này?")) return;
    setSaving(true); setError("");
    try {
      const payload = { title: title.trim(), displayOrder, isActive: active, content: editor?.getHTML() || "" };
      let returnData = grammarData;
      if (isCreate) {
        const created = await createAdminGrammarLesson({ ...payload, categoryId: category.id });
        if (grammarData && created?.id) {
          const lessons = grammarData.lessons.map((item) => item.categoryId === category.id && item.displayOrder >= displayOrder
            ? { ...item, displayOrder: item.displayOrder + 1 }
            : item);
          lessons.push({ id: created.id, categoryId: category.id, ...payload });
          returnData = { ...grammarData, lessons };
        }
      } else {
        await updateAdminGrammarLesson(lesson.id, payload);
        if (grammarData) {
          const oldOrder = lesson.displayOrder;
          const lessons = grammarData.lessons.map((item) => {
            if (item.id === lesson.id) return { ...item, ...payload };
            if (item.categoryId !== lesson.categoryId) return item;
            if (displayOrder < oldOrder && item.displayOrder >= displayOrder && item.displayOrder < oldOrder)
              return { ...item, displayOrder: item.displayOrder + 1 };
            if (displayOrder > oldOrder && item.displayOrder > oldOrder && item.displayOrder <= displayOrder)
              return { ...item, displayOrder: item.displayOrder - 1 };
            return item;
          });
          returnData = { ...grammarData, lessons };
        }
      }
      navigate("/admin/grammar", { state: { notice: isCreate ? "Đã tạo bài học ngữ pháp." : "Đã lưu bài học ngữ pháp.", ...(returnData ? { grammarAdminData: returnData } : {}) } });
    } catch (e) { setError(e.message || "Không thể lưu bài học."); }
    finally { setSaving(false); }
  };
  const confirmDelete = async () => {
    if (!lesson) return false;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await deleteAdminGrammarLesson(lesson.id);
      if (grammarData) {
        setDeletedGrammarData({
          ...grammarData,
          lessons: grammarData.lessons
            .filter((item) => item.id !== lesson.id)
            .map((item) => item.categoryId === lesson.categoryId && item.displayOrder > lesson.displayOrder
              ? { ...item, displayOrder: item.displayOrder - 1 }
              : item),
        });
      }
      setDeleteComplete(true);
      return true;
    } catch (e) {
      setDeleteError(e.message || "Không thể xóa bài học.");
      return false;
    } finally {
      setDeleteBusy(false);
    }
  };
  return <section className="flex min-h-full flex-col p-4 sm:p-6 lg:p-8">
    <div className="mb-3 shrink-0"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><Link to="/admin/grammar" className="inline-flex items-center gap-2 rounded-lg border border-[#dfe3ea] bg-white px-3 py-2 text-xs font-extrabold text-[#424956] hover:bg-[#f1f3f7] [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#e5e7eb]"><ArrowLeft size={15}/>Danh sách Grammar</Link>
      {lesson && <button type="button" onClick={() => { setDeleteError(""); setDeleteOpen(true); }} disabled={saving || deleteBusy} className="inline-flex items-center gap-2 rounded-lg border border-[#f0c7cb] bg-[#fff7f7] px-3 py-2 text-xs font-extrabold text-[#a63240] transition hover:bg-[#ffebed] disabled:opacity-50 [.is-dark_&]:border-[#6b2630] [.is-dark_&]:bg-[#2e161b] [.is-dark_&]:text-[#fda4af]"><Trash2 size={15}/>Xóa bài học</button>}
    </div>
      <p className="mb-1 text-xs font-black uppercase tracking-[.16em] text-[#89909e]">{category?.name || "Grammar"}</p><AdminPageTitle title={isCreate ? "Thêm bài học" : "Chỉnh sửa bài học"} />
    </div>
    {error && <div className="mb-3 shrink-0 rounded-xl border border-[#f1c1c5] bg-[#fff4f5] p-3 text-sm text-[#a63240]" role="alert"><Toast message={error} type="error" />{error}</div>}
    {loading ? <div className="min-h-0 flex-1 rounded-2xl border border-[#e4e7ed] bg-white p-8 text-center text-sm text-[#737987]">Đang tải bài học…</div> : (lesson || isCreate) && <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className={`grid shrink-0 gap-3 rounded-2xl border border-[#e4e7ed] bg-white p-4 shadow-sm sm:grid-cols-[1fr_160px_200px] sm:p-5 [.is-dark_&]:border-[#2a2f39] [.is-dark_&]:bg-[#1f232b] ${isCreate ? "lg:grid-cols-[1fr_220px_140px_180px]" : ""}`}>
        <label className="grid gap-1.5 text-xs font-extrabold text-[#6b7080]">Tên bài học<input className={`${input} ${titleError ? "border-[#d64a56] focus:border-[#d64a56] focus:ring-[#d64a56]/15" : ""}`} value={title} onChange={(e) => { setTitle(e.target.value); setTitleError(""); }} maxLength={255} aria-invalid={Boolean(titleError)} aria-describedby={titleError ? "grammar-title-error" : undefined}/></label>
        {isCreate && <label className="grid gap-1.5 text-xs font-extrabold text-[#6b7080]">Chủ đề con<select className={input} value={category?.id ?? ""} onChange={(event) => {
          const selected = grammarData?.categories.find((item) => item.id === Number(event.target.value) && item.parentId != null) || null;
          setCategory(selected);
          const siblings = selected ? grammarData.lessons.filter((item) => item.categoryId === selected.id) : [];
          const nextOrder = siblings.length ? Math.max(...siblings.map((item) => item.displayOrder)) + 1 : 1;
          setOrder(nextOrder);
          setInitialOrder(nextOrder);
          setOrderError("");
          setError("");
        }}><option value="">Chọn chủ đề con…</option>{(grammarData?.categories || []).filter((item) => item.parentId != null).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
        <label className="grid gap-1.5 text-xs font-extrabold text-[#6b7080]">Thứ tự hiển thị<input className={`${input} ${orderError ? "border-[#d64a56] focus:border-[#d64a56] focus:ring-[#d64a56]/15" : ""}`} type="number" min="0" step="1" value={order} placeholder={`Ban đầu: ${initialOrder}`} aria-invalid={Boolean(orderError)} aria-describedby={orderError ? "grammar-order-error" : undefined} onChange={(e) => { setOrder(e.target.value); setOrderError(""); }}/></label>
        <label className="grid gap-1.5 text-xs font-extrabold text-[#6b7080]">Trạng thái<select className={input} value={active ? "true" : "false"} onChange={(e) => setActive(e.target.value === "true")}><option value="true">Đang hiển thị</option><option value="false">Đã ẩn</option></select></label>
      </div>
      <div className="flex h-[75vh] shrink-0 flex-col overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-sm [.is-dark_&]:border-[#2a2f39] [.is-dark_&]:bg-[#1f232b]">
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[#e4e7ed] bg-[#f7f8fa] p-3 [.is-dark_&]:border-[#2a2f39] [.is-dark_&]:bg-[#171a20]">
          <EditorToolButton label="Đậm" onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={16}/></EditorToolButton>
          <EditorToolButton label="Nghiêng" onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={16}/></EditorToolButton>
          <EditorToolButton label="Tiêu đề cấp 2" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={17}/></EditorToolButton>
          <EditorToolButton label="Danh sách có dấu đầu dòng" onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={16}/></EditorToolButton>
          <EditorToolButton label="Danh sách đánh số" onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={16}/></EditorToolButton>
          <span className="ml-auto text-[10px] font-bold text-[#8a909d]">TRÌNH SOẠN THẢO TIPTAP</span>
        </div>
        <EditorContent editor={editor} className="min-h-0 flex-1 overflow-y-auto bg-white" />
      </div>
      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {titleError && <div id="grammar-title-error" className="flex min-w-0 items-center gap-2 rounded-lg border border-[#f1c1c5] bg-[#fff4f5] px-3 py-2 text-xs text-[#a63240] [.is-dark_&]:border-[#6b2630] [.is-dark_&]:bg-[#2e161b] [.is-dark_&]:text-[#fda4af]" role="alert">
            <AlertCircle size={15} className="shrink-0" />
            <span><strong className="font-black">Tên bài học:</strong> {titleError}</span>
          </div>}
          {orderError && <div id="grammar-order-error" className="flex min-w-0 items-center gap-2 rounded-lg border border-[#f1c1c5] bg-[#fff4f5] px-3 py-2 text-xs text-[#a63240] [.is-dark_&]:border-[#6b2630] [.is-dark_&]:bg-[#2e161b] [.is-dark_&]:text-[#fda4af]" role="alert">
            <AlertCircle size={15} className="shrink-0" />
            <span><strong className="font-black">Thứ tự hiển thị:</strong> {orderError}</span>
          </div>}
        </div>
        <button type="button" disabled={saving} onClick={save} className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#3a4526] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#4b5b30] disabled:opacity-50"><Save size={16}/>{saving ? "Đang lưu…" : isCreate ? "Tạo bài học" : "Lưu thay đổi"}</button>
      </div>
    </div>}
    {deleteOpen && lesson && <GrammarDeleteDialog
      target={{ kind: "lesson", item: lesson }}
      details={{ childCount: 0, nestedCount: 0, lessonCount: 0 }}
      busy={deleteBusy}
      error={deleteError}
      onClose={() => {
        setDeleteOpen(false);
        if (deleteComplete) navigate("/admin/grammar", { state: deletedGrammarData ? { grammarAdminData: deletedGrammarData } : undefined });
      }}
      onConfirm={confirmDelete}
    />}
  </section>;
}
