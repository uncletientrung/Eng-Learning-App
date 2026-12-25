import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Lock, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createAdminTopic, createAdminTopicWithImage, getAdminTopic, updateAdminTopic, updateAdminTopicWithImage } from "../../../services/adminApi";
import { fieldLabelClass, getAdminImageSrc, pageHeaderClass } from "../../../components/admin/adminUtils";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminImageUpload from "../../../components/admin/AdminImageUpload";
import { TOPIC_MODULES, getUsageParts, getUsageTotal, moduleLabel } from "./adminTopicUtils";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";

const emptyForm = { name: "", description: "", imageURL: "", moduleType: "WRITING" };

export default function AdminTopicFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(isEdit);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const imageInput = useRef(null);

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    getAdminTopic(id)
      .then((data) => {
        if (!active) return;
        setTopic(data);
        setForm({
          name: data.name || "",
          description: data.description || "",
          imageURL: data.imageURL || "",
          moduleType: data.moduleType || "",
        });
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, isEdit, refreshVersion]);

  const usageTotal = getUsageTotal(topic?.usage);
  const moduleLocked = isEdit && usageTotal > 0;
  const moduleOptions = TOPIC_MODULES.some((module) => module.value === form.moduleType)
    ? TOPIC_MODULES
    : [...TOPIC_MODULES, { value: form.moduleType, label: moduleLabel(form.moduleType) }];
  const previewSrc = imagePreview || getAdminImageSrc(form.imageURL.trim());

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function selectImage(event) {
    const file = event.target.files?.[0] || null;
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : "");
    setPreviewFailed(false);
  }

  function removeImage() {
    markDirty();
    setImageFile(null);
    setImagePreview("");
    setPreviewFailed(false);
    setForm((current) => ({ ...current, imageURL: "" }));
    if (imageInput.current) imageInput.current.value = "";
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        imageURL: form.imageURL.trim() || null,
        moduleType: form.moduleType,
      };
      let saved;
      if (imageFile) {
        const data = new FormData();
        data.append("name", payload.name);
        data.append("description", payload.description || "");
        data.append("moduleType", payload.moduleType);
        data.append("image", imageFile);
        saved = isEdit ? await updateAdminTopicWithImage(id, data) : await createAdminTopicWithImage(data);
      } else {
        saved = isEdit ? await updateAdminTopic(id, payload) : await createAdminTopic(payload);
      }
      navigate(`/admin/topics/${saved.id}`, {
        replace: true,
        state: { notice: isEdit ? "Đã cập nhật topic." : "Đã tạo topic mới." },
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div
        className="admin-detail-card admin-list-empty"
        role="status"
      >
        Đang tải topic...
      </div>
    );
  }

  const backUrl = listUrl(isEdit && topic ? `/admin/topics/${topic.id}` : "/admin/topics");
  const missing = isEdit && !topic;

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Topics", to: "/admin/topics" }, ...(isEdit ? [{ label: topic?.name, to: `/admin/topics/${id}` }, { label: "Chỉnh sửa" }] : [{ label: "Thêm topic" }])]} />
      <div className={pageHeaderClass}>
        <div>
          <AdminPageTitle title={isEdit ? "Chỉnh sửa Topic" : "Thêm Topic"} />
        </div>
        <Link className="admin-button" to={backUrl}>
          <ArrowLeft size={15} />
          {isEdit && topic ? "Chi tiết topic" : "Danh sách"}
        </Link>
      </div>

      <AdminErrorBox message={error} onRetry={missing ? () => { setLoading(true); setError(""); setRefreshVersion((version) => version + 1); } : undefined} />

      {missing ? (
        !error && (
          <div className="admin-detail-card admin-list-empty">
            Không tìm thấy topic.
          </div>
        )
      ) : (
        <form
          className="admin-detail-card"
          onSubmit={submit}
          onInput={markDirty}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={`${fieldLabelClass} sm:col-span-2`}>
              Tên topic *
              <input
                className="admin-field"
                name="name"
                value={form.name}
                onChange={updateField}
                maxLength={255}
                required
              />
            </label>

            <label className={fieldLabelClass}>
              Module *
              <select
                className="admin-field"
                name="moduleType"
                value={form.moduleType}
                onChange={updateField}
                disabled={moduleLocked}
                required
              >
                {moduleOptions.map((module) => (
                  <option value={module.value} key={module.value}>{module.label}</option>
                ))}
              </select>
            </label>

            <label className={fieldLabelClass}>
              Ảnh topic
              <AdminImageUpload imageFile={imageFile} imageInput={imageInput} onChange={selectImage} />
            </label>

            <label className={`${fieldLabelClass} sm:col-span-2`}>
              Mô tả
              <textarea
                className={`admin-field min-h-28 resize-y`}
                name="description"
                value={form.description}
                onChange={updateField}
                rows={4}
              />
            </label>
          </div>

          {moduleLocked && (
            <div
              className="
                mt-4 flex items-start gap-2 rounded-xl border border-[#e4e7ed]
                bg-[#f7f8fb] px-4 py-3 text-[15px] text-[#6b7080]
              "
            >
              <Lock size={14} className="mt-0.5 shrink-0" />
              <span>
                Không thể đổi module vì topic đang được dùng bởi{" "}
                {getUsageParts(topic.usage).map((part) => `${part.count} ${part.label.toLowerCase()}`).join(", ")}.
              </span>
            </div>
          )}

          {previewSrc && (
            <div className="mt-4">
              <span className="mb-1.5 block text-[15px] font-extrabold text-(--am-ink)">Xem trước ảnh</span>
              {previewFailed ? (
                <p className="admin-field-error" role="alert">Không tải được ảnh xem trước.</p>
              ) : (
                <img
                  className="h-32 w-56 rounded-xl border border-[#e4e7ed] object-cover"
                  src={previewSrc}
                  alt="Xem trước ảnh topic"
                  onError={() => setPreviewFailed(true)}
                />
              )}
              <button type="button" className={`$"admin-button" mt-2`} onClick={removeImage}>
                Xóa ảnh
              </button>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Link className="admin-button" to={backUrl}>Hủy</Link>
            <button type="submit" className="admin-button is-primary" disabled={saving}>
              <Save size={15} />
              {saving ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo topic"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
