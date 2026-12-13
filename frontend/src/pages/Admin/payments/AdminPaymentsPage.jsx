import Toast from "../../../components/ui/Toast";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import AdminPagination from "../../../components/admin/AdminPagination";
import { useEffect, useState } from "react";
import { Check, RefreshCw, Search, X } from "lucide-react";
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

  function refresh() {
    setLoading(true);
    setRefreshVersion((version) => version + 1);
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

  const filteredOrders = orders.filter((order) => [order.id, order.transferContent, order.paymentProvider, order.userName, order.email, order.planName].some((value) => String(value || "").toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi"))));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filteredOrders.length / pageSize)));
  const visibleOrders = sorting.sortRows(filteredOrders).slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <div className="mb-[22px] flex flex-wrap items-start justify-between gap-4">
        <div>
          <AdminPageTitle title="Quản lý thanh toán" />
          <p className="mb-0 mt-[5px] text-[13px] text-[#6b7080]">
            VNPay Sandbox tự xác nhận đơn qua IPN; chỉ duyệt thủ công sau khi đã đối soát giao dịch.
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

      <Toast message={notice} onClose={() => setNotice("")} />
      {error && <p role="alert" className="rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-4 py-3 text-xs text-[#a63240]"><Toast message={error} type="error" />{error}</p>}

      <div className="mb-3.5 flex flex-wrap items-center gap-2.25" aria-label="Lọc đơn thanh toán">
        <label className="relative min-w-[min(100%,250px)] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7080]" />
          <input className="h-10 w-full border px-3 pl-[37px]" aria-label="Tìm giao dịch" placeholder="Tìm mã chuyển khoản, người mua hoặc gói..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </label>
        <select className="h-10 min-w-[150px] border px-3" aria-label="Lọc trạng thái thanh toán" value={status} onChange={(event) => changeStatus(event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </div>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-[0_7px_22px_#17203308]">
        {loading ? (
          <p className="px-4 py-10 text-center text-xs text-[#6b7080]" role="status">Đang tải giao dịch...</p>
        ) : filteredOrders.length === 0 ? (
          <p className="px-4 py-10 text-center text-xs text-[#6b7080]">Không có đơn thanh toán trong danh sách này.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-data-table admin-table-payments w-full border-collapse text-left text-xs [&_th]:whitespace-nowrap [&_th]:bg-[#f1f3f7] [&_th]:px-3 [&_th]:py-3 [&_th]:font-black [&_th]:text-[#6b7080] [&_td]:border-t [&_td]:border-[#e4e7ed] [&_td]:px-3 [&_td]:py-3 [&_td]:align-middle">
                <colgroup>
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "17%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "14%" }} />
                </colgroup>
              <thead>
                <tr>
                  <AdminSortHeader column="transferContent" {...sorting}>Mã giao dịch</AdminSortHeader>
                  <AdminSortHeader column="userName" {...sorting}>Người mua</AdminSortHeader>
                  <AdminSortHeader column="planName" {...sorting}>Gói</AdminSortHeader>
                  <th scope="col">Cổng thanh toán</th>
                  <AdminSortHeader column="amount" {...sorting}>Số tiền</AdminSortHeader>
                  <AdminSortHeader column="createdAtUtc" {...sorting}>Ngày tạo</AdminSortHeader>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="whitespace-nowrap font-mono font-extrabold">
                      {order.paymentProvider === "VNPAY" ? `#${order.id}` : order.transferContent}
                    </td>
                    <td>
                      <Link className="font-extrabold text-[#355fc8] no-underline hover:underline" to={`/admin/users/${order.userId}`}>
                        {order.userName}
                      </Link>
                      <span className="mt-1 block text-[10px] text-[#6b7080]">{order.email}</span>
                    </td>
                    <td>{order.planName}</td>
                    <td>
                      <span className={`rounded-full px-2 py-1 text-[10px] font-black ${
                        order.paymentProvider === "VNPAY"
                          ? "bg-[#e9f2ff] text-[#2456a6]"
                          : "bg-[#f1f3f7] text-[#6b7080]"
                      }`}>
                        {order.paymentProvider === "VNPAY" ? "VNPay Sandbox · tự động" : "Chuyển khoản tay"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap font-extrabold">{formatAmount(order.amount)}</td>
                    <td className="whitespace-nowrap">{formatDate(order.createdAtUtc)}</td>
                    <td><span className={`admin-badge rounded-full px-2 py-1 text-[10px] font-black ${order.status === "PENDING" ? "bg-[#fff4db] text-[#986500]" : order.status === "PAID" ? "bg-[#e7f7ee] text-[#188452]" : "bg-[#fce9eb] text-[#b63a48]"}`}>{statusLabels[order.status] || order.status}</span></td>
                    <td>
                      {order.status === "PENDING" ? (
                        <AdminRowActions>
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
                        </AdminRowActions>
                      ) : order.reviewNote || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <AdminPagination page={currentPage} pageSize={pageSize} totalCount={filteredOrders.length} disabled={loading || busyId !== null} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
            <p className="px-3 py-2 text-[10px] text-[#6b7080]">Dữ liệu gồm tối đa 200 giao dịch gần nhất.</p>
          </div>
        )}
      </section>
    </div>
  );
}
