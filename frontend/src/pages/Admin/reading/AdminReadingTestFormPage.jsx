import { useEffect, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { createReadingTest } from "../../../services/readingAdminApi";
import ReadingBreadcrumb from "./ReadingBreadcrumb.jsx";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";
import { uploadTestImage } from "../../../services/testImageUpload.js";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { pageHeaderClass } from "../../../components/admin/adminUtils";
export default function AdminReadingTestFormPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [level, setLevel] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    setImageFile(null);
    setPreviewUrl("");
    setError("");

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Chỉ hỗ trợ ảnh JPG, PNG và WEBP.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Hình ảnh không được vượt quá 5MB.");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;
    if (!title.trim() || !level) {
      setError("Vui lòng nhập tiêu đề và chọn độ khó.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const imageUrl = imageFile
          ? await uploadTestImage(imageFile, "reading")
          : null;

      if (imageFile && (typeof imageUrl !== "string" || !imageUrl.trim())) {
        throw new Error("API upload chưa trả về URL hình ảnh hợp lệ.");
      }
      const createdTest = await createReadingTest({
        title: title.trim(),
        level: level,
        imageUrl: imageUrl
      });

      if (!createdTest?.id) {
        throw new Error(
            "API chưa trả về ID của Reading Test vừa tạo."
        );
      }

      navigate(`/admin/reading/${createdTest.id}`, {
        replace: true,
        state: {
          notice: "Đã tạo đề Reading. Hãy thêm Passage cho đề.",
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
      <div>

        {/* HEADER */}
        <ReadingBreadcrumb current="Tạo đề" />
        <div className={pageHeaderClass}>
          <div>
            <AdminPageTitle title="Tạo đề Reading" />
          </div>

          <Link
              to={listUrl("/admin/reading")}
              className="admin-button"
          >
            <ArrowLeft size={16} />
            Danh sách đề
          </Link>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} onInput={markDirty}>
          <div className="admin-detail-card">

            {/* TÊN ĐỀ */}
            <div className="mb-5">
              <label
                  htmlFor="reading-title"
                  className="mb-2 block text-[14px] font-extrabold text-[#1b1d22]"
              >
                Tiêu đề
                <span className="ml-1 text-(--am-danger)">*</span>
              </label>

              <input
                  id="reading-title"
                  type="text"
                  required
                  maxLength={255}
                  disabled={saving}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Cambridge 20 - Reading Test 1"
                  className="admin-field"
              />
              <div className="my-5">
                <label
                    htmlFor="reading-level"
                    className="mb-2 block text-[14px] font-extrabold text-[#1b1d22]"
                >
                  Độ khó
                  <span className="ml-1 text-(--am-danger)">*</span>
                </label>

                <select
                    id="reading-level"
                    required
                    disabled={saving}
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="admin-field"
                >
                  <option value="">Chọn độ khó</option>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
              </div>
            </div>
            {/* IMAGE */}
            <div className="mb-5">
              <label
                  htmlFor="reading-test-image"
                  className="mb-2 block text-[14px] font-extrabold text-[#1b1d22]"
              >
                Hình ảnh đề thi
              </label>

              <div className="mb-3 flex items-center justify-center rounded-xl border border-[#e4e7ed] bg-slate-50 p-3">
                {previewUrl ? (
                    <img
                        src={previewUrl}
                        alt="Hình ảnh đề Reading"
                        className="h-[160px] max-w-full rounded-lg object-contain"
                    />
                ) : (
                    <span className="flex h-[100px] items-center text-[15px] text-slate-400">
                      Chưa có hình ảnh
                    </span>
                )}
              </div>

              <input
                  id="reading-test-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={saving}
                  onChange={handleImageChange}
                  className="admin-file"
              />

              <p className="mt-2 text-[14px] text-[#6b7080]">
                Hỗ trợ JPG, PNG, WEBP. Tối đa 5MB. Không bắt buộc chọn ảnh.
              </p>
            </div>

            {/* ERROR */}
            <AdminErrorBox message={error} />

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap justify-end gap-3 border-t border-[#e4e7ed] pt-5">
              <Link
                  to={listUrl("/admin/reading")}
                  className="admin-button"
              >
                Hủy
              </Link>

              <button
                  type="submit"
                  disabled={saving}
                  className="admin-button is-primary"
              >
                <Save size={15} />
                {saving
                    ? "Đang tạo đề..."
                    : "Tạo đề và tiếp tục"}
              </button>
            </div>
          </div>
        </form>
      </div>
  );
}
