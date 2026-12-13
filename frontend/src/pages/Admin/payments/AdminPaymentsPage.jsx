import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminPagination from "../../../components/admin/AdminPagination";
import { useEffect, useState } from "react";
import { Check, Eye, Search, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { deleteAdminPaymentOrder, getAdminPaymentOrders, reviewAdminPaymentOrder } from "../../../services/paymentApi";

const statusLabels = {
  PENDING: "Chờ xác nhận",
  PAID: "Đã thanh toán",
  REJECTED: "Từ chối",
};

const statusStyles = {
  PENDING: "bg-amber-50 text-amber-700",
  PAID: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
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

function providerLabel(order) {
  if (order.paymentProvider === "VNPAY") return "VNPay Sandbox";
  return order.reviewNote === "Thanh toán giả lập" ? "Giả lập" : "Chuyển khoản";
}

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${statusStyles[status] || "bg-slate-50 text-slate-500"}`}>
      {statusLabels[status] || status}
    </span>
  );
}

export default function AdminPaymentsPage() {
  const [status, setStatus] = useState("");
  const [detail, setDetail] = useState(null);
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const sorting = useAdminTableSort(() => { setPage(1); });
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
    setPage(1);
  }

  async function review(order, nextStatus) {
    const isPaid = nextStatus === "PAID";
    const action = isPaid ? "xác nhận đã nhận tiền và kích hoạt gói" : "từ chối đơn thanh toán";
    const source = order.paymentProvider === "VNPAY" ? "trên VNPay" : "với sao kê ngân hàng";
    const paymentIdentifier = order.paymentProvider === "VNPAY" ? `#${order.id}` : order.transferContent;
    if (!window.confirm(`Bạn đã đối soát giao dịch ${paymentIdentifier} ${source} và muốn ${action}?`)) return;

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

  async function remove(order) {
    if (!window.confirm(`Xóa đơn ${order.transferContent} khỏi trang quản trị? Người mua vẫn giữ lịch sử và gói đã thanh toán.`)) return;

    setBusyId(order.id);
    setError("");
    setNotice("");
    try {
      await deleteAdminPaymentOrder(order.id);
      setOrders((current) => current.filter((item) => item.id !== order.id));
      setNotice("Đã xóa đơn hàng.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  const term = search.trim().toLocaleLowerCase("vi");
  const filteredOrders = orders.filter((order) => [order.id, order.transferContent, order.userName, order.email, order.planName].some((value) => String(value || "").toLocaleLowerCase("vi").includes(term)));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filteredOrders.length / pageSize)));
  const visibleOrders = sorting.sortRows(filteredOrders).slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <AdminPageTitle title="Quản lý Payments" />
        </div>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />
      <Toast message={error} type="error" onClose={() => setError("")} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative max-w-lg min-w-[230px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Tìm mã đơn, người mua hoặc gói..."
            aria-label="Tìm kiếm đơn hàng"
            className="min-h-10 w-full rounded-xl border border-[#e4e7ed] bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-[#4f7cf7]"
          />
        </label>
        <select
          value={status}
          onChange={(event) => changeStatus(event.target.value)}
          aria-label="Lọc theo trạng thái"
          className="min-h-10 min-w-[150px] cursor-pointer rounded-xl border border-[#e4e7ed] bg-white px-3 text-xs font-semibold text-[#1b1d22] outline-none focus:border-[#4f7cf7]"
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
        {loading ? (
          <div role="status" className="px-4 py-12 text-center text-xs text-slate-500">Đang tải đơn hàng...</div>
        ) : visibleOrders.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-[#6b7080]">
            <strong className="mb-1 block text-[#1b1d22]">Không có đơn hàng</strong>
            Thử đổi từ khóa hoặc bộ lọc trạng thái.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-data-table w-full min-w-[960px] border-collapse text-left text-xs">
              <colgroup>
                <col style={{ width: "14%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "9%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "23%" }} />
              </colgroup>
              <thead>
                <tr>
                  <AdminSortHeader column="transferContent" {...sorting}>Mã đơn</AdminSortHeader>
                  <AdminSortHeader column="userName" {...sorting}>Người mua</AdminSortHeader>
                  <AdminSortHeader column="planName" {...sorting}>Gói</AdminSortHeader>
                  <AdminSortHeader column="amount" {...sorting}>Số tiền</AdminSortHeader>
                  <AdminSortHeader column="createdAtUtc" {...sorting}>Ngày tạo</AdminSortHeader>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => (
                  <tr key={order.id} className="border-b border-[#e4e7ed] last:border-b-0 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-600">{order.transferContent}</td>
                    <td className="px-4 py-3">
                      <Link className="font-extrabold! text-[#355fc8] hover:underline" to={`/admin/users/${order.userId}`}>
                        {order.userName}
                      </Link>
                      <span className="mt-1 block text-[10px] text-slate-500">{order.email}</span>
                    </td>
                    <td className="px-4 py-3">{order.planName}</td>
                    <td className="px-4 py-3 font-extrabold">{formatAmount(order.amount)}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(order.createdAtUtc)}</td>
                    <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <AdminRowActions>
                        <button
                          type="button"
                          onClick={() => setDetail(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-600 transition-colors hover:bg-blue-100"
                        >
                          Xem chi tiết <Eye size={13} />
                        </button>
                        {order.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => review(order, "PAID")}
                            disabled={busyId === order.id}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-55"
                          >
                            <Check size={13} /> Xác nhận
                          </button>
                        )}
                        {order.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => review(order, "REJECTED")}
                            disabled={busyId === order.id}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[10px] font-bold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-55"
                          >
                            <X size={13} /> Từ chối
                          </button>
                        )}
                        {order.status !== "PENDING" && (
                          <button
                            type="button"
                            onClick={() => remove(order)}
                            disabled={busyId === order.id}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[10px] font-bold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-55"
                          >
                            <Trash2 size={13} /> Xóa
                          </button>
                        )}
                      </AdminRowActions>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination page={currentPage} pageSize={pageSize} totalCount={filteredOrders.length} disabled={loading || busyId !== null} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
      </section>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="order-detail-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="order-detail-title" className="text-base font-black text-[#1b1d22]">Đơn hàng #{detail.id}</h2>
              <button type="button" autoFocus aria-label="Đóng" onClick={() => setDetail(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <dl className="m-0 text-xs">
              {[
                ["Mã đơn", detail.transferContent],
                ["Người mua", detail.userName],
                ["Email", detail.email],
                ["Gói", `${detail.planName} (${detail.durationDays} ngày)`],
                ["Số tiền", formatAmount(detail.amount)],
                ["Hình thức", providerLabel(detail)],
                ["Trạng thái", <StatusBadge key="status" status={detail.status} />],
                ["Ngày tạo", formatDate(detail.createdAtUtc)],
                ["Ngày thanh toán", formatDate(detail.paidAtUtc)],
                ["Ghi chú", detail.reviewNote || "—"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 border-b border-[#e4e7ed] py-2.5 last:border-b-0">
                  <dt className="font-bold text-[#6b7080]">{label}</dt>
                  <dd className="m-0 break-all text-right font-semibold text-[#1b1d22]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
