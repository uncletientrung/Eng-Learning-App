import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { fieldLabelClass, pageHeaderClass } from "../../../components/admin/adminUtils";
import { useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { ArrowLeft, Bold, Heading2, Italic, List, ListOrdered, Save, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createAdminGrammarLesson, deleteAdminGrammarLesson, updateAdminGrammarLesson } from "../../../services/adminApi";
import { categoryTrail, findCategory, getLessons, nextOrder, refreshGrammarCache, useGrammarData } from "./grammarData";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";

const tools = [
  { label: "Đậm", icon: Bold, run: (chain) => chain.toggleBold() },
  { label: "Nghiêng", icon: Italic, run: (chain) => chain.toggleItalic() },
  { label: "Tiêu đề cấp 2", icon: Heading2, run: (chain) => chain.toggleHeading({ level: 2 }) },
  { label: "Danh sách có dấu đầu dòng", icon: List, run: (chain) => chain.toggleBulletList() },
  { label: "Danh sách đánh số", icon: ListOrdered, run: (chain) => chain.toggleOrderedList() },
];

export default function AdminGrammarLessonPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { data, error, reload } = useGrammarData({ fresh: true });
  const lesson = id ? data?.lessons.find((item) => item.id === Number(id)) ?? null : null;
  const requested = findCategory(data, lesson?.categoryId ?? searchParams.get("categoryId"));
  const topic = requested?.parentId != null ? requested : null;
  const missing = data && id && !lesson;

  if (!data || missing) return (
    <div>
      <AdminBreadcrumb items={[{ label: "Grammar", to: "/admin/grammar" }, { label: id ? "" : "Thêm bài học" }]} />
      {error || missing
        ? <AdminErrorBox message={error || "Không tìm thấy bài học."} onRetry={reload}><Link className="admin-button" to={listUrl("/admin/grammar")}><ArrowLeft size={15} /> Danh sách</Link></AdminErrorBox>
        : <div className="admin-list-empty admin-detail-card" role="status">Đang tải bài học...</div>}
    </div>
  );
  return <LessonForm key={id ?? "new"} data={data} lesson={lesson} initialTopic={topic} />;
}

function LessonForm({ data, lesson, initialTopic }) {
  const ask = useAdminConfirm();
  const navigate = useNavigate();
  const markDirty = useUnsavedForm();
  const [topicId, setTopicId] = useState(String(initialTopic?.id ?? ""));
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [order, setOrder] = useState(String(lesson?.displayOrder ?? (initialTopic ? nextOrder(getLessons(data, initialTopic.id)) : 1)));
  const [active, setActive] = useState(String(lesson?.isActive ?? true));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editor = useEditor({
    extensions: [StarterKit],
    content: lesson?.content || "<p></p>",
    editorProps: { attributes: { "aria-label": "Nội dung bài học", class: "grammar-tiptap-editor prose min-h-full w-full max-w-none px-5 py-4 text-base leading-7 outline-none" } },
  });

  const backUrl = listUrl(topicId ? `/admin/grammar/${topicId}` : "/admin/grammar");
  const selectTopic = (event) => {
    setTopicId(event.target.value);
    setOrder(String(nextOrder(getLessons(data, Number(event.target.value)))));
  };

  const finish = async (notice) => {
    await refreshGrammarCache();
    navigate(backUrl, { replace: true, state: { notice } });
  };

  const save = async (event) => {
    event.preventDefault();
    if (!title.trim()) {
      setError("Vui lòng nhập tên bài học.");
      return;
    }
    if (!await ask({
      title: lesson ? "Lưu thay đổi?" : "Tạo bài học?",
      message: lesson
        ? <>Bạn có chắc muốn lưu các thay đổi của bài học <strong>{title.trim()}</strong>?</>
        : <>Bạn có chắc muốn tạo bài học <strong>{title.trim()}</strong> với thông tin này?</>,
      danger: false,
      icon: Save,
      confirmLabel: lesson ? "Lưu thay đổi" : "Tạo bài học",
    })) return;
    setBusy(true);
    setError("");
    const payload = { title: title.trim(), displayOrder: Number(order), isActive: active === "true", content: editor.getHTML() };
    try {
      if (lesson) await updateAdminGrammarLesson(lesson.id, payload);
      else await createAdminGrammarLesson({ ...payload, categoryId: Number(topicId) });
      await finish(lesson ? "Đã cập nhật bài học." : "Đã tạo bài học.");
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!await ask({
      title: "Xóa bài học?",
      message: <>Bạn có chắc muốn xóa <strong>{lesson.title}</strong> (#{lesson.id})?</>,
      note: "Thao tác này không thể hoàn tác.",
    })) return;
    setBusy(true);
    setError("");
    try {
      await deleteAdminGrammarLesson(lesson.id);
      await finish("Đã xóa bài học.");
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  };

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Grammar", to: "/admin/grammar" }, ...(topicId ? categoryTrail(data, topicId) : []), { label: lesson ? lesson.title : "Thêm bài học" }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={lesson ? "Chỉnh sửa bài học" : "Thêm bài học"} /></div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link className="admin-button" to={backUrl}><ArrowLeft size={15} /> Danh sách bài học</Link>
          {lesson && <button type="button" className="admin-button is-danger" disabled={busy} onClick={remove}><Trash2 size={15} /> Xóa</button>}
        </div>
      </div>
      <AdminErrorBox message={error} />
      <form className="admin-detail-card" onSubmit={save} onInput={markDirty}>
        <div className="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
          <label className={`${fieldLabelClass} col-span-full`}>Tên bài học *
            <input className="admin-field" value={title} maxLength={255} required onChange={(event) => setTitle(event.target.value)} />
          </label>
          {!lesson && <label className={`${fieldLabelClass} col-span-full`}>Chủ đề *
            <select className="admin-field" value={topicId} required onChange={selectTopic}>
              <option value="">Chọn chủ đề</option>
              {data.categories.filter((item) => item.parentId != null).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>}
          <label className={fieldLabelClass}>Thứ tự hiển thị *
            <input className="admin-field" type="number" min="0" step="1" required value={order} onChange={(event) => setOrder(event.target.value)} />
          </label>
          <label className={fieldLabelClass}>Trạng thái
            <select className="admin-field" value={active} onChange={(event) => setActive(event.target.value)}>
              <option value="true">Đang hiển thị</option>
              <option value="false">Đã ẩn</option>
            </select>
          </label>
          <div className={`${fieldLabelClass} col-span-full`}>Nội dung bài học
            <div className="flex h-[60vh] flex-col overflow-hidden rounded-[13px] border border-[var(--am-field-line)] font-normal">
              <div className="flex shrink-0 flex-wrap gap-2 border-b border-[var(--am-line)] bg-[var(--am-subtle)] p-3">
                {tools.map(({ label, icon: Icon, run }) => (
                  <button key={label} type="button" className="admin-button is-small is-icon" title={label} aria-label={label} onClick={() => { run(editor.chain().focus()).run(); markDirty(); }}><Icon size={16} /></button>
                ))}
              </div>
              <EditorContent editor={editor} className="min-h-0 flex-1 overflow-y-auto bg-[var(--am-surface)]" />
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Link className="admin-button" to={backUrl}>Hủy</Link>
          <button type="submit" className="admin-button is-primary" disabled={busy}><Save size={15} /> {busy ? "Đang lưu..." : lesson ? "Lưu thay đổi" : "Tạo bài học"}</button>
        </div>
      </form>
    </div>
  );
}
