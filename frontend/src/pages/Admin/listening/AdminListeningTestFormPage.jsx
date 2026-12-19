import Toast from "../../../components/ui/Toast";

import {useEffect, useState} from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { createListeningTest } from "../../../services/listeningAdminApi.js";
import { uploadTestImage } from "../../../services/testImageUpload.js";
import ListeningBreadcrumb from "./ListeningBreadcrumb.jsx";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";

export default function AdminListeningTestFormPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [level, setLevel] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
  }, [previewUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !level || saving) return;

    setSaving(true);
    setError("");

    try {
      const imageUrl = imageFile
          ? await uploadTestImage(imageFile, "listening")
          : "";

      if (imageFile && !imageUrl) {
        throw new Error("API upload chưa trả về URL hình ảnh.");
      }

      const createdTest = await createListeningTest({
        title: title.trim(),
        level: level,
        image_url: imageUrl
      });

      if (!createdTest?.id) {
        throw new Error(
            "API chưa trả về ID của Listening Test vừa tạo."
        );
      }

      navigate(`/admin/listening/${createdTest.id}`, {
        replace: true,
        state: {
          notice: "Đã tạo Listening Test. Hãy thêm Part cho đề.",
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
        <ListeningBreadcrumb current="Tạo đề" />
        <div className="mb-5.5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <AdminPageTitle title="Tạo đề Listening" />
          </div>

          <Link
              to="/admin/listening"
              className="admin-button"
          >
            <ArrowLeft size={16} />
            Danh sách đề
          </Link>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit}>
          <div className="admin-detail-card">

            {/* TÊN ĐỀ */}
            <div className="mb-5">
              <label
                  htmlFor="listening-title"
                  className="mb-2 block text-[14px] font-extrabold text-[#1b1d22]"
              >
                Tiêu đề
                <span className="ml-1 text-red-500">*</span>
              </label>

              <input
                  id="listening-title"
                  type="text"
                  required
                  maxLength={255}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Cambridge 20 - Listening Test 1"
                  className="admin-field"
              />
              <div className="my-5">
                <label
                    htmlFor="listening-level"
                    className="mb-2 block text-[14px] font-extrabold text-[#1b1d22]"
                >
                  Độ khó
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <select
                    id="listening-level"
                    required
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
              <label className="mb-2 block text-[14px] font-extrabold text-[#1b1d22]">
                Hình ảnh đề thi
              </label>

              {/* Preview */}
              <div className="mb-3 flex h-[125px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#e4e7ed] bg-[#f1f3f7]">
                {previewUrl ? (
                    <img
                        src={previewUrl}
                        alt="Hình ảnh đề thi"
                        className="h-full w-full object-contain"
                    />
                ) : (
                    <span className="text-[15px] text-slate-400">
                Chưa có hình ảnh
            </span>
                )}
              </div>

              <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={saving}
                  onChange={(e) => {
                    const file = e.target.files?.[0];

                    if (!file) return;

                    if (file.size > 5 * 1024 * 1024) {
                      setError("Hình ảnh không được vượt quá 5MB");
                      e.target.value = "";
                      return;
                    }

                    setImageFile(file);
                    setPreviewUrl(URL.createObjectURL(file));
                    setError("");
                  }}
                  className="w-full rounded-xl border border-[#e4e7ed] p-3 text-[15px] file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-bold file:text-[#355fc8] cursor-pointer"
              />

              <p className="mt-2 text-[14px] text-[#6b7080]">
                Hỗ trợ JPG, PNG, WEBP. Tối đa 5MB. Không bắt buộc chọn ảnh.
              </p>
            </div>
            {/* ERROR */}
            {error && (
                <div
                    role="alert"
                    className="mb-4 rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-4 py-3 text-[15px] text-[#a63240]"
                ><Toast message={error} type="error" />
                  {error}
                </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap justify-end gap-3 border-t border-[#e4e7ed] pt-5">
              <Link
                  to="/admin/listening"
                  className="admin-button"
              >
                Hủy
              </Link>

              <button
                  type="submit"
                  disabled={saving || !title.trim() || !level}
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
