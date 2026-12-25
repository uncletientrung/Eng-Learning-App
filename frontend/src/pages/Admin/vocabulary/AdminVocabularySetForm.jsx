import Toast from "../../../components/ui/Toast";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getAdminImageSrc } from "../../../components/admin/adminUtils";
import AdminImageUpload from "../../../components/admin/AdminImageUpload";
import { VocabularyErrorBox, VocabularySubHeader } from "./AdminVocabularyUi";
import { vocabularyFieldClass } from "./useAdminVocabulary";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";

// Form tên, mô tả và ảnh, dùng chung cho bộ từ vựng và chủ đề thành ngữ.
export default function AdminVocabularySetForm({ initial, id, listUrl, returnTo, config }) {
  const navigate = useNavigate();
  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [imageURL, setImageURL] = useState(initial?.imageURL || "");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const imageInput = useRef(null);
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const title = id ? config.editTitle : config.createTitle;
  const previewSrc = imagePreview || getAdminImageSrc(imageURL);
  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);
  const selectImage = (file) => {
    if (!file || saving) return;
    if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type)) {
      setImageError("Chỉ chấp nhận ảnh JPG, PNG, GIF hoặc WebP."); return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setImageError("Ảnh phải có dung lượng lớn hơn 0 và không quá 5 MB."); return;
    }
    markDirty();
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setImageError("");
    setPreviewFailed(false);
  };
  const removeImage = () => {
    markDirty();
    setImageURL("");
    setImageFile(null);
    setImagePreview("");
    setImageError("");
    setPreviewFailed(false);
    if (imageInput.current) imageInput.current.value = "";
  };
  const save = async (event) => {
    event.preventDefault();
    if (!name.trim()) { setError(`Vui lòng nhập tên ${config.label}.`); return; }
    if (imageError) { imageInput.current?.focus(); return; }
    setSaving(true);
    setError("");
    try {
      const values = { name: name.trim(), description: description.trim() || null, imageURL: imageURL || null };
      let result;
      if (imageFile) {
        const data = new FormData();
        data.append("name", values.name);
        data.append("description", values.description || "");
        data.append("image", imageFile);
        result = id ? await config.updateWithImage(id, data) : await config.createWithImage(data);
      } else {
        result = id ? await config.update(id, values) : await config.create(values);
      }
      const destination = id && returnTo.startsWith(`${config.basePath}/${id}?`) ? returnTo : `${config.basePath}/${result.id}`;
      navigate(destination, { state: { listUrl, notice: id ? config.updatedNotice : config.createdNotice }, replace: true });
    } catch (failure) { setError(failure.message); setSaving(false); }
  };
  return <>
    <VocabularySubHeader title={title}>
      <Link className="admin-button" to={listUrl}><ArrowLeft size={15} /> Danh sách {config.label}</Link>
    </VocabularySubHeader>
    <VocabularyErrorBox message={error} />
    <form className="admin-detail-card" onSubmit={save} onInput={markDirty}>
      <fieldset disabled={saving}>
        <div className="grid grid-cols-2 gap-[18px] max-[760px]:grid-cols-1">
          <label className={vocabularyFieldClass}>Tên {config.label} *
            <input className="admin-field" value={name} onChange={(event) => setName(event.target.value)} placeholder={`Nhập tên ${config.label}`} required maxLength={255} autoFocus />
          </label>
          <label className={vocabularyFieldClass}
            onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }}
            onDrop={(event) => { event.preventDefault(); selectImage(event.dataTransfer.files?.[0]); }}>Hình ảnh (không bắt buộc)
            <AdminImageUpload imageFile={imageFile} imageInput={imageInput} accept="image/jpeg,image/png,image/gif,image/webp" formats="JPEG, PNG, GIF hoặc WebP" onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              selectImage(file);
            }} />
            {imageError && <small className="av-field-error" role="alert"><Toast message={imageError} type="error" />{imageError}</small>}
          </label>
          <label className={`${vocabularyFieldClass} col-span-full`}>Mô tả (không bắt buộc)
            <textarea className="admin-field min-h-28 resize-y" value={description} onChange={(event) => setDescription(event.target.value)} placeholder={`Giới thiệu nội dung của ${config.label}`} maxLength={10000} />
          </label>
        </div>
        {(previewSrc || imageError) && <div className="mt-[18px]">
          <span className="mb-1.5 block text-[15px] font-extrabold">Xem trước ảnh</span>
          {previewSrc && (previewFailed
            ? <p className="av-field-error" role="alert">Không tải được ảnh xem trước.</p>
            : <img className="h-32 w-56 rounded-xl border border-[#e4e7ed] object-contain" src={previewSrc} alt={`Xem trước ảnh ${config.label}`} onError={() => setPreviewFailed(true)} />)}
          <button type="button" className="admin-button mt-2" onClick={removeImage}>{previewSrc ? "Xóa ảnh" : "Bỏ chọn ảnh"}</button>
        </div>}
        <div className="mt-[18px] flex flex-wrap justify-end gap-2">
          <Link className="admin-button" to={returnTo} state={{ listUrl }}>Hủy</Link>
          <button type="submit" className="admin-button is-primary"><Save size={15} /> {saving ? "Đang lưu..." : id ? "Lưu thay đổi" : `Tạo ${config.label}`}</button>
        </div>
      </fieldset>
    </form>
  </>;
}
