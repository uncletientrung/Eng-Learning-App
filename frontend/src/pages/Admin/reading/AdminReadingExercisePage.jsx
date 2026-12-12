import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  deleteReadingTest,
  getReadingTests,
  updateReadingTest,
} from "../../../services/readingAdminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { uploadTestImage } from "../../../services/testImageUpload.js";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" });
const LEVELS = ["EASY", "MEDIUM", "HARD"];

export default function AdminReadingExercisePage() {
  const location = useLocation();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice ?? "");
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const sorting = useAdminTableSort(() => { setPage(1); });
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  // Chỉnh sửa Reading Test
  const [editingTest, setEditingTest] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", level: "", imageUrl: "" });
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);

  // Xác nhận xóa Reading Test
  const [deletingTest, setDeletingTest] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [imageFile]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getReadingTests(controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) {
            setTests(Array.isArray(data) ? data : data?.items ?? []);
          }
        })
        .catch((err) => {
          if (!controller.signal.aborted && err.name !== "AbortError") {
            setError(err.message);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });

    return () => controller.abort();
  }, [refreshVersion]);

  const filtered = useMemo(() => {
    return tests.filter((test) => {
      const matchSearch = String(test.title ?? "")
          .toLocaleLowerCase("vi")
          .includes(search.trim().toLocaleLowerCase("vi"));

      const matchLevel =
          !levelFilter ||
          test.level?.toUpperCase() === levelFilter;

      return matchSearch && matchLevel;
    });
  }, [tests, search, levelFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const rows = sorting.sortRows(filtered, { passageCount: row => row.readingExercises?.length ?? 0 }).slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
  );

  const openEdit = (test) => {
    setEditingTest(test);
    setEditForm({
      title: test.title ?? "",
      level: test.level ?? "",
      imageUrl: test.imageUrl ??  "",
    });
    setEditError("");
    setError("");
    setImageFile(null);
    setNotice("");
  };

  const closeEdit = () => {
    if (saving) return;
    setEditingTest(null);
    setImageFile(null);
    setEditError("");
  };

  const handleEditImageChange = (event) => {
    const file = event.target.files?.[0];
    setImageFile(null);
    setEditError("");
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setEditError("Chỉ hỗ trợ ảnh JPG, PNG và WEBP.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setEditError("Hình ảnh không được vượt quá 5MB.");
      event.target.value = "";
      return;
    }
    setImageFile(file);
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editingTest || saving) return;

    const title = editForm.title.trim();
    if (!title) {
      setEditError("Vui lòng nhập tên đề Reading.");
      return;
    }

    setSaving(true);
    setEditError("");

    try {
      const imageUrl = imageFile
          ? await uploadTestImage(imageFile, "reading")
          : editForm.imageUrl;

      if (imageFile && !imageUrl) {
        throw new Error("API upload chưa trả về URL hình ảnh.");
      }

      const payload = {
        title,
        level: editForm.level,
        imageUrl: imageUrl,
      };
      await updateReadingTest(editingTest.id, payload);

      setTests((prev) => prev.map((test) =>
          String(test.id) === String(editingTest.id)
              ? { ...test, ...payload }
              : test
      ));
      setNotice(`Đã cập nhật Reading Test #${editingTest.id} thành công.`);
      setEditingTest(null);
      setImageFile(null);
      setRefreshVersion((v) => v + 1);
    } catch (err) {
      setEditError(err.message || "Không thể cập nhật Reading Test.");
    } finally {
      setSaving(false);
    }
  };

  const openDelete = (test) => {
    setDeletingTest(test);
    setDeleteError("");
    setError("");
    setNotice("");
  };

  const confirmDelete = async () => {
    if (!deletingTest || deleting) return;

    const id = deletingTest.id;
    setDeleting(true);
    setDeleteError("");

    try {
      await deleteReadingTest(id);
      setTests((prev) => prev.filter((test) => String(test.id) !== String(id)));
      setNotice(`Đã xóa Reading Test #${id} thành công.`);
      setDeletingTest(null);
      setRefreshVersion((v) => v + 1);
    } catch (err) {
      setDeleteError(
          err.message || "Không thể xóa Reading Test. Kiểm tra ràng buộc dữ liệu trên backend."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
      <div className="mx-auto w-full max-w-[1440px]">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <AdminPageTitle title="Quản lý đề Reading" />
            <p className="mt-1 text-xs text-[#6b7080]">
              Tạo đề Reading, sau đó thêm Passage, Question và đáp án.
            </p>
          </div>
          <Link
              to="/admin/reading/create"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#4f7cf7] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#3d68d8]"
          >
            <Plus size={16} /> Thêm Reading Test
          </Link>
        </div>

        {notice && (
            <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
              <CheckCircle2 size={16} /> {notice}
            </div>
        )}
        {error && (
            <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
        )}

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <label className="relative max-w-lg min-w-[230px] flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                placeholder="Tìm kiếm tên đề Reading..."
                className="min-h-10 w-full rounded-xl border border-[#e4e7ed] bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-[#4f7cf7]"
            />
          </label>
          <select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo độ khó"
              className="min-h-10 min-w-[150px] cursor-pointer rounded-xl border border-[#e4e7ed] bg-white px-3 text-xs font-semibold text-[#1b1d22] outline-none focus:border-[#4f7cf7]"
          >
            <option value="">Tất cả độ khó</option>

            {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
            ))}
          </select>
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
          {loading ? (
              <div role="status" className="px-4 py-12 text-center text-xs text-slate-500">
                Đang tải đề Reading...
              </div>
          ) : rows.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-[#6b7080]">
                <strong className="mb-1 block text-[#1b1d22]">Không tìm thấy đề Reading</strong>
                Thử đổi bộ lọc hoặc tạo đề mới.
              </div>
          ) : (
              <div className="overflow-x-auto">
                <table className="admin-data-table admin-table-reading w-full min-w-[790px] border-collapse text-left text-xs">
                <colgroup>
                  <col style={{ width: "4%" }} />
                  <col style={{ width: "5%" }} />
                  <col style={{ width: "31%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "28%" }} />
                </colgroup>
                  <thead>
                    <tr>
                      <th scope="col">STT</th>
                      <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                      <AdminSortHeader column="title" {...sorting}>Tên đề</AdminSortHeader>
                      <AdminSortHeader column="passageCount" {...sorting}>Passage</AdminSortHeader>
                      <th scope="col">Độ khó</th>
                      <AdminSortHeader column="createdAt" {...sorting}>Ngày tạo</AdminSortHeader>
                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                  {rows.map((test, index) => (
                      <tr key={test.id} className="border-b border-[#e4e7ed] last:border-b-0 hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-slate-500 font-medium">
                          {(currentPage - 1) * pageSize + index + 1}
                        </td>
                        <td className="px-4 py-3 text-slate-500 font-medium">#{test.id}</td>
                        <td className="px-4 py-3">
                          <Link
                              className="font-extrabold text-[#355fc8] hover:underline"
                              to={`/admin/reading/${test.id}`}
                          >
                            {test.title || "(Chưa đặt tên)"}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <span className="admin-badge">{test.readingExercises?.length ?? 0} Passage</span>
                        </td>
                        <td>
                          <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${test.level?.toUpperCase() === "EASY" ? "bg-emerald-50 text-emerald-700" : test.level?.toUpperCase() === "MEDIUM" ? "bg-amber-50 text-amber-700" : test.level?.toUpperCase() === "HARD" ? "bg-red-50 text-red-700" : "bg-slate-50 text-slate-500"}`}>
                            {test.level?.toUpperCase() || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {test.createdAt && !Number.isNaN(new Date(test.createdAt).getTime())
                              ? dateFormat.format(new Date(test.createdAt))
                              : "—"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <AdminRowActions>
                            {/* Nút Quản lý Passage: Đưa về style giống nút Xem chi tiết */}
                            <Link
                                to={`/admin/reading/${test.id}`}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-600 transition-colors hover:bg-blue-100"
                            >
                              Passage <ArrowUpRight size={13} />
                            </Link>

                            {/* Nút Sửa: Style vàng nhạt */}
                            <button
                                type="button"
                                onClick={() => openEdit(test)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-600 transition-colors hover:bg-amber-100"
                            >
                              <Pencil size={13} /> Sửa
                            </button>

                            {/* Nút Xóa: Style đỏ nhạt */}
                            <button
                                type="button"
                                onClick={() => openDelete(test)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[10px] font-bold text-red-600 transition-colors hover:bg-red-100"
                            >
                              <Trash2 size={13} /> Xóa
                            </button>
                          </AdminRowActions>
                        </td>
                      </tr>
                  ))}
                  </tbody>
                </table>
              </div>
          )}
          <AdminPagination page={currentPage} pageSize={pageSize} totalCount={filtered.length} disabled={loading} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
        </section>

        {/* Modal sửa Reading Test */}
        {editingTest && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="edit-reading-test-title"
                  className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 id="edit-reading-test-title" className="text-base font-black text-[#1b1d22]">
                      Sửa Reading Test #{editingTest.id}
                    </h2>
                    <p className="mt-1 text-xs text-[#6b7080]">Cập nhật tên đề, độ khó và hình ảnh.</p>
                  </div>
                  <button
                      type="button"
                      aria-label="Đóng"
                      disabled={saving}
                      onClick={closeEdit}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={saveEdit}>
                  <label className="mb-4 block text-xs font-bold text-[#1b1d22]">
                    Tên Reading Test *
                    <input
                        required
                        autoFocus
                        value={editForm.title}
                        disabled={saving}
                        onChange={(event) => setEditForm((prev) => ({ ...prev, title: event.target.value }))}
                        className="mt-2 min-h-10 w-full rounded-xl border border-[#e4e7ed] px-3 font-normal outline-none focus:border-[#4f7cf7]"
                    />
                  </label>
                  <label className="mb-5 block text-xs font-bold text-[#1b1d22]">
                    Level
                    <select
                        value={editForm.level}
                        disabled={saving}
                        onChange={(event) => setEditForm((prev) => ({ ...prev, level: event.target.value }))}
                        className="mt-2 min-h-10 w-full rounded-xl border border-[#e4e7ed] bg-white px-3 font-normal outline-none focus:border-[#4f7cf7]"
                    >
                      <option value="">Chọn độ khó</option>
                      {editForm.level && !LEVELS.includes(editForm.level) && (
                          <option value={editForm.level}>{editForm.level}</option>
                      )}
                      {LEVELS.map((level) => (
                          <option key={level} value={level}>{level}</option>
                      ))}
                    </select>
                  </label>
                  {/* Hình ảnh đề thi */}
                  <div className="mb-5">
                    <label htmlFor="edit-reading-test-image" className="mb-2 block text-xs font-bold text-[#1b1d22]">
                      Hình ảnh đề thi
                    </label>
                    <div className="mb-3 flex items-center justify-center rounded-xl border border-[#e4e7ed] bg-slate-50 p-3">
                      {previewUrl || editForm.imageUrl ? (
                          <img
                              src={previewUrl || editForm.imageUrl}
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
                        id="edit-reading-test-image"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={saving}
                        onChange={handleEditImageChange}
                        className="w-full cursor-pointer rounded-xl border border-[#e4e7ed] p-3 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-blue-600 disabled:opacity-50"
                    />
                    <p className="mt-2 text-[11px] text-[#6b7080]">
                      Hỗ trợ JPG, PNG, WEBP. Tối đa 5MB. Không chọn ảnh mới nếu muốn giữ ảnh hiện tại.
                    </p>
                  </div>
                  {editError && (
                      <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-600">
                        {editError}
                      </p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={closeEdit}
                        className="rounded-xl border border-[#e4e7ed] px-4 py-2.5 text-xs font-bold disabled:opacity-50"
                    >
                      Hủy
                    </button>
                    <button
                        type="submit"
                        disabled={saving || !editForm.title.trim()}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#4f7cf7] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#3d68d8] disabled:opacity-50"
                    >
                      <Save size={15} /> {saving ? "Đang lưu..." : "Lưu thay đổi"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
        )}

        {/* Modal xác nhận xóa */}
        {deletingTest && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="delete-reading-test-title"
                  className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
              >
                <h2 id="delete-reading-test-title" className="text-base font-black text-[#1b1d22]">
                  Xóa Reading Test?
                </h2>
                <p className="mt-3 text-xs leading-6 text-slate-600">
                  Bạn có chắc muốn xóa <strong>{deletingTest.title}</strong> (#{deletingTest.id})?
                </p>
                {(deletingTest.readingExercises?.length ?? 0) > 0 && (
                    <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                      Đề này có {deletingTest.readingExercises.length} Passage. Việc xóa có thể ảnh hưởng
                      dữ liệu liên quan hoặc bị backend chặn bởi khóa ngoại.
                    </p>
                )}
                {deleteError && (
                    <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-600">
                      {deleteError}
                    </p>
                )}
                <div className="mt-6 flex justify-end gap-2">
                  <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setDeletingTest(null)}
                      className="rounded-xl border border-[#e4e7ed] px-4 py-2.5 text-xs font-bold disabled:opacity-50"
                  >
                    Hủy
                  </button>
                  <button
                      type="button"
                      disabled={deleting}
                      onClick={confirmDelete}
                      className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    <Trash2 size={15} /> {deleting ? "Đang xóa..." : "Xác nhận xóa"}
                  </button>
                </div>
              </div>
            </div>
        )}
      </div>
  );
}
