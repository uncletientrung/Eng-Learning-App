import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  getWritingTaskType,
  writingTaskOptions,
} from "../../../constant/writingConstant";
import { fieldLabelClass, getAdminImageSrc, pageHeaderClass } from "../../../components/admin/adminUtils";
import { createAdminWritingExercise, createAdminWritingExerciseWithImage, getAdminWritingExercise, updateAdminWritingExercise, updateAdminWritingExerciseWithImage } from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminImageUpload from "../../../components/admin/AdminImageUpload";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import useUnsavedWarning from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";

const emptyForm = {
  topicId: "",
  title: "",
  imageUrl: "",
  writingType: "",
  questionText: "",
  instruction: "",
  referenceAnswer: "",
  status: "DRAFT",
};

const requiredFields = [
  ["title", "Vui lòng nhập tiêu đề."],
  ["topicId", "Vui lòng chọn chủ đề."],
  ["writingType", "Vui lòng chọn Task 1 hoặc Task 2."],
  ["questionText", "Vui lòng nhập nội dung đề bài."],
];

function Field({ name, label, required, error, className = "", children }) {
  return (
    <div className={`grid content-start gap-[6px] ${className}`}>
      <label className="font-extrabold" htmlFor={`writing-${name}`}>
        {label}{required && <span className="text-(--am-danger)" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && <p className="admin-field-error" id={`writing-${name}-error`}>{error}</p>}
    </div>
  );
}

export default function AdminWritingExerciseFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const listPath = listUrl("/admin/writing");
  const editing = Boolean(id);
  const [form, setForm] = useState(emptyForm);
  const [savedForm, setSavedForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const imageInput = useRef(null);
  const savedTitle = savedForm.title;
  useUnsavedWarning(Boolean(imageFile) || Object.keys(emptyForm).some((key) => form[key] !== savedForm[key]));

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [topicData, exercise] = await Promise.all([
          getTopicByModule("WRITING"),
          editing ? getAdminWritingExercise(id) : Promise.resolve(null),
        ]);
        if (!active) return;
        setTopics(Array.isArray(topicData) ? topicData : []);
        setLoaded(true);
        if (exercise) {
          const current = {
            topicId: String(exercise.topicId),
            title: exercise.title || "",
            imageUrl: exercise.imageUrl || "",
            writingType: getWritingTaskType(exercise.writingType, exercise.topicName) || "",
            questionText: exercise.questionText || "",
            instruction: exercise.instruction || "",
            referenceAnswer: exercise.referenceAnswer || "",
            status: exercise.status || "DRAFT",
          };
          setSavedForm(current);
          setForm(current);
        }
      } catch (requestError) {
        if (active) setLoadError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [editing, id, refreshVersion]);

  function retryLoad() {
    setLoading(true);
    setLoadError("");
    setRefreshVersion((version) => version + 1);
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
  }

  function selectImage(event) {
    const file = event.target.files?.[0] || null;
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : "");
    setPreviewFailed(false);
  }

  function removeImage() {
    setImageFile(null);
    setImagePreview("");
    setPreviewFailed(false);
    setForm((current) => ({ ...current, imageUrl: "" }));
    if (imageInput.current) imageInput.current.value = "";
  }

  const fieldProps = (name) => ({
    id: `writing-${name}`,
    name,
    value: form[name],
    onChange: updateField,
    "aria-invalid": fieldErrors[name] ? true : undefined,
    "aria-describedby": fieldErrors[name] ? `writing-${name}-error` : undefined,
  });

  const previewSrc = imagePreview || getAdminImageSrc(form.imageUrl);

  async function submit(event) {
    event.preventDefault();
    setError("");
    const missing = requiredFields.filter(([name]) => !form[name].trim());
    setFieldErrors(Object.fromEntries(missing));
    if (missing.length) {
      event.currentTarget.elements[missing[0][0]].focus();
      return;
    }
    if (form.title.trim().length > 255 || form.imageUrl.trim().length > 255) {
      setError("Tiêu đề và đường dẫn hình ảnh không được vượt quá 255 ký tự.");
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      topicId: Number(form.topicId),
      title: form.title.trim(),
      imageUrl: form.imageUrl.trim() || null,
      writingType: form.writingType || null,
      questionText: form.questionText.trim(),
      instruction: form.instruction.trim() || null,
      referenceAnswer: form.referenceAnswer.trim() || null,
    };
    try {
      let saved;
      if (imageFile) {
        const data = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          if (value !== null) data.append(key, value);
        });
        data.append("image", imageFile);
        saved = editing
          ? await updateAdminWritingExerciseWithImage(id, data)
          : await createAdminWritingExerciseWithImage(data);
      } else {
        saved = editing
          ? await updateAdminWritingExercise(id, payload)
          : await createAdminWritingExercise(payload);
      }
      navigate(`/admin/writing/${saved.id}`, {
        replace: true,
        state: { notice: editing ? "Đã cập nhật đề Writing." : "Đã tạo đề Writing." },
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div><div className="admin-list-empty admin-detail-card" role="status">Đang tải dữ liệu đề...</div></div>;
  if (editing && loadError && !loaded) {
    return <div><AdminErrorBox message={`Không thể tải đề Writing để chỉnh sửa. ${loadError}`} onRetry={retryLoad}>
      <Link className="admin-button" to={listPath}>Quay lại danh sách</Link>
    </AdminErrorBox></div>;
  }

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Đề Writing", to: "/admin/writing" }, ...(editing ? [{ label: savedTitle, to: `/admin/writing/${id}` }, { label: "Chỉnh sửa" }] : [{ label: "Tạo đề" }])]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={editing ? "Chỉnh sửa đề Writing" : "Tạo đề Writing"} /></div>
        <Link className="admin-button" to={listPath}><ArrowLeft size={15} /> Danh sách đề</Link>
      </div>
      <AdminErrorBox message={loadError} onRetry={retryLoad} />
      <AdminErrorBox message={error} />
      <form className="admin-detail-card" onSubmit={submit} noValidate>
        <div className="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
          <Field name="title" label="Tiêu đề đề bài" required error={fieldErrors.title} className="col-span-full">
            <input className="admin-field" {...fieldProps("title")} maxLength={255} required />
          </Field>
          <Field name="topicId" label="Chủ đề" required error={fieldErrors.topicId}>
            <select className="admin-field" {...fieldProps("topicId")} required>
              <option value="">Chọn chủ đề Writing</option>
              {topics.map((topic) => <option value={topic.id} key={topic.id}>{topic.name}</option>)}
            </select>
          </Field>
          <Field name="writingType" label="Loại bài" required error={fieldErrors.writingType}>
            <select className="admin-field" {...fieldProps("writingType")} required>
              <option value="">Chọn Task 1 hoặc Task 2</option>
              {writingTaskOptions.map((type) => <option value={type.id} key={type.id}>{type.label}</option>)}
            </select>
          </Field>
          <Field name="status" label="Trạng thái">
            <select className="admin-field" {...fieldProps("status")}>
              <option value="DRAFT">Bản nháp</option><option value="PUBLISHED">Công khai</option><option value="HIDDEN">Ẩn</option>
            </select>
          </Field>
          <label className={fieldLabelClass}>Hình ảnh
            <AdminImageUpload imageFile={imageFile} imageInput={imageInput} onChange={selectImage} />
          </label>
          <Field name="questionText" label="Nội dung đề bài" required error={fieldErrors.questionText} className="col-span-full">
            <textarea className="admin-field min-h-28 resize-y" {...fieldProps("questionText")} required />
          </Field>
          <Field name="instruction" label="Hướng dẫn (không bắt buộc)" className="col-span-full">
            <textarea className="admin-field min-h-28 resize-y" {...fieldProps("instruction")} />
          </Field>
          <Field name="referenceAnswer" label="Bài tham khảo (không bắt buộc)" className="col-span-full">
            <textarea className="admin-field min-h-28 resize-y" {...fieldProps("referenceAnswer")} />
          </Field>
        </div>
        {previewSrc && (
          <div className="mt-[14px]">
            <span className="mb-1.5 block text-[15px] font-extrabold text-(--am-ink)">Xem trước ảnh</span>
            {previewFailed ? (
              <p className="admin-field-error" role="alert">Không tải được ảnh xem trước.</p>
            ) : (
              <img className="h-32 w-56 rounded-xl border border-(--am-line) object-contain" src={previewSrc} alt="Xem trước ảnh đề Writing" onError={() => setPreviewFailed(true)} />
            )}
            <button type="button" className="admin-button mt-2" onClick={removeImage}>Xóa ảnh</button>
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Link className="admin-button" to={listPath}>Hủy</Link>
          <button type="submit" className="admin-button is-primary" disabled={saving}><Save size={15} /> {saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Tạo đề"}</button>
        </div>
      </form>
    </div>
  );
}
