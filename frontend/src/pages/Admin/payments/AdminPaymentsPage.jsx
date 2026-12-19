import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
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
  PENDING: "admin-badge-amber",
  PAID: "admin-badge-green",
  REJECTED: "admin-badge-red",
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
    <span className={`admin-badge ${statusStyles[status] || ""}`}>
      {statusLabels[status] || status}
    </span>
  );
}

export default function AdminPaymentsPage() {
  const ask = useAdminConfirm();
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
    const source = order.paymentProvider === "VNPAY" ? "trên VNPay" : "với sao kê ngân hàng";
    const paymentIdentifier = order.paymentProvider === "VNPAY" ? `#${order.id}` : order.transferContent;
    const answer = await ask(isPaid ? {
      title: "Xác nhận thanh toán?",
      message: <>Bạn có chắc đã nhận tiền cho giao dịch <strong>{paymentIdentifier}</strong> của {order.userName}?</>,
      note: `Hãy đối soát ${source} trước khi xác nhận. Gói học sẽ được kích hoạt ngay.`,
      danger: false,
      icon: Check,
      confirmLabel: "Xác nhận thanh toán",
    } : {
      title: "Từ chối đơn thanh toán?",
      message: <>Bạn có chắc muốn từ chối giao dịch <strong>{paymentIdentifier}</strong> của {order.userName}?</>,
      note: `Hãy đối soát ${source} trước khi từ chối. Gói học sẽ không được kích hoạt.`,
      icon: X,
      confirmLabel: "Từ chối đơn",
      reasonLabel: "Lý do từ chối (có thể để trống)",
    });
    if (!answer) return;
    const note = answer.reason;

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
    if (!await ask({
      title: "Xóa đơn hàng?",
      message: <>Bạn có chắc muốn xóa đơn <strong>{order.transferContent}</strong> (#{order.id})?</>,
      note: "Đơn sẽ không còn hiển thị trong trang quản trị. Người mua vẫn giữ lịch sử và gói đã thanh toán.",
    })) return;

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
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <AdminPageTitle title="Quản lý Payments" />
        </div>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />
      <Toast message={error} type="error" onClose={() => setError("")} />

      <div className="admin-list-filters">
        <label>
          <Search size={20} />
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Tìm mã đơn, người mua hoặc gói..."
            aria-label="Tìm kiếm đơn hàng"
            className="w-full border pr-3 outline-none focus:border-[#4f7cf7]"
          />
        </label>
        <select
          value={status}
          onChange={(event) => changeStatus(event.target.value)}
          aria-label="Lọc theo trạng thái"
          className="border outline-none focus:border-[#4f7cf7]"
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </div>

      <section className="admin-list-table-wrap">
        {loading ? (
          <div role="status" className="admin-list-empty">Đang tải đơn hàng...</div>
        ) : visibleOrders.length === 0 ? (
          <div className="admin-list-empty">
            <strong className="mb-1 block text-[#1b1d22]">Không có đơn hàng</strong>
            Thử đổi từ khóa hoặc bộ lọc trạng thái.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-data-table">
              <colgroup>
                <col style={{ width: "15%" }} />
                <col style={{ width: "20%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "12%" }} />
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
                  <tr key={order.id}>
                    <td className="admin-list-code">{order.transferContent}</td>
                    <td>
                      <Link className="admin-list-name" to={`/admin/users/${order.userId}`}>
                        {order.userName}
                      </Link>
                      <span className="admin-list-sub">{order.email}</span>
                    </td>
                    <td>{order.planName}</td>
                    <td className="admin-list-amount">{formatAmount(order.amount)}</td>
                    <td>{formatDate(order.createdAtUtc)}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>
                      <AdminRowActions>
                        <button
                          type="button"
                          onClick={() => setDetail(order)}
                        >
                          Xem chi tiết <Eye size={13} />
                        </button>
                        {order.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => review(order, "PAID")}
                            disabled={busyId === order.id}
                          >
                            <Check size={13} /> Xác nhận
                          </button>
                        )}
                        {order.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => review(order, "REJECTED")}
                            disabled={busyId === order.id}
                          >
                            <X size={13} /> Từ chối
                          </button>
                        )}
                        {order.status !== "PENDING" && (
                          <button
                            type="button"
                            onClick={() => remove(order)}
                            disabled={busyId === order.id}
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
          <div role="dialog" aria-modal="true" aria-labelledby="order-detail-title" className="max-h-[90vh] w-full admin-dialog max-w-2xl overflow-y-auto bg-white shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="order-detail-title" className="font-black text-[#1b1d22]">Đơn hàng #{detail.id}</h2>
              <button type="button" autoFocus aria-label="Đóng" onClick={() => setDetail(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <dl className="m-0">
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
