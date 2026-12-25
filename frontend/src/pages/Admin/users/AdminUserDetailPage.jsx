import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Flame, Mail, Pencil, Phone, ShieldCheck, ShieldOff, UserRound } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getCurrentUser } from "../../../services/authApi";
import { getAdminUser, updateAdminUserStatus } from "../../../services/adminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";

function formatDate(value) {
  if (!value) return "Chưa ghi nhận";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "Chưa ghi nhận"
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "long" }).format(date);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

const skillName = (code) => code.charAt(0) + code.slice(1).toLowerCase();

const activityItems = [
  ["Writing", "writingAttempts"],
  ["Reading", "readingAttempts"],
  ["Listening", "listeningAttempts"],
  ["Speaking", "speakingAttempts"],
  ["Translation", "translationAttempts"],
  ["Tiến độ từ vựng", "vocabularyProgressItems"],
  ["Tiến độ Translation", "translationProgressItems"],
];

export default function AdminUserDetailPage() {
  const ask = useAdminConfirm();
  const { id } = useParams();
  const location = useLocation();
  const currentUserId = Number(getCurrentUser()?.id);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busy, setBusy] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => {
    let active = true;
    getAdminUser(id)
      .then((data) => {
        if (active) {
          setUser(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, refreshVersion]);

  async function changeStatus() {
    const nextIsActive = !user.isActive;
    const action = nextIsActive ? "mở khóa" : "khóa";
    if (!await ask({
      title: nextIsActive ? "Mở khóa tài khoản?" : "Khóa tài khoản?",
      message: <>Bạn có chắc muốn {action} tài khoản <strong>{user.name}</strong> (#{user.id})?</>,
      note: nextIsActive ? "Người dùng sẽ đăng nhập lại được." : "Người dùng sẽ không đăng nhập được cho đến khi được mở khóa.",
      danger: !nextIsActive,
      icon: nextIsActive ? ShieldCheck : ShieldOff,
      confirmLabel: nextIsActive ? "Mở khóa" : "Khóa tài khoản",
    })) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateAdminUserStatus(user.id, nextIsActive);
      setNotice(`Đã ${action} tài khoản ${user.name}.`);
      setLoading(true);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function reload() {
    setError("");
    setLoading(true);
    setRefreshVersion((version) => version + 1);
  }

  if (loading) {
    return <div className="admin-detail-card admin-list-empty" role="status">Đang tải hồ sơ người dùng...</div>;
  }

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Users", to: "/admin/users" }, { label: user?.name }]} />
      <AdminErrorBox message={error} onRetry={reload} />
      <Toast message={notice} onClose={() => setNotice("")} />
      {!user && !error ? (
        <div className="admin-detail-card admin-list-empty">Không tìm thấy người dùng.</div>
      ) : user && (
        <>
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <AdminPageTitle title={user.name} highlight={false} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className="admin-button" to={listUrl("/admin/users")}><ArrowLeft size={15} /> Danh sách</Link>
              <Link className="admin-button is-primary" to={`/admin/users/${user.id}/edit`}><Pencil size={14} /> Chỉnh sửa</Link>
              {user.id !== currentUserId && <button type="button" className={`admin-button ${user.isActive ? "is-danger" : ""}`} disabled={busy} onClick={changeStatus}>{user.isActive ? <><ShieldOff size={14} /> Khóa tài khoản</> : <><ShieldCheck size={14} /> Mở khóa</>}</button>}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <section className="admin-detail-card">
              <h3>Thông tin tài khoản</h3>
              <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#f1f3f7] p-4">
                <span className="
                  inline-flex size-14 shrink-0 items-center justify-center rounded-xl bg-[#e7edff]
                  text-2xl font-black text-[#355fc8]
                ">{user.name.trim().charAt(0).toUpperCase() || "U"}</span>
                <div className="min-w-0"><strong className="block truncate text-xl">{user.name}</strong><span className="mt-0.5 block text-[15px] text-[#6b7080]">@{user.username} · #{user.id}</span></div>
              </div>
              <dl className="admin-detail-list">
                <div className="flex items-start gap-3"><Mail size={20} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt>Email</dt><dd>{user.email}</dd></div></div>
                <div className="flex items-start gap-3"><Phone size={20} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt>Điện thoại</dt><dd>{user.phone}</dd></div></div>
                <div className="flex items-start gap-3"><UserRound size={20} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt>Vai trò</dt><dd>{user.role}</dd></div></div>
                <div className="flex items-start gap-3"><ShieldCheck size={20} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt>Trạng thái</dt><dd><span className={`admin-badge ${user.isActive ? "admin-badge-green" : "admin-badge-red"}`}>{user.isActive ? "Đang hoạt động" : "Đã khóa"}</span></dd></div></div>
                <div className="flex items-start gap-3"><Flame size={20} className="mt-0.5 shrink-0 text-[#a76a00]" /><div><dt>Chuỗi ngày học</dt><dd>{user.currentStreak} ngày</dd></div></div>
                <div className="flex items-start gap-3"><CalendarDays size={20} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt>Ngày học gần nhất</dt><dd>{formatDate(user.lastStudyDate)}</dd></div></div>
              </dl>
              <p className="mb-0 mt-5 border-t border-[#e4e7ed] pt-4 text-sm leading-6 text-[#6b7080]">Mật khẩu và dữ liệu xác thực không được hiển thị trong trang quản trị.</p>
            </section>

            <section className="admin-detail-card">
              <h3>Hoạt động học tập</h3>
              <p>Số lượt làm và tiến độ được tổng hợp từ dữ liệu hiện có.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {activityItems.map(([label, key]) => (
                  <div className="rounded-xl border border-[#e4e7ed] bg-[#f1f3f7] p-5" key={key}>
                    <span className="block text-[15px] font-bold text-[#6b7080]">{label}</span>
                    <strong className="mt-1 block text-3xl font-black tracking-[-.03em] text-[#1b1d22]">{user.activity?.[key] ?? 0}</strong>
                    <span className="text-sm text-[#6b7080]">{key.includes("Progress") ? "mục tiến độ" : "lượt làm"}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="admin-detail-card mt-5 overflow-hidden">
            <h3>Gói Premium</h3>
            <p>Các kỹ năng còn hạn, tính từ những gói người dùng đã mua.</p>
            {user.role?.toUpperCase() === "ADMIN" ? (
              <p className="m-0 py-6 text-center text-[#6b7080]">Toàn quyền (Admin), không cần mua gói.</p>
            ) : !user.activeSkills?.length ? (
              <p className="m-0 py-6 text-center text-[#6b7080]">Chưa có kỹ năng nào còn hạn.</p>
            ) : (
              <div className="admin-detail-table-scroll">
                <table className="admin-data-table admin-detail-table">
                  <thead><tr><th scope="col">Kỹ năng</th><th scope="col">Hạn đến</th><th scope="col">Trạng thái</th></tr></thead>
                  <tbody>
                    {user.activeSkills.map((item) => (
                      <tr key={item.skillCode}>
                        <td className="whitespace-nowrap font-extrabold">{skillName(item.skillCode)}</td>
                        <td className="whitespace-nowrap">{formatDateTime(item.expiresAtUtc)}</td>
                        <td><span className="admin-badge admin-badge-green">Đang hoạt động</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
