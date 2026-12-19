import { countReadingQuestions } from "../../../utils/questionNumbers.js";
import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  FilePlus2,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  deleteReadingTest,
  getReadingTests,
  setReadingTestStatus,
  updateReadingTest,
} from "../../../services/readingAdminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { getReadingState, rememberTest, rememberTests } from "./readingStore.js";
import { uploadTestImage } from "../../../services/testImageUpload.js";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" });
const LEVELS = ["EASY", "MEDIUM", "HARD"];
const countQuestions = (test) =>
    (test.readingExercises ?? []).reduce((sum, passage) => sum + countReadingQuestions(passage.readingQuestions), 0);

export default function AdminReadingExercisePage() {
  const location = useLocation();
  const [tests, setTests] = useState(() => getReadingState().complete ? getReadingState().tests : []);
  const [loading, setLoading] = useState(() => !getReadingState().complete);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice ?? "");
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [busyId, setBusyId] = useState(null);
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
    getReadingTests(controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) {
            const loaded = Array.isArray(data) ? data : data?.items ?? [];
            setTests(loaded);
            rememberTests(loaded);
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

      const matchStatus =
          !statusFilter ||
          (test.isActive ? "PUBLISHED" : "HIDDEN") === statusFilter;

      return matchSearch && matchLevel && matchStatus;
    });
  }, [tests, search, levelFilter, statusFilter]);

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
    if (!title || !editForm.level) {
      setEditError("Vui lòng nhập tên đề Reading và độ khó.");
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
      setNotice(`Đã cập nhật đề Reading #${editingTest.id} thành công.`);
      setEditingTest(null);
      setImageFile(null);
      setRefreshVersion((v) => v + 1);
    } catch (err) {
      setEditError(err.message || "Không thể cập nhật đề Reading.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (test) => {
    const isActive = !test.isActive;
    setBusyId(test.id);
    setError("");
    setNotice("");
    try {
      await setReadingTestStatus(test.id, isActive);
      setTests((prev) => prev.map((item) => item.id === test.id ? { ...item, isActive } : item));
      rememberTest({ ...test, isActive });
      setNotice(`Đã chuyển đề sang trạng thái ${isActive ? "công khai" : "đã ẩn"}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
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
      setNotice(`Đã xóa đề Reading #${id} thành công.`);
      setDeletingTest(null);
      setRefreshVersion((v) => v + 1);
    } catch (err) {
      setDeleteError(
          err.message || "Không thể xóa đề Reading. Kiểm tra ràng buộc dữ liệu trên backend."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
      <div>
        <div className="mb-5.5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <AdminPageTitle title="Quản lý đề Reading" />
          </div>
          <Link
              to="/admin/reading/create"
              className="admin-list-create"
          >
            <Plus size={16} /> Thêm đề Reading
          </Link>
        </div>

        {notice && (
            <Toast message={notice} onClose={() => setNotice("")} />
        )}
        {error && (
            <Toast message={error} type="error" onClose={() => setError("")} />
        )}

        <div className="admin-list-filters">
          <label>
            <Search size={16} />
            <input
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                placeholder="Tìm kiếm tên đề Reading..."
            />
          </label>
          <select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo độ khó"
          >
            <option value="">Tất cả độ khó</option>

            {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
            ))}
          </select>
          <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Lọc theo trạng thái"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="PUBLISHED">Công khai</option>
            <option value="HIDDEN">Đã ẩn</option>
          </select>
        </div>

        <section className="admin-list-table-wrap">
          {loading ? (
              <div role="status" className="admin-list-empty">
                Đang tải đề Reading...
              </div>
          ) : rows.length === 0 ? (
              <div className="admin-list-empty">
                <strong className="mb-1 block text-[#1b1d22]">Không tìm thấy đề Reading</strong>
                Thử đổi bộ lọc hoặc tạo đề mới.
              </div>
          ) : (
              <div className="overflow-x-auto">
                <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "6%" }} />
                  <col style={{ width: "22%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "30%" }} />
                </colgroup>
                  <thead>
                    <tr>
                      <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                      <AdminSortHeader column="title" {...sorting}>Tiêu đề</AdminSortHeader>
                      <AdminSortHeader column="passageCount" {...sorting}>Passage</AdminSortHeader>
                      <th scope="col">Độ khó</th>
                      <th scope="col">Trạng thái</th>
                      <AdminSortHeader column="createdAt" {...sorting}>Ngày tạo</AdminSortHeader>
                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                  {rows.map((test) => (
                      <tr key={test.id}>
                        <td>#{test.id}</td>
                        <td>
                          <Link
                              className="admin-list-name"
                              to={`/admin/reading/${test.id}`}
                          >
                            {test.title || "(Chưa đặt tên)"}
                          </Link>
                          <span className="admin-list-sub">{countQuestions(test)} câu hỏi</span>
                        </td>
                        <td>
                          <span className="admin-badge">{test.readingExercises?.length ?? 0} Passage</span>
                        </td>
                        <td>
                          <span className={`admin-badge ${test.level?.toUpperCase() === "EASY" ? "admin-badge-green" : test.level?.toUpperCase() === "MEDIUM" ? "admin-badge-amber" : test.level?.toUpperCase() === "HARD" ? "admin-badge-red" : ""}`}>
                            {test.level?.toUpperCase() || "—"}
                          </span>
                        </td>
                        <td>
                          <span className={`admin-badge ${test.isActive ? "admin-badge-green" : "admin-badge-red"}`}>
                            {test.isActive ? "Công khai" : "Đã ẩn"}
                          </span>
                        </td>
                        <td>
                          {test.createdAt && !Number.isNaN(new Date(test.createdAt).getTime())
                              ? dateFormat.format(new Date(test.createdAt))
                              : "—"}
                        </td>
                        <td>
                          <AdminRowActions>
                            <Link
                                to={`/admin/reading/${test.id}`}
                            >
                              Xem các Passage <ArrowUpRight size={14} />
                            </Link>

                            <button
                                type="button"
                                onClick={() => openEdit(test)}
                            >
                              <Pencil size={13} /> Sửa
                            </button>

                            <button
                                type="button"
                                disabled={busyId === test.id}
                                onClick={() => changeStatus(test)}
                            >
                              <FilePlus2 size={13} />
                              {test.isActive ? "Ẩn" : "Công khai"}
                            </button>
                            <button
                                type="button"
                                onClick={() => openDelete(test)}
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
                  className="admin-dialog max-h-[90vh] w-full max-w-lg overflow-y-auto"
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <h2 id="edit-reading-test-title" className="text-base font-black text-[#1b1d22]">
                      Sửa đề Reading #{editingTest.id}
                    </h2>
                    <p className="mt-1 text-[15px] text-[#6b7080]">Cập nhật tên đề, độ khó và hình ảnh.</p>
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
                  <label className="mb-4 block text-[15px] font-bold text-[#1b1d22]">
                    Tiêu đề *
                    <input
                        required
                        autoFocus
                        value={editForm.title}
                        disabled={saving}
                        onChange={(event) => setEditForm((prev) => ({ ...prev, title: event.target.value }))}
                        className="admin-field mt-2"
                    />
                  </label>
                  <label className="mb-5 block text-[15px] font-bold text-[#1b1d22]">
                    Độ khó *
                    <select
                        value={editForm.level}
                        disabled={saving}
                        onChange={(event) => setEditForm((prev) => ({ ...prev, level: event.target.value }))}
                        className="admin-field mt-2"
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
                    <label htmlFor="edit-reading-test-image" className="mb-2 block text-[15px] font-bold text-[#1b1d22]">
                      Hình ảnh đề thi
                    </label>
                    <div className="mb-3 flex items-center justify-center rounded-xl border border-[#e4e7ed] bg-slate-50 p-3">
                      {previewUrl || editForm.imageUrl ? (
                          <img
                              src={previewUrl || editForm.imageUrl}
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
                        id="edit-reading-test-image"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={saving}
                        onChange={handleEditImageChange}
                        className="w-full cursor-pointer rounded-xl border border-[#e4e7ed] p-3 text-[15px] file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-[15px] file:font-bold file:text-blue-600 disabled:opacity-50"
                    />
                    <p className="mt-2 text-[14px] text-[#6b7080]">
                      Hỗ trợ JPG, PNG, WEBP. Tối đa 5MB. Không chọn ảnh mới nếu muốn giữ ảnh hiện tại.
                    </p>
                  </div>
                  {editError && (
                      <Toast message={editError} type="error" onClose={() => setEditError("")} />
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={closeEdit}
                        className="admin-button"
                    >
                      Hủy
                    </button>
                    <button
                        type="submit"
                        disabled={saving || !editForm.title.trim() || !editForm.level}
                        className="admin-button is-primary"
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
                  className="admin-dialog w-full max-w-md"
              >
                <h2 id="delete-reading-test-title" className="text-base font-black text-[#1b1d22]">
                  Xóa đề Reading?
                </h2>
                <p className="mt-3 text-[15px] leading-6 text-slate-600">
                  Bạn có chắc muốn xóa <strong>{deletingTest.title}</strong> (#{deletingTest.id})?
                </p>
                <p className="mt-2 rounded-lg bg-amber-50 p-3 text-[15px] leading-5 text-amber-800">
                  Đề cùng {deletingTest.readingExercises?.length ?? 0} Passage bên trong sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.
                </p>
                {deleteError && (
                    <Toast message={deleteError} type="error" onClose={() => setDeleteError("")} />
                )}
                <div className="mt-6 flex justify-end gap-2">
                  <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setDeletingTest(null)}
                      className="admin-button"
                  >
                    Hủy
                  </button>
                  <button
                      type="button"
                      disabled={deleting}
                      onClick={confirmDelete}
                      className="admin-button is-delete"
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
