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
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  deleteReadingTest,
  getReadingTests,
  setReadingTestStatus,
  updateReadingTest,
} from "../../../services/readingAdminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import ReadingBreadcrumb from "./ReadingBreadcrumb.jsx";
import { getReadingState, rememberTest, rememberTests } from "./readingStore.js";
import { uploadTestImage } from "../../../services/testImageUpload.js";
import useUrlState from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminModal from "../../../components/admin/AdminModal";
import AdminConfirmDialog from "../../../components/admin/AdminConfirmDialog";
import { fieldLabelClass } from "../../../components/admin/adminUtils";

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
  const [search, setSearch] = useUrlState("search", "");
  const [levelFilter, setLevelFilter] = useUrlState("level", "");
  const [statusFilter, setStatusFilter] = useUrlState("status", "");
  const [busyId, setBusyId] = useState(null);
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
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
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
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

  const reload = () => {
    setLoading(true);
    setError("");
    setRefreshVersion((version) => version + 1);
  };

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
    setPreviewUrl("");
    setNotice("");
  };

  const closeEdit = () => {
    setEditingTest(null);
    setImageFile(null);
    setPreviewUrl("");
    setEditError("");
  };

  const handleEditImageChange = (event) => {
    const file = event.target.files?.[0];
    setImageFile(null);
    setPreviewUrl("");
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
    setPreviewUrl(URL.createObjectURL(file));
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
      setPreviewUrl("");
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
        <ReadingBreadcrumb />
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

        <Toast message={notice} onClose={() => setNotice("")} />
        <AdminErrorBox message={error} onRetry={reload} />

        <div className="admin-list-filters">
          <label>
            <Search size={16} />
            <input
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                placeholder="Tìm kiếm tên đề Reading..."
                aria-label="Tìm kiếm đề Reading"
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

        {(loading || !error || tests.length > 0) && <section className="admin-list-table-wrap">
          {loading && !tests.length ? (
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
        </section>}

        {editingTest && (
            <AdminModal
                title={`Sửa đề Reading #${editingTest.id}`}
                busy={saving}
                dirty={Boolean(imageFile) || editForm.title !== (editingTest.title ?? "") || editForm.level !== (editingTest.level ?? "")}
                onClose={closeEdit}
            >
                <form className="grid gap-4" onSubmit={saveEdit}>
                  <label className={fieldLabelClass}>
                    Tiêu đề *
                    <input
                        required
                        autoFocus
                        value={editForm.title}
                        disabled={saving}
                        onChange={(event) => setEditForm((prev) => ({ ...prev, title: event.target.value }))}
                        className="admin-field"
                    />
                  </label>
                  <label className={fieldLabelClass}>
                    Độ khó *
                    <select
                        required
                        value={editForm.level}
                        disabled={saving}
                        onChange={(event) => setEditForm((prev) => ({ ...prev, level: event.target.value }))}
                        className="admin-field"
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
                  <div>
                    <label htmlFor="edit-reading-test-image" className="mb-1.5 block font-extrabold">Hình ảnh đề thi</label>
                    <div className="mb-3 flex items-center justify-center rounded-xl border border-(--am-line) bg-(--am-subtle) p-3">
                      {previewUrl || editForm.imageUrl ? (
                          <img
                              src={previewUrl || editForm.imageUrl}
                              alt="Hình ảnh đề Reading"
                              className="h-[160px] max-w-full rounded-lg object-contain"
                          />
                      ) : (
                          <span className="flex h-[100px] items-center text-[15px] text-(--am-muted)">Chưa có hình ảnh</span>
                      )}
                    </div>
                    <input
                        id="edit-reading-test-image"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={saving}
                        onChange={handleEditImageChange}
                        className="admin-file"
                    />
                    <p className="mt-2 text-[14px] text-(--am-muted)">JPG, PNG hoặc WEBP, tối đa 5 MB. Không chọn ảnh mới thì giữ ảnh hiện tại.</p>
                  </div>
                  <AdminErrorBox message={editError} />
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
                        disabled={saving}
                        className="admin-button is-primary"
                    >
                      <Save size={15} /> {saving ? "Đang lưu..." : "Lưu thay đổi"}
                    </button>
                  </div>
                </form>
            </AdminModal>
        )}

        {deletingTest && (
            <AdminConfirmDialog
                title="Xóa đề Reading?"
                message={<>Bạn có chắc muốn xóa <strong>{deletingTest.title}</strong> (#{deletingTest.id})?</>}
                note={`Đề cùng ${deletingTest.readingExercises?.length ?? 0} Passage bên trong sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.`}
                pending={deleting}
                error={deleteError}
                onCancel={() => setDeletingTest(null)}
                onConfirm={confirmDelete}
            />
        )}
      </div>
  );
}
