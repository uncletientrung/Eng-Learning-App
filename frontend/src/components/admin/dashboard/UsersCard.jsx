import { CloudMascot, RingPlanet } from "../../../pages/Vocabulary/dashboard/overview/DashboardMascots";
import { Backdrop, CardLink, CardStatus, DashboardCard, Dot, Mascot } from "./DashboardParts";
import { formatNumber } from "./dashboardData";

const SIZE = 190;
const CENTER = SIZE / 2;
const RADIUS = 74;
const LENGTH = 2 * Math.PI * RADIUS;

function PaidRing({ percent }) {
  // Hành tinh đậu ở đầu cung phần trăm.
  const angle = (percent / 100) * 2 * Math.PI - Math.PI / 2;
  return (
    <div className="relative aspect-square w-[48%] max-w-[190px] shrink-0" role="img" aria-label={`${percent}% tài khoản có gói trả phí`}>
      <svg viewBox="0 0 190 190" className="size-full -rotate-90 overflow-visible" fill="none">
        <circle cx={CENTER} cy={CENTER} r="92" stroke="rgba(255,255,255,.45)" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" />
        <circle cx={CENTER} cy={CENTER} r={RADIUS} stroke="rgba(255,255,255,.25)" strokeWidth="17" />
        {percent > 0 && <circle cx={CENTER} cy={CENTER} r={RADIUS} className="stroke-dash-yellow" strokeWidth="17" strokeLinecap="round" strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - percent / 100)} />}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[clamp(28px,2.4cqw,38px)] font-bold tracking-[-0.04em]">{percent}%</span>
      <span className="absolute size-[30%] -translate-1/2" style={{ left: `${((CENTER + RADIUS * Math.cos(angle)) / SIZE) * 100}%`, top: `${((CENTER + RADIUS * Math.sin(angle)) / SIZE) * 100}%` }}>
        <Mascot className="size-full animate-dash-float"><RingPlanet /></Mascot>
      </span>
    </div>
  );
}

export default function UsersCard({ request }) {
  const data = request.data;
  const percent = data?.totalUsers ? Math.round((data.paidUsers / data.totalUsers) * 100) : 0;
  const tiles = data && [
    ["Admin", data.adminUsers],
    ["User", data.totalUsers - data.adminUsers],
    ["Học 7 ngày qua", data.activeUsersLast7Days],
  ];
  return (
    <DashboardCard className="min-h-[420px] justify-between gap-5 bg-dash-blue p-6 text-dash-paper">
      <Backdrop>
        <Dot className="-left-16 top-1/4 size-[300px] bg-white/12" />
        <Dot className="right-8 top-[38%] size-2 animate-dash-float bg-dash-yellow" />
      </Backdrop>
      <div className="flex items-center gap-2 @min-[80rem]:gap-3">
        <h2 className="m-0 flex-1 whitespace-nowrap text-[24px] font-bold @min-[80rem]:text-[28px] leading-none tracking-[-0.03em]">Người dùng.</h2>
        <Mascot className="h-[30px] w-12 @min-[80rem]:h-[43px] @min-[80rem]:w-[70px] animate-dash-float"><CloudMascot /></Mascot>
        <CardLink to="/admin/users">Xem tất cả</CardLink>
      </div>
      {!data ? <CardStatus request={request} /> : <>
        <div className="flex items-center gap-4 @min-[80rem]:gap-6">
          <PaidRing percent={percent} />
          <div className="min-w-0 flex-1">
            <strong className="block text-[64px] font-bold leading-none tracking-[-0.05em] tabular-nums">{formatNumber(data.totalUsers)}</strong>
            <span className="mt-2 block text-[17px] font-bold leading-snug">tài khoản<br />{formatNumber(data.paidUsers)} có gói trả phí</span>
          </div>
        </div>
        <dl className="m-0 grid grid-cols-3 gap-2.5">
          {tiles.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end rounded-[20px] bg-white/18 px-3 py-3">
              <dt className="text-[14px] font-bold leading-tight">{label}</dt>
              <dd className="m-0 text-[26px] font-bold leading-tight tabular-nums">{formatNumber(value)}</dd>
            </div>
          ))}
        </dl>
      </>}
    </DashboardCard>
  );
}
