import { AlarmMascot } from "../../../pages/Vocabulary/dashboard/overview/DashboardMascots";
import { Backdrop, Badge, CardLink, CardStatus, DashboardCard, Dot, Mascot } from "./DashboardParts";
import { formatAmount, packageStyle } from "./dashboardData";

const TILTS = ["-rotate-[1.2deg]", "rotate-1", "-rotate-[.8deg]"];

export default function TopPackagesCard({ request, month }) {
  const packages = request.data?.topPackages.slice(0, 3);
  return (
    <DashboardCard className="gap-4 bg-dash-purple p-6 text-dash-paper">
      <Backdrop>
        <Dot className="-right-[70px] -top-[70px] size-[200px] bg-white/14" />
        <Dot className="-bottom-20 -left-12 size-[180px] bg-white/10" />
        <Dot className="right-9 top-14 size-4 animate-dash-float border-[3px] border-dash-yellow" />
      </Backdrop>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-[24px] font-bold @min-[80rem]:text-[28px] leading-none tracking-[-0.03em]">Gói bán chạy.</h2>
          <p className="m-0 mt-2 text-base font-semibold text-[#f1e7fc]">Theo số đơn trong tháng {month}</p>
        </div>
        <CardLink to="/admin/packages">Xem tất cả</CardLink>
      </div>
      {!packages ? <CardStatus request={request} /> : packages.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-8 text-center text-[17px] font-bold">
          <Mascot className="size-24 animate-dash-bob"><AlarmMascot /></Mascot>
          Tháng này chưa bán được gói nào.
        </div>
      ) : (
        <ol className="m-0 flex flex-1 list-none flex-col justify-evenly gap-3.5 p-0">
          {packages.map((item, index) => {
            const { icon: Icon, color } = packageStyle(item);
            return (
              <li key={item.planCode} className={`rounded-[22px] bg-white p-4 text-[#1b1d22] shadow-[0_20px_34px_-16px_rgba(60,20,110,.5)] transition-transform duration-[250ms] hover:-translate-y-1 hover:rotate-0 ${TILTS[index]}`}>
                <div className="flex items-center gap-3">
                  <Badge color={color} size={42}><Icon size={18} aria-hidden="true" /></Badge>
                  <strong className="min-w-0 flex-1 text-[18px] font-extrabold leading-tight">{item.planName}</strong>
                  <span className="shrink-0 text-[18px] font-extrabold">{item.orderCount} đơn</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded bg-[#f1f3f7]">
                  <span className="block h-full rounded" style={{ width: `${(item.orderCount / packages[0].orderCount) * 100}%`, background: color }} />
                </div>
                <span className="mt-2 block text-[15px] font-bold text-[#6b7080]">{formatAmount(item.revenue)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </DashboardCard>
  );
}
