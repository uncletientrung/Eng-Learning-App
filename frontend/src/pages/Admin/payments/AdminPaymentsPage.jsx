import { useEffect, useState } from "react";
import { Check, RefreshCw, X } from "lucide-react";
import { Link } from "react-router-dom";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { getAdminPaymentOrders, reviewAdminPaymentOrder } from "../../../services/paymentApi";

const statusLabels = {
  PENDING: "Chờ xác nhận",
  PAID: "Đã thanh toán",
  REJECTED: "Từ chối",
};

function formatAmount(value) {
  return `${new Intl.NumberFormat("vi-VN").format(value)}đ`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function AdminPaymentsPage() {
  const [status, setStatus] = useState("PENDING");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminPaymentOrders(status)
      .then((data) => {
        if (active) {
          setOrders(data || []);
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
  }, [status, refreshVersion]);

  function changeStatus(value) {
    setLoading(true);
    setStatus(value);
  }

  function refresh() {
    setLoading(true);
    setRefreshVersion((version) => version + 1);
  }

  async function review(order, nextStatus) {
    const isPaid = nextStatus === "PAID";
    const action = isPaid ? "xác nhận đã nhận tiền và kích hoạt gói" : "từ chối đơn thanh toán";
    if (!window.confirm(`Bạn đã đối soát giao dịch ${order.transferContent} và muốn ${action}?`)) return;

    let note = "";
    if (!isPaid) {
      const enteredNote = window.prompt("Lý do từ chối (có thể để trống):");
      if (enteredNote === null) return;
      note = enteredNote.trim();
    }

    setBusyId(order.id);
    setError("");
    setNotice("");
    try {
      await reviewAdminPaymentOrder(order.id, nextStatus, note);
      setNotice(isPaid ? "Đã xác nhận thanh toán và kích hoạt gói." : "Đã từ chối đơn thanh toán.");
      setLoading(true);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <div className="mb-[22px] flex flex-wrap items-start justify-between gap-4">
        <div>
          <AdminPageTitle title="Quản lý thanh toán" />
          <p className="mb-0 mt-[5px] text-[13px] text-[#6b7080]">
            Đối chiếu nội dung chuyển khoản với sao kê ngân hàng trước khi xác nhận đơn.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs font-extrabold disabled:opacity-55"
        >
          <RefreshCw size={14} /> Làm mới
        </button>
      </div>

      {notice && <p role="status" className="rounded-xl border border-[#b9e8cc] bg-[#effaf3] px-4 py-3 text-xs text-[#187347]">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-4 py-3 text-xs text-[#a63240]">{error}</p>}

      <div className="mb-4 flex flex-wrap gap-2" aria-label="Lọc đơn thanh toán">
        {[["PENDING", "Chờ xác nhận"], ["PAID", "Đã thanh toán"], ["REJECTED", "Từ chối"], ["", "Tất cả"]].map(([value, label]) => (
          <button
            type="button"
            key={value || "ALL"}
            aria-pressed={status === value}
            onClick={() => changeStatus(value)}
            className={`rounded-full border px-3 py-2 text-xs font-extrabold ${status === value ? "border-[#4f7cf7] bg-[#4f7cf7] text-white" : "border-[#e4e7ed] bg-white text-[#525b6b]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
        {loading ? (
          <p className="px-4 py-10 text-center text-xs text-[#6b7080]" role="status">Đang tải giao dịch...</p>
        ) : orders.length === 0 ? (
          <p className="px-4 py-10 text-center text-xs text-[#6b7080]">Không có đơn thanh toán trong danh sách này.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs [&_th]:whitespace-nowrap [&_th]:bg-[#f1f3f7] [&_th]:px-3 [&_th]:py-3 [&_th]:font-black [&_th]:text-[#6b7080] [&_td]:border-t [&_td]:border-[#e4e7ed] [&_td]:px-3 [&_td]:py-3 [&_td]:align-middle">
              <thead>
                <tr>
                  <th>Mã chuyển khoản</th><th>Người mua</th><th>Gói</th><th>Số tiền</th>
                  <th>Ngày tạo</th><th>Trạng thái</th><th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="whitespace-nowrap font-mono font-extrabold">{order.transferContent}</td>
                    <td>
                      <Link className="font-extrabold text-[#355fc8] no-underline hover:underline" to={`/admin/users/${order.userId}`}>
                        {order.userName}
                      </Link>
                      <span className="mt-1 block text-[10px] text-[#6b7080]">{order.email}</span>
                    </td>
                    <td>{order.planName}</td>
                    <td className="whitespace-nowrap font-extrabold">{formatAmount(order.amount)}</td>
                    <td className="whitespace-nowrap">{formatDate(order.createdAtUtc)}</td>
                    <td><span className={`rounded-full px-2 py-1 text-[10px] font-black ${order.status === "PENDING" ? "bg-[#fff4db] text-[#986500]" : order.status === "PAID" ? "bg-[#e7f7ee] text-[#188452]" : "bg-[#fce9eb] text-[#b63a48]"}`}>{statusLabels[order.status] || order.status}</span></td>
                    <td>
                      {order.status === "PENDING" ? (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => review(order, "PAID")}
                            disabled={busyId === order.id}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#b9e8cc] bg-[#effaf3] px-2 text-[10px] font-extrabold text-[#187347] disabled:opacity-55"
                          ><Check size={13} /> Xác nhận</button>
                          <button
                            type="button"
                            onClick={() => review(order, "REJECTED")}
                            disabled={busyId === order.id}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#f1c1c5] bg-[#fff4f5] px-2 text-[10px] font-extrabold text-[#a63240] disabled:opacity-55"
                          ><X size={13} /> Từ chối</button>
                        </div>
                      ) : order.reviewNote || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="px-3 py-2 text-[10px] text-[#6b7080]">Hiển thị tối đa 200 giao dịch gần nhất.</p>
          </div>
        )}
      </section>
    </div>
  );
}
