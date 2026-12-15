import { CloudMascot } from "../../../pages/Vocabulary/dashboard/overview/DashboardMascots";
import { CardLink, CardStatus, DashboardCard, Mascot } from "./DashboardParts";
import { formatAmount, formatOrderTime } from "./dashboardData";

const cell = "px-3 py-3.5 first:pl-5 last:pr-5";

export default function RecentOrdersCard({ request, monthRequest, month }) {
  const orders = request.data?.slice(0, 5);
  const summary = monthRequest.data?.summary;
  return (
    <DashboardCard className="gap-4 bg-white p-6 text-[#1b1d22] @2xl:col-span-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#8ec8ee]"><Mascot className="h-[30px] w-12 animate-dash-float"><CloudMascot /></Mascot></span>
        <div className="min-w-[180px] flex-1">
          <h2 className="m-0 text-[24px] font-bold @min-[80rem]:text-[28px] leading-none tracking-[-0.03em]">Đơn hàng gần đây.</h2>
          <p className="m-0 mt-1.5 text-base font-bold text-[#6b7080]">Các đơn đã thanh toán mới nhất</p>
        </div>
        <CardLink to="/admin/payments">Quản lý đơn hàng</CardLink>
      </div>
      {!orders ? <CardStatus request={request} /> : orders.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-10 text-[17px] font-bold text-[#6b7080]">Chưa có đơn nào được thanh toán.</div>
      ) : (
        <div className="overflow-x-auto rounded-[22px] border border-[#e4e7ed]">
          <table className="w-full min-w-[600px] border-collapse text-left text-base">
            <thead className="bg-[#f1f3f7] text-[13px] font-extrabold uppercase tracking-[0.06em] text-[#6b7080]">
              <tr>
                {["Mã đơn", "Người mua", "Gói"].map((label) => <th key={label} scope="col" className={`${cell} whitespace-nowrap`}>{label}</th>)}
                <th scope="col" className={`${cell} text-right`}>Số tiền</th>
                <th scope="col" className={`${cell} whitespace-nowrap`}>Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t border-[#e4e7ed]">
                  <td className={`${cell} whitespace-nowrap font-mono text-[14px] font-bold text-[#6b7080]`}>{order.transferContent}</td>
                  <td className={`${cell} whitespace-nowrap font-extrabold`}>{order.userName}</td>
                  <td className={cell}>{order.planName}</td>
                  <td className={`${cell} whitespace-nowrap text-right font-extrabold tabular-nums`}>{formatAmount(order.amount)}</td>
                  <td className={`${cell} whitespace-nowrap text-[#6b7080]`}>{formatOrderTime(order.createdAtUtc)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {summary && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 rounded-[22px] bg-[#f1f3f7] px-5 py-4">
          <span className="text-base font-bold text-[#6b7080]">Tháng {month} · {summary.orderCount} đơn · {summary.customerCount} người mua</span>
          <strong className="text-[22px] font-extrabold tabular-nums">{formatAmount(summary.revenue)}</strong>
        </div>
      )}
    </DashboardCard>
  );
}
