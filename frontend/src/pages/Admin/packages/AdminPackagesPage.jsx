import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import {
  createAdminPackage,
  deleteAdminPackage,
  getAdminPackages,
  updateAdminPackage,
  updateAdminPackageStatus,
} from "../../../services/paymentApi";

const SKILLS = [
  ["SPEAKING", "Speaking"],
  ["WRITING", "Writing"],
  ["TRANSLATION", "Translation"],
  ["READING", "Reading"],
  ["LISTENING", "Listening"],
];
const BADGES = { STANDARD: "Thường", POPULAR: "Phổ biến", BEST_VALUE: "Tiết kiệm nhất" };
const EMPTY_FORM = {
  code: "", name: "", description: "", displayBadge: "STANDARD", amount: "",
  durationDays: 30, includedSkills: [], features: "", isActive: true, displayOrder: 0,
};

const fieldClass = "mt-2 min-h-10 w-full rounded-xl border border-[#e4e7ed] bg-white px-3 font-normal outline-none focus:border-[#4f7cf7] disabled:bg-slate-50 disabled:text-slate-500";
const labelClass = "block text-xs font-bold text-[#1b1d22]";

const formatAmount = (value) => `${new Intl.NumberFormat("vi-VN").format(value)}đ`;
const skillName = (code) => SKILLS.find(([value]) => value === code)?.[1] || code;

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const sorting = useAdminTableSort(() => { setPage(1); });
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [busyId, setBusyId] = useState(null);

  // null: đóng; { id: null }: thêm mới; { id, ... }: chỉnh sửa
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState(null);

  const [deletingPackage, setDeletingPackage] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminPackages()
      .then((data) => { if (active) setPackages(data || []); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshVersion]);

  const reload = () => setRefreshVersion((version) => version + 1);

  const filtered = packages.filter((item) => {
    const term = search.trim().toLocaleLowerCase("vi");
    const matchSearch = [item.code, item.name].some((value) => value.toLocaleLowerCase("vi").includes(term));
    const matchStatus = !statusFilter || item.isActive === (statusFilter === "ACTIVE");
    return matchSearch && matchStatus;
  });
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const rows = sorting.sortRows(filtered).slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openForm = (item) => {
    setEditing(item ?? { id: null });
    setForm(item
      ? { ...item, features: item.features.join("\n") }
      : { ...EMPTY_FORM, displayOrder: Math.max(0, ...packages.map((entry) => entry.displayOrder)) + 1 });
    setFormError("");
    setNotice("");
  };
  const closeForm = () => { if (!saving) setEditing(null); };
  const setField = (field, value) => setForm((previous) => ({ ...previous, [field]: value }));
  const toggleSkill = (skill) => setField(
    "includedSkills",
    form.includedSkills.includes(skill)
      ? form.includedSkills.filter((item) => item !== skill)
      : [...form.includedSkills, skill],
  );

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (form.includedSkills.length === 0) {
      setFormError("Chọn ít nhất một kỹ năng.");
      return;
    }
    setSaving(true);
    setFormError("");
    const payload = {
      ...form,
      amount: Number(form.amount),
      durationDays: Number(form.durationDays),
      displayOrder: Number(form.displayOrder),
      features: form.features.split("\n").map((line) => line.trim()).filter(Boolean),
    };
    try {
      if (editing.id === null) await createAdminPackage(payload);
      else await updateAdminPackage(editing.id, payload);
      setNotice(editing.id === null ? "Đã thêm gói học." : "Đã cập nhật gói học.");
      setEditing(null);
      reload();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item) => {
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await updateAdminPackageStatus(item.id, !item.isActive);
      setNotice(item.isActive ? `Đã ẩn gói "${item.name}".` : `Đã mở bán lại gói "${item.name}".`);
      reload();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deletingPackage || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteAdminPackage(deletingPackage.id);
      setNotice(`Đã xóa gói "${deletingPackage.name}".`);
      setDeletingPackage(null);
      reload();
    } catch (requestError) {
      setDeleteError(requestError.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <AdminPageTitle title="Quản lý Packages" />
        </div>
        <button
          type="button"
          onClick={() => openForm(null)}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#4f7cf7] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#3d68d8]"
        >
          <Plus size={16} /> Thêm gói học
        </button>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />
      <Toast message={error} type="error" onClose={() => setError("")} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative max-w-lg min-w-[230px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Tìm kiếm mã hoặc tên gói..."
            aria-label="Tìm kiếm gói học"
            className="min-h-10 w-full rounded-xl border border-[#e4e7ed] bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-[#4f7cf7]"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
          aria-label="Lọc theo trạng thái"
          className="min-h-10 min-w-[150px] cursor-pointer rounded-xl border border-[#e4e7ed] bg-white px-3 text-xs font-semibold text-[#1b1d22] outline-none focus:border-[#4f7cf7]"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang mở bán</option>
          <option value="HIDDEN">Đã ẩn</option>
        </select>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
        {loading ? (
          <div role="status" className="px-4 py-12 text-center text-xs text-slate-500">Đang tải gói học...</div>
        ) : rows.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-[#6b7080]">
            <strong className="mb-1 block text-[#1b1d22]">Không tìm thấy gói học</strong>
            Thử đổi bộ lọc hoặc thêm gói mới.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-data-table w-full min-w-[900px] border-collapse text-left text-xs">
              <colgroup>
                <col style={{ width: "15%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "9%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "21%" }} />
              </colgroup>
              <thead>
                <tr>
                  <AdminSortHeader column="code" {...sorting}>Mã gói</AdminSortHeader>
                  <AdminSortHeader column="name" {...sorting}>Tên gói</AdminSortHeader>
                  <th scope="col">Kỹ năng</th>
                  <AdminSortHeader column="amount" {...sorting}>Giá</AdminSortHeader>
                  <AdminSortHeader column="durationDays" {...sorting}>Thời hạn</AdminSortHeader>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} className="border-b border-[#e4e7ed] last:border-b-0 hover:bg-slate-50 transition-colors">
                    <td className="break-all px-4 py-3 font-mono font-bold text-slate-600">{item.code}</td>
                    <td className="px-4 py-3">
                      <strong className="font-extrabold text-[#355fc8]">{item.name}</strong>
                      {item.displayBadge !== "STANDARD" && <span className="mt-1 block text-[10px] text-slate-500">{BADGES[item.displayBadge]}</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{item.includedSkills.map(skillName).join(", ")}</td>
                    <td className="px-4 py-3 font-extrabold">{formatAmount(item.amount)}</td>
                    <td className="px-4 py-3 text-slate-500">{item.durationDays} ngày</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${item.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                        {item.isActive ? "Đang mở bán" : "Đã ẩn"}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <AdminRowActions>
                        <button
                          type="button"
                          onClick={() => setDetail(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 transition-colors hover:bg-slate-200"
                        >
                          <Eye size={13} /> Xem chi tiết
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => toggleActive(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-600 transition-colors hover:bg-blue-100"
                        >
                          {item.isActive ? <><EyeOff size={13} /> Ẩn</> : <><Eye size={13} /> Hiện</>}
                        </button>
                        <button
                          type="button"
                          onClick={() => openForm(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-600 transition-colors hover:bg-amber-100"
                        >
                          <Pencil size={13} /> Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => { setDeletingPackage(item); setDeleteError(""); setNotice(""); }}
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

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="package-form-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 id="package-form-title" className="text-base font-black text-[#1b1d22]">
                {editing.id === null ? "Thêm gói học" : `Sửa gói ${editing.code}`}
              </h2>
              <button type="button" aria-label="Đóng" disabled={saving} onClick={closeForm} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={save}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  Mã gói *
                  <input required autoFocus={editing.id === null} maxLength={64} pattern="[A-Za-z0-9_]{3,64}" title="3-64 ký tự: chữ không dấu, số hoặc dấu gạch dưới" value={form.code} disabled={saving || editing.id !== null} onChange={(event) => setField("code", event.target.value.toUpperCase())} className={fieldClass} />
                </label>
                <label className={labelClass}>
                  Tên gói *
                  <input required maxLength={255} value={form.name} disabled={saving} onChange={(event) => setField("name", event.target.value)} className={fieldClass} />
                </label>
                <label className={labelClass}>
                  Giá (VND) *
                  <input required type="number" min={1} step={1} value={form.amount} disabled={saving} onChange={(event) => setField("amount", event.target.value)} className={fieldClass} />
                </label>
                <label className={labelClass}>
                  Thời hạn (ngày) *
                  <input required type="number" min={1} max={3650} value={form.durationDays} disabled={saving} onChange={(event) => setField("durationDays", event.target.value)} className={fieldClass} />
                </label>
                <label className={labelClass}>
                  Nhãn hiển thị
                  <select value={form.displayBadge} disabled={saving} onChange={(event) => setField("displayBadge", event.target.value)} className={fieldClass}>
                    {Object.entries(BADGES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className={labelClass}>
                  Thứ tự hiển thị
                  <input required type="number" min={0} max={9999} value={form.displayOrder} disabled={saving} onChange={(event) => setField("displayOrder", event.target.value)} className={fieldClass} />
                </label>
              </div>

              <fieldset className="mt-4">
                <legend className={labelClass}>Kỹ năng được mở *</legend>
                <div className="mt-2 flex flex-wrap gap-3">
                  {SKILLS.map(([value, label]) => (
                    <label key={value} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e4e7ed] px-3 py-2 text-xs">
                      <input type="checkbox" checked={form.includedSkills.includes(value)} disabled={saving} onChange={() => toggleSkill(value)} />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              {editing.soldCount > 0 && (
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  Gói này đã bán {editing.soldCount} lần. Đổi kỹ năng sẽ đổi quyền truy cập của cả người đã mua.
                </p>
              )}

              <label className={`${labelClass} mt-4`}>
                Mô tả *
                <textarea required maxLength={1000} rows={2} value={form.description} disabled={saving} onChange={(event) => setField("description", event.target.value)} className={`${fieldClass} py-2`} />
              </label>
              <label className={`${labelClass} mt-4`}>
                Quyền lợi (mỗi dòng một mục)
                <textarea rows={4} value={form.features} disabled={saving} onChange={(event) => setField("features", event.target.value)} className={`${fieldClass} py-2`} />
              </label>
              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1b1d22]">
                <input type="checkbox" checked={form.isActive} disabled={saving} onChange={(event) => setField("isActive", event.target.checked)} />
                Đang mở bán
              </label>

              {formError && <p role="alert" className="mt-3 text-xs font-bold text-red-600">{formError}</p>}

              <div className="mt-5 flex justify-end gap-2">
                <button type="button" disabled={saving} onClick={closeForm} className="rounded-xl border border-[#e4e7ed] px-4 py-2.5 text-xs font-bold disabled:opacity-50">Hủy</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#4f7cf7] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#3d68d8] disabled:opacity-50">
                  <Save size={15} /> {saving ? "Đang lưu..." : "Lưu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="package-detail-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="package-detail-title" className="text-base font-black text-[#1b1d22]">{detail.name}</h2>
              <button type="button" autoFocus aria-label="Đóng" onClick={() => setDetail(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <dl className="m-0 text-xs">
              {[
                ["Mã gói", detail.code],
                ["Giá", formatAmount(detail.amount)],
                ["Thời hạn", `${detail.durationDays} ngày`],
                ["Kỹ năng", detail.includedSkills.map(skillName).join(", ")],
                ["Nhãn hiển thị", BADGES[detail.displayBadge]],
                ["Thứ tự hiển thị", detail.displayOrder],
                ["Trạng thái", detail.isActive ? "Đang mở bán" : "Đã ẩn"],
                ["Số lượt đã bán", detail.soldCount],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 border-b border-[#e4e7ed] py-2.5">
                  <dt className="font-bold text-[#6b7080]">{label}</dt>
                  <dd className="m-0 break-all text-right font-semibold text-[#1b1d22]">{value}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mb-1 mt-4 text-xs font-bold text-[#6b7080]">Mô tả</h3>
            <p className="m-0 text-xs leading-6 text-[#1b1d22]">{detail.description}</p>
            <h3 className="mb-1 mt-4 text-xs font-bold text-[#6b7080]">Quyền lợi</h3>
            {detail.features.length ? (
              <ul className="m-0 list-disc pl-5 text-xs leading-6 text-[#1b1d22]">
                {detail.features.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
            ) : <p className="m-0 text-xs text-slate-500">Chưa có.</p>}
          </div>
        </div>
      )}

      {deletingPackage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-package-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 id="delete-package-title" className="text-base font-black text-[#1b1d22]">Xóa gói học?</h2>
            <p className="mt-3 text-xs leading-6 text-slate-600">
              Bạn có chắc muốn xóa <strong>{deletingPackage.name}</strong> ({deletingPackage.code})?
            </p>
            <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              Gói đã có đơn hàng hoặc người đang dùng thì không xóa được, chỉ có thể ẩn.
            </p>
            {deleteError && <p role="alert" className="mt-3 text-xs font-bold text-red-600">{deleteError}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" disabled={deleting} onClick={() => setDeletingPackage(null)} className="rounded-xl border border-[#e4e7ed] px-4 py-2.5 text-xs font-bold disabled:opacity-50">Hủy</button>
              <button type="button" disabled={deleting} onClick={confirmDelete} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50">
                <Trash2 size={15} /> {deleting ? "Đang xóa..." : "Xác nhận xóa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
