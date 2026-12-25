import { useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { createAdminUser } from "../../../services/adminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { fieldLabelClass, pageHeaderClass } from "../../../components/admin/adminUtils";

export default function AdminUserCreatePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
  });
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const user = await createAdminUser(form);
      navigate(`/admin/users/${user.id}`, {
        replace: true,
        state: { notice: "Đã tạo tài khoản người dùng." },
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Users", to: "/admin/users" }, { label: "Thêm người dùng" }]} />
      <div className={pageHeaderClass}>
        <div>
          <AdminPageTitle title="Thêm người dùng" />
        </div>
        <Link className="admin-button" to={listUrl("/admin/users")}><ArrowLeft size={15} /> Danh sách</Link>
      </div>

      <AdminErrorBox message={error} />

      <form className="admin-detail-card" onSubmit={submit} onInput={markDirty}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={fieldLabelClass}>Họ và tên *
            <input className="admin-field" name="name" value={form.name} onChange={updateField} maxLength={255} autoComplete="name" required />
          </label>
          <label className={fieldLabelClass}>Username *
            <input className="admin-field" name="username" value={form.username} onChange={updateField} maxLength={255} autoComplete="username" required />
          </label>
          <label className={fieldLabelClass}>Email đăng nhập *
            <input className="admin-field" name="email" type="email" value={form.email} onChange={updateField} maxLength={255} autoComplete="email" required />
          </label>
          <label className={fieldLabelClass}>Số điện thoại *
            <input className="admin-field" name="phone" type="tel" value={form.phone} onChange={updateField} maxLength={255} autoComplete="tel" required />
          </label>
          <label className={`${fieldLabelClass} sm:col-span-2`}>Mật khẩu ban đầu *
            <input className="admin-field" name="password" type="password" value={form.password} onChange={updateField} minLength={8} maxLength={255} autoComplete="new-password" required />
            <span className="font-normal text-[#6b7080]">Tối thiểu 8 ký tự. Hãy lưu lại vì mật khẩu sẽ không hiển thị lại.</span>
          </label>
        </div>
        <p className="mb-0 mt-5 text-[15px] text-(--am-muted)">Tài khoản mới là học viên và hoạt động ngay. Trang này không cấp quyền quản trị.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Link className="admin-button" to={listUrl("/admin/users")}>Hủy</Link>
          <button type="submit" className="admin-button is-primary" disabled={saving}>
            <Save size={15} /> {saving ? "Đang tạo..." : "Tạo tài khoản"}
          </button>
        </div>
      </form>
    </div>
  );
}
