
import { useEffect, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { createReadingTest } from "../../../services/readingAdminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";
import { uploadTestImage } from "../../../services/testImageUpload.js";
export default function AdminReadingTestFormPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [level, setLevel] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    setImageFile(null);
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
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !level || saving) return;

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
          notice: "Đã tạo Reading Test. Hãy thêm Passage cho đề.",
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
      <div className="mx-auto w-full max-w-[1440px] rounded-[16px]  bg-white p-6 shadow-[0_4px_0px_#1a1a1210]">

        {/* HEADER */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="m-0 text-[26px] font-black tracking-tight text-[#1b1d22]">
              <AdminPageTitle title="Tạo đề Reading" />
            </h2>

            <p className="mt-1 text-xs text-[#6b7080]">
              Thông tin được kiểm tra trước khi lưu vào hệ thống.
            </p>
          </div>

          <Link
              to="/admin/reading"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-[#e4e7ed] bg-white px-4 text-xs font-semibold text-[#1b1d22] no-underline transition-colors hover:bg-[#f1f3f7]"
          >
            <ArrowLeft size={16} />
            Danh sách đề
          </Link>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit}>
          <div className="rounded-[15px] border border-[#e4e7ed] bg-white p-4">

            {/* TÊN ĐỀ */}
            <div className="mb-5">
              <label
                  htmlFor="reading-title"
                  className="mb-2 block text-[11px] font-extrabold text-[#1b1d22]"
              >
                Tiêu đề đề Reading
                <span className="ml-1 text-red-500">*</span>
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
                  className="min-h-[40px] w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs text-[#1b1d22] outline-none transition-colors placeholder:text-[#9aa0ad] focus:border-[#4f7cf7] focus:ring-1 focus:ring-[#4f7cf7]"
              />
              <div className="my-5">
                <label
                    htmlFor="reading-level"
                    className="mb-2 block text-[11px] font-extrabold text-[#1b1d22]"
                >
                  Level
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <select
                    id="reading-level"
                    required
                    disabled={saving}
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="min-h-[40px] w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs text-[#1b1d22] outline-none transition-colors focus:border-[#4f7cf7] focus:ring-1 focus:ring-[#4f7cf7]"
                >
                  <option value="">Chọn Level</option>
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
                  className="mb-2 block text-[11px] font-extrabold text-[#1b1d22]"
              >
                Hình ảnh đề thi
              </label>

              <div className="mb-3 flex items-center justify-center rounded-xl border border-[#e4e7ed] bg-slate-50 p-3">
                {previewUrl ? (
                    <img
                        src={previewUrl}
                        alt="Hình ảnh Reading Test"
                        className="h-[160px] max-w-full rounded-lg object-contain"
                    />
                ) : (
                    <span className="flex h-[100px] items-center text-xs text-slate-400">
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
                  className="w-full cursor-pointer rounded-xl border border-[#e4e7ed] p-3 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-blue-600 disabled:opacity-50"
              />

              <p className="mt-2 text-[11px] text-[#6b7080]">
                Hỗ trợ JPG, PNG, WEBP. Tối đa 5MB. Không bắt buộc chọn ảnh.
              </p>
            </div>

            {/* ERROR */}
            {error && (
                <div
                    role="alert"
                    className="mb-4 rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-4 py-3 text-xs text-[#a63240]"
                >
                  {error}
                </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap justify-end gap-3 border-t border-[#e4e7ed] pt-5">
              <Link
                  to="/admin/reading"
                  className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-[#e4e7ed] bg-white px-5 text-xs font-extrabold text-[#1b1d22] no-underline transition-colors hover:bg-[#f1f3f7]"
              >
                Hủy
              </Link>

              <button
                  type="submit"
                  disabled={saving || !title.trim() || !level}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#4f7cf7] px-5 text-xs font-extrabold text-white transition-colors hover:bg-[#3d68d8] disabled:cursor-not-allowed disabled:opacity-50"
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
