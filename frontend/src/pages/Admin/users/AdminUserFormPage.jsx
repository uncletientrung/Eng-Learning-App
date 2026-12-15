import Toast from "../../../components/ui/Toast";
import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getAdminUser, updateAdminUserProfile } from "../../../services/adminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";

const inputClass = "admin-field";

export default function AdminUserFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ name: "", username: "", email: "", phone: "" });
  const [loading, setLoading] = useState(true);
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
          username: data.username || "",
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
  }, [id]);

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
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><AdminPageTitle title="Chỉnh sửa người dùng" /><p className="mb-0 mt-[5px] text-[13px] text-[#6b7080]">{user ? `Cập nhật thông tin tài khoản #${user.id}.` : "Không tìm thấy người dùng."}</p></div>
        <Link className="admin-button" to="/admin/users"><ArrowLeft size={15} /> Quay lại</Link>
      </div>

      {error && <div className="
        mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px]
        py-[13px] text-[15px] text-[#a63240]
      " role="alert"><Toast message={error} type="error" /><p className="mb-2 mt-0">{error}</p><button type="button" className="admin-button" onClick={() => window.location.reload()}><RefreshCw size={14} /> Tải lại</button></div>}

      {!user && !error ? (
        <div className="admin-detail-card admin-list-empty">Không tìm thấy người dùng.</div>
      ) : user && (
        <form className="admin-detail-card" onSubmit={submit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-[15px] font-extrabold text-[#424b5a]">Họ và tên
              <input className={inputClass} name="name" value={form.name} onChange={updateField} maxLength={255} required />
            </label>
            <label className="grid gap-1.5 text-[15px] font-extrabold text-[#424b5a]">Username
              <input className={inputClass} name="username" value={form.username} onChange={updateField} maxLength={255} required />
            </label>
            <label className="grid gap-1.5 text-[15px] font-extrabold text-[#424b5a]">Email đăng nhập
              <input className={inputClass} name="email" type="email" value={form.email} onChange={updateField} maxLength={255} required />
            </label>
            <label className="grid gap-1.5 text-[15px] font-extrabold text-[#424b5a]">Số điện thoại
              <input className={inputClass} name="phone" type="tel" value={form.phone} onChange={updateField} maxLength={255} required />
            </label>
          </div>
          <div className="
            mt-5 rounded-xl border border-[#e4e7ed] bg-[#f7f8fb] px-4 py-3 text-[15px]
            text-[#6b7080]
          ">
            Vai trò: <strong className="text-[#1b1d22]">{user.role}</strong>. Trang này không thay đổi quyền, trạng thái hoặc mật khẩu.
          </div>
          <div className="mt-5 flex justify-end">
            <button type="submit" className="admin-button is-primary" disabled={saving}>
              <Save size={15} /> {saving ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
