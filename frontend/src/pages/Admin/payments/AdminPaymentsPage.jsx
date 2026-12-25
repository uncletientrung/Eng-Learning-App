import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminPagination from "../../../components/admin/AdminPagination";
import { useState } from "react";
import { Check, Eye, Search, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { deleteAdminPaymentOrder, getAdminPaymentOrders, reviewAdminPaymentOrder } from "../../../services/paymentApi";
import useUrlState from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminModal from "../../../components/admin/AdminModal";
import useAdminQuery from "../../../components/admin/useAdminQuery";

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
  const [status, setStatus] = useUrlState("status", "");
  const [detail, setDetail] = useState(null);
  const [search, setSearch] = useUrlState("search", "");
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
  const sorting = useAdminTableSort(() => { setPage(1); });
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const { data: orders, error: loadError, loading, reload } = useAdminQuery(getAdminPaymentOrders, status);
  const error = actionError || loadError;

  function refresh() {
    setActionError("");
    reload();
  }

  function changeStatus(value) {
    setActionError("");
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
    setActionError("");
    setNotice("");
    try {
      await reviewAdminPaymentOrder(order.id, nextStatus, note);
      setNotice(isPaid ? "Đã xác nhận thanh toán và kích hoạt gói." : "Đã từ chối đơn thanh toán.");
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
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
    setActionError("");
    setNotice("");
    try {
      await deleteAdminPaymentOrder(order.id);
      reload();
      setNotice("Đã xóa đơn hàng.");
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  const term = search.trim().toLocaleLowerCase("vi");
  const filteredOrders = (orders ?? []).filter((order) => [order.id, order.transferContent, order.userName, order.email, order.planName].some((value) => String(value || "").toLocaleLowerCase("vi").includes(term)));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filteredOrders.length / pageSize)));
  const visibleOrders = sorting.sortRows(filteredOrders).slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Đơn hàng" }]} />
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <AdminPageTitle title="Quản lý đơn hàng" />
        </div>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />
      <AdminErrorBox message={error} onRetry={refresh} />

      <div className="admin-list-filters">
        <label>
          <Search size={20} />
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Tìm mã đơn, người mua hoặc gói..."
            aria-label="Tìm kiếm đơn hàng"
          />
        </label>
        <select
          value={status}
          onChange={(event) => changeStatus(event.target.value)}
          aria-label="Lọc theo trạng thái"
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </div>

      {(loading || orders) && <section className="admin-list-table-wrap">
        {loading && !orders ? (
          <div role="status" className="admin-list-empty">Đang tải đơn hàng...</div>
        ) : visibleOrders.length === 0 ? (
          <div className="admin-list-empty">
            <strong className="mb-1 block">Không có đơn hàng</strong>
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
      </section>}

      {detail && (
        <AdminModal title={`Đơn hàng #${detail.id}`} className="max-w-2xl" onClose={() => setDetail(null)}>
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
                <div key={label} className="flex items-center justify-between gap-4 border-b border-(--am-line) py-2.5 last:border-b-0">
                  <dt className="font-bold text-(--am-muted)">{label}</dt>
                  <dd className="m-0 break-all text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
        </AdminModal>
      )}
    </div>
  );
}
