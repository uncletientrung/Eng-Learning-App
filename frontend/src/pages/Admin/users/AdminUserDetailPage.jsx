import Toast from "../../../components/ui/Toast";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Flame, Mail, Pencil, Phone, RefreshCw, ShieldCheck, ShieldOff, UserRound } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getCurrentUser } from "../../../services/authApi";
import { getAdminUser, updateAdminUserStatus } from "../../../services/adminApi";
import { getAdminUserPaymentOrders, reviewAdminPaymentOrder } from "../../../services/paymentApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";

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

function formatAmount(value) {
  return `${new Intl.NumberFormat("vi-VN").format(value)}đ`;
}

function orderStatusLabel(status) {
  if (status === "PAID") return "Đã thanh toán";
  if (status === "REJECTED") return "Từ chối";
  return "Chờ xác nhận";
}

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
  const { id } = useParams();
  const location = useLocation();
  const currentUserId = Number(getCurrentUser()?.id);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busy, setBusy] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [ordersState, setOrdersState] = useState({
    userId: null,
    orders: [],
    loading: true,
    error: "",
  });
  const [busyOrderId, setBusyOrderId] = useState(null);
  const ordersLoading = String(ordersState.userId) !== String(id) || ordersState.loading;
  const orders = String(ordersState.userId) === String(id) ? ordersState.orders : [];
  const ordersError = String(ordersState.userId) === String(id) ? ordersState.error : "";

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
    getAdminUserPaymentOrders(id)
      .then((data) => {
        if (active) {
          setOrdersState({ userId: id, orders: data || [], loading: false, error: "" });
        }
      })
      .catch((requestError) => {
        if (active) setOrdersState({ userId: id, orders: [], loading: false, error: requestError.message });
      });
    return () => { active = false; };
  }, [id, refreshVersion]);

  async function changeStatus() {
    const nextIsActive = !user.isActive;
    const action = nextIsActive ? "mở khóa" : "khóa";
    if (!window.confirm(`Bạn có chắc muốn ${action} tài khoản "${user.name}"?`)) return;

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

  async function reviewOrder(order, status) {
    const isPaid = status === "PAID";
    const action = isPaid ? "xác nhận đã nhận tiền và kích hoạt gói" : "từ chối đơn thanh toán";
    if (!window.confirm(`Bạn đã đối soát giao dịch ${order.transferContent} và muốn ${action}?`)) return;

    let note = "";
    if (!isPaid) {
      const enteredNote = window.prompt("Lý do từ chối (có thể để trống):");
      if (enteredNote === null) return;
      note = enteredNote.trim();
    }

    setBusyOrderId(order.id);
    setError("");
    setNotice("");
    try {
      await reviewAdminPaymentOrder(order.id, status, note);
      setNotice(isPaid ? "Đã xác nhận thanh toán và kích hoạt gói." : "Đã từ chối đơn thanh toán.");
      setLoading(true);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyOrderId(null);
    }
  }

  if (loading) {
    return <div className="
      mx-auto max-w-[1100px] rounded-2xl border border-[#e4e7ed] bg-white px-4
      py-10 text-center text-xs text-[#6b7080]
    " role="status">Đang tải hồ sơ người dùng...</div>;
  }

  return (
    <div className="mx-auto w-full max-w-[1100px]">
      {error && <div className="
        mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px]
        py-[13px] text-xs text-[#a63240]
      " role="alert"><Toast message={error} type="error" /><p className="mb-2 mt-0">{error}</p><button type="button" className="
        inline-flex items-center gap-2 rounded-[9px] border border-[#e4e7ed]
        bg-white px-3 py-2 font-extrabold text-[#1b1d22]
      " onClick={reload}><RefreshCw size={14} /> Thử lại</button></div>}
      <Toast message={notice} onClose={() => setNotice("")} />
      {!user && !error ? (
        <div className="
          rounded-2xl border border-[#e4e7ed] bg-white px-4 py-10 text-center text-xs
          text-[#6b7080]
        ">Không tìm thấy người dùng.</div>
      ) : user && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <AdminPageTitle title={user.name} highlight={false} />
              <p className="mb-0 mt-[5px] text-[13px] text-[#6b7080]">Hồ sơ người dùng #{user.id} · @{user.username}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className="
                inline-flex min-h-[39px] items-center justify-center gap-[7px]
                rounded-[10px] border border-[#e4e7ed] bg-white px-3 py-2 text-[11px]
                font-extrabold text-[#1b1d22] no-underline hover:bg-[#f1f3f7]
              " to="/admin/users"><ArrowLeft size={15} /> Danh sách</Link>
              <Link className="
                inline-flex min-h-[39px] items-center justify-center gap-[7px]
                rounded-[10px] border border-[#4f7cf7] bg-[#4f7cf7] px-3 py-2 text-[11px]
                font-extrabold text-white no-underline hover:bg-[#3d68d8]
              " to={`/admin/users/${user.id}/edit`}><Pencil size={14} /> Chỉnh sửa</Link>
              {user.id !== currentUserId && <button type="button" className={`
                inline-flex min-h-[39px] items-center justify-center gap-[7px]
                rounded-[10px] border bg-white px-3 py-2 text-[11px] font-extrabold
                disabled:opacity-55 ${user.isActive ? "border-[#f1c1c5] text-[#a63240] hover:bg-[#fff4f5]" : "border-[#b9e8cc] text-[#187347] hover:bg-[#effaf3]"}
              `} disabled={busy} onClick={changeStatus}>{user.isActive ? <><ShieldOff size={14} /> Khóa tài khoản</> : <><ShieldCheck size={14} /> Mở khóa</>}</button>}
            </div>
          </div>

          <div className="grid gap-[14px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <section className="rounded-2xl border border-[#e4e7ed] bg-white p-5 shadow-[0_7px_22px_#17203308]">
              <h3 className="mb-4 mt-0 text-sm font-black">Thông tin tài khoản</h3>
              <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#f7f8fb] p-3">
                <span className="
                  inline-flex size-12 items-center justify-center rounded-xl bg-[#e7edff]
                  text-lg font-black text-[#355fc8]
                ">{user.name.trim().charAt(0).toUpperCase() || "U"}</span>
                <div className="min-w-0"><strong className="block truncate text-sm">{user.name}</strong><span className="mt-1 block text-xs text-[#6b7080]">@{user.username}</span></div>
              </div>
              <dl className="grid gap-3 text-xs">
                <div className="flex items-start gap-2"><Mail size={15} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt className="text-[10px] font-bold text-[#6b7080]">Email</dt><dd className="mt-0.5 break-all font-semibold">{user.email}</dd></div></div>
                <div className="flex items-start gap-2"><Phone size={15} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt className="text-[10px] font-bold text-[#6b7080]">Điện thoại</dt><dd className="mt-0.5 font-semibold">{user.phone}</dd></div></div>
                <div className="flex items-start gap-2"><UserRound size={15} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt className="text-[10px] font-bold text-[#6b7080]">Vai trò</dt><dd className="mt-0.5 font-semibold">{user.role}</dd></div></div>
                <div><dt className="text-[10px] font-bold text-[#6b7080]">Gói Premium</dt><dd className="mt-0.5 font-semibold">{user.role?.toUpperCase() === "ADMIN" ? "Toàn quyền (Admin)" : user.premiumPlanName || user.premiumPlanCode?.replaceAll("_", " ") || "Chưa mua gói"}</dd></div>
                {user.role?.toUpperCase() !== "ADMIN" && user.premiumPlanCode && <div><dt className="text-[10px] font-bold text-[#6b7080]">Hạn Premium</dt><dd className="mt-0.5 font-semibold">{formatDateTime(user.premiumExpiresAtUtc)}</dd></div>}
                <div><dt className="text-[10px] font-bold text-[#6b7080]">Trạng thái</dt><dd className={`
                  mt-1 inline-flex rounded-full px-2 py-1 text-[10px] font-black ${user.isActive ? "bg-[#e7f7ee] text-[#188452]" : "bg-[#fce9eb] text-[#b63a48]"}
                `}>{user.isActive ? "Đang hoạt động" : "Đã khóa"}</dd></div>
                <div className="flex items-start gap-2"><Flame size={15} className="mt-0.5 shrink-0 text-[#a76a00]" /><div><dt className="text-[10px] font-bold text-[#6b7080]">Chuỗi ngày học</dt><dd className="mt-0.5 font-semibold">{user.currentStreak} ngày</dd></div></div>
                <div className="flex items-start gap-2"><CalendarDays size={15} className="mt-0.5 shrink-0 text-[#6b7080]" /><div><dt className="text-[10px] font-bold text-[#6b7080]">Ngày học gần nhất</dt><dd className="mt-0.5 font-semibold">{formatDate(user.lastStudyDate)}</dd></div></div>
              </dl>
              <p className="mb-0 mt-5 border-t border-[#e4e7ed] pt-3 text-[10px] leading-5 text-[#6b7080]">Mật khẩu và dữ liệu xác thực không được hiển thị trong trang quản trị.</p>
            </section>

            <section className="rounded-2xl border border-[#e4e7ed] bg-white p-5 shadow-[0_7px_22px_#17203308]">
              <h3 className="mb-1 mt-0 text-sm font-black">Hoạt động học tập</h3>
              <p className="mb-4 mt-0 text-xs text-[#6b7080]">Số lượt làm và tiến độ được tổng hợp từ dữ liệu hiện có.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {activityItems.map(([label, key]) => (
                  <div className="rounded-xl border border-[#e4e7ed] bg-[#fbfcfe] p-4" key={key}>
                    <span className="block text-[10px] font-bold text-[#6b7080]">{label}</span>
                    <strong className="mt-1 block text-xl font-black tracking-[-.03em] text-[#1b1d22]">{user.activity?.[key] ?? 0}</strong>
                    <span className="text-[10px] text-[#6b7080]">{key.includes("Progress") ? "mục tiến độ" : "lượt làm"}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="mt-[14px] overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
            <div className="border-b border-[#e4e7ed] px-5 py-4">
              <h3 className="m-0 text-sm font-black">Lịch sử mua gói</h3>
              <p className="mb-0 mt-1 text-xs text-[#6b7080]">Đơn đã tạo, trạng thái thanh toán và mã để đối soát.</p>
            </div>
            {ordersError && <p role="alert" className="m-4 rounded-lg bg-[#fff4f5] p-3 text-xs text-[#a63240]"><Toast message={ordersError} type="error" />{ordersError}</p>}
            {ordersLoading ? (
              <p className="px-4 py-8 text-center text-xs text-[#6b7080]" role="status">Đang tải lịch sử...</p>
            ) : orders.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-[#6b7080]">Chưa có đơn mua gói.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs [&_th]:whitespace-nowrap [&_th]:bg-[#f1f3f7] [&_th]:px-3 [&_th]:py-3 [&_th]:font-black [&_th]:text-[#6b7080] [&_td]:border-t [&_td]:border-[#e4e7ed] [&_td]:px-3 [&_td]:py-3 [&_td]:align-middle">
                  <thead>
                    <tr>
                      <th>Mã chuyển khoản</th>
                      <th>Gói</th>
                      <th>Số tiền</th>
                      <th>Ngày tạo</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="font-mono font-extrabold">{order.transferContent}</td>
                        <td>{order.planName}</td>
                        <td className="whitespace-nowrap font-extrabold">{formatAmount(order.amount)}</td>
                        <td className="whitespace-nowrap">{formatDateTime(order.createdAtUtc)}</td>
                        <td>{orderStatusLabel(order.status)}{order.reviewNote && <span className="mt-1 block max-w-[220px] text-[10px] text-[#6b7080]">{order.reviewNote}</span>}</td>
                        <td>
                          {order.status === "PENDING" && (
                            <AdminRowActions>
                              <button type="button" disabled={busyOrderId === order.id} onClick={() => reviewOrder(order, "PAID")} className="rounded-lg border border-[#b9e8cc] bg-[#effaf3] px-2 py-1.5 text-[10px] font-extrabold text-[#187347] disabled:opacity-55">Xác nhận</button>
                              <button type="button" disabled={busyOrderId === order.id} onClick={() => reviewOrder(order, "REJECTED")} className="rounded-lg border border-[#f1c1c5] bg-[#fff4f5] px-2 py-1.5 text-[10px] font-extrabold text-[#a63240] disabled:opacity-55">Từ chối</button>
                            </AdminRowActions>
                          )}
                        </td>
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
