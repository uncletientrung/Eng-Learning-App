import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { createAdminTranslationExercise, getAdminTranslationExercise, getAdminTranslationParents, updateAdminTranslationExercise } from "../../../services/adminApi";
import ErrorBox from "../../../components/admin/AdminErrorBox";
import { StatusOptions, TranslationBreadcrumb } from "./TranslationUi";
import { fieldLabelClass, pageHeaderClass } from "./translationUtils";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";

export default function AdminTranslationExerciseFormPage() {
  const { groupId, exerciseId } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(exerciseId);
  const [group, setGroup] = useState(null);
  const [form, setForm] = useState(null);
  const [savedTitle, setSavedTitle] = useState("");
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const nextKey = useRef(1);
  const backUrl = listUrl(editing ? `/admin/translation/${groupId}/exercises/${exerciseId}` : `/admin/translation/${groupId}`);

  const newContent = (displayOrder) => ({
    key: `new-${nextKey.current++}`, displayOrder: String(displayOrder), status: "DRAFT", vietnameseText: "", answer: "",
  });

  useEffect(() => {
    let active = true;
    Promise.all([getAdminTranslationParents(), exerciseId ? getAdminTranslationExercise(exerciseId) : null])
      .then(([groups, exercise]) => {
        if (!active) return;
        const found = groups.find((item) => String(item.id) === groupId);
        if (!found) throw new Error("Không tìm thấy nhóm bài dịch.");
        if (exercise && String(exercise.parentId) !== groupId) throw new Error("Bài dịch không thuộc nhóm này.");
        setGroup(found);
        setSavedTitle(exercise?.title || "");
        setForm(exercise ? {
          title: exercise.title,
          level: exercise.level, // Không hiện trên form, chỉ gửi lại để không mất giá trị cũ.
          displayOrder: String(exercise.displayOrder),
          status: exercise.status,
          contents: exercise.contents.map((content) => ({ ...content, key: `saved-${content.id}`, displayOrder: String(content.displayOrder) })),
        } : {
          title: "",
          level: null,
          displayOrder: String(found.exercises.length + 1),
          status: "DRAFT",
          contents: [newContent(1)],
        });
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [groupId, exerciseId, refreshVersion]);

  const retryLoad = () => {
    setError("");
    setRefreshVersion((version) => version + 1);
  };
  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };
  const updateContent = (key, event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      contents: current.contents.map((content) => content.key === key ? { ...content, [name]: value } : content),
    }));
  };
  const addContent = () => {
    markDirty();
    const content = newContent(form.contents.length + 1);
    setForm((current) => ({ ...current, contents: [...current.contents, content] }));
  };
  const removeContent = (key) => {
    markDirty();
    setForm((current) => ({ ...current, contents: current.contents.filter((content) => content.key !== key) }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.contents.length) {
      setError("Thêm ít nhất một câu để lưu bài dịch.");
      return;
    }
    if (!form.title.trim() || form.contents.some((content) => !content.vietnameseText.trim() || !content.answer.trim())) {
      setError("Vui lòng nhập tiêu đề, câu tiếng Việt và bản dịch tham khảo của từng câu.");
      return;
    }
    setSaving(true);
    setError("");
    const payload = {
      parentId: Number(groupId),
      title: form.title.trim(),
      level: form.level,
      displayOrder: Number(form.displayOrder),
      status: form.status,
      contents: form.contents.map((content, index) => ({
        ...(content.id ? { id: content.id } : {}),
        displayOrder: Number(content.displayOrder) || index + 1,
        status: content.status,
        vietnameseText: content.vietnameseText.trim(),
        answer: content.answer.trim(),
      })),
    };
    try {
      const saved = editing ? await updateAdminTranslationExercise(exerciseId, payload) : await createAdminTranslationExercise(payload);
      navigate(`/admin/translation/${groupId}/exercises/${saved.id}`, {
        replace: true,
        state: { notice: editing ? "Đã cập nhật bài dịch." : "Đã tạo bài dịch." },
      });
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };

  return (
    <div>
      <TranslationBreadcrumb groupId={groupId} groupTitle={group?.title} exerciseId={exerciseId} exerciseTitle={savedTitle} current={editing ? "Chỉnh sửa" : "Thêm bài dịch"} />
      <div className={pageHeaderClass}>
        <div>
          <AdminPageTitle title={editing ? "Chỉnh sửa bài dịch" : "Thêm bài dịch"} />
        </div>
        <Link className="admin-button" to={backUrl}><ArrowLeft size={15} /> {editing ? "Chi tiết bài dịch" : "Chi tiết nhóm"}</Link>
      </div>
      {!form ? error
        ? <ErrorBox message={error} onRetry={retryLoad} />
        : <div className="admin-list-empty admin-detail-card" role="status">Đang tải dữ liệu bài dịch...</div> : (
        <form className="admin-detail-card" onSubmit={submit} onInput={markDirty}>
          <div className="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
            <label className={`${fieldLabelClass} col-span-full`}>Tiêu đề bài dịch *
              <input className="admin-field" name="title" value={form.title} maxLength={255} required onChange={updateField} />
            </label>
            <label className={fieldLabelClass}>Thứ tự hiển thị
              <input className="admin-field" name="displayOrder" type="number" min="0" value={form.displayOrder} onChange={updateField} />
            </label>
            <label className={fieldLabelClass}>Trạng thái
              <select className="admin-field" name="status" value={form.status} onChange={updateField}><StatusOptions /></select>
            </label>
          </div>

          <h3 className="mb-3 mt-7 text-[20px] font-extrabold">Câu dịch ({form.contents.length})</h3>
          <div className="grid gap-3">
            {form.contents.map((content, index) => (
              <section className="rounded-2xl border border-[#e4e7ed] p-4" key={content.key} aria-label={`Câu ${index + 1}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <strong className="text-[17px]">Câu {index + 1}</strong>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 whitespace-nowrap font-bold">Thứ tự
                      <input className="admin-field w-20!" name="displayOrder" type="number" min="0" value={content.displayOrder} onChange={(event) => updateContent(content.key, event)} />
                    </label>
                    <select className="admin-field w-auto!" name="status" aria-label={`Trạng thái câu ${index + 1}`} value={content.status} onChange={(event) => updateContent(content.key, event)}><StatusOptions /></select>
                    <button type="button" className="admin-button is-icon is-danger" title="Xóa câu" aria-label={`Xóa câu ${index + 1}`} onClick={() => removeContent(content.key)}><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
                  <label className={fieldLabelClass}>Câu tiếng Việt *
                    <textarea className="admin-field min-h-24 resize-y" name="vietnameseText" value={content.vietnameseText} required onChange={(event) => updateContent(content.key, event)} />
                  </label>
                  <label className={fieldLabelClass}>Bản dịch tham khảo *
                    <textarea className="admin-field min-h-24 resize-y" name="answer" value={content.answer} required onChange={(event) => updateContent(content.key, event)} />
                  </label>
                </div>
              </section>
            ))}
            {form.contents.length === 0 && <p className="m-0 rounded-2xl border border-[#e4e7ed] p-5 text-center text-[15px] text-[#6b7080]">Thêm ít nhất một câu để lưu bài dịch.</p>}
          </div>
          <button type="button" className="admin-button mt-3" onClick={addContent}><Plus size={15} /> Thêm câu</button>

          <div className="mt-6 border-t border-[#e4e7ed] pt-5">
            <ErrorBox message={error} />
            <div className="flex flex-wrap justify-end gap-2">
              <Link className="admin-button" to={backUrl}>Hủy</Link>
              <button type="submit" className="admin-button is-primary" disabled={saving}><Save size={15} /> {saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Tạo bài dịch"}</button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
