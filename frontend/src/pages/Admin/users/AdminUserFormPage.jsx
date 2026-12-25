import { useEffect, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getAdminUser, updateAdminUserProfile } from "../../../services/adminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { fieldLabelClass, pageHeaderClass } from "../../../components/admin/adminUtils";

export default function AdminUserFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const backUrl = listUrl(`/admin/users/${id}`);
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ name: "", username: "", email: "", phone: "" });
  const [loading, setLoading] = useState(true);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getAdminUser(id)
      .then((data) => {
        if (!active) return;
        setUser(data);
        setForm({
          name: data.name || "",
          // Tài khoản tự đăng ký từ trước chưa có username: gợi ý bằng email.
          username: data.username || data.email || "",
          email: data.email || "",
          phone: data.phone || "",
        });
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, refreshVersion]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await updateAdminUserProfile(id, form);
      navigate(`/admin/users/${id}`, {
        replace: true,
        state: { notice: "Đã cập nhật thông tin người dùng." },
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="admin-detail-card admin-list-empty" role="status">Đang tải thông tin...</div>;
  }

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Users", to: "/admin/users" }, { label: user?.name, to: `/admin/users/${id}` }, { label: "Chỉnh sửa" }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title="Chỉnh sửa người dùng" /></div>
        <Link className="admin-button" to={backUrl}><ArrowLeft size={15} /> Chi tiết người dùng</Link>
      </div>

      <AdminErrorBox message={error} onRetry={user ? undefined : () => { setLoading(true); setError(""); setRefreshVersion((version) => version + 1); }} />

      {!user && !error ? (
        <div className="admin-detail-card admin-list-empty">Không tìm thấy người dùng.</div>
      ) : user && (
        <form className="admin-detail-card" onSubmit={submit} onInput={markDirty}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={fieldLabelClass}>Họ và tên *
              <input className="admin-field" name="name" value={form.name} onChange={updateField} maxLength={255} required />
            </label>
            <label className={fieldLabelClass}>Username *
              <input className="admin-field" name="username" value={form.username} onChange={updateField} maxLength={255} required />
            </label>
            <label className={fieldLabelClass}>Email đăng nhập *
              <input className="admin-field" name="email" type="email" value={form.email} onChange={updateField} maxLength={255} required />
            </label>
            <label className={fieldLabelClass}>Số điện thoại
              <input className="admin-field" name="phone" type="tel" value={form.phone} onChange={updateField} maxLength={255} />
            </label>
          </div>
          <p className="mb-0 mt-5 text-[15px] text-(--am-muted)">Trang này không thay đổi vai trò, trạng thái hoặc mật khẩu.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Link className="admin-button" to={backUrl}>Hủy</Link>
            <button type="submit" className="admin-button is-primary" disabled={saving}>
              <Save size={15} /> {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
