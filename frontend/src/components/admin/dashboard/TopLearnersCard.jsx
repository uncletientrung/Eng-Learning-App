import { MintPlanet } from "../../../pages/Vocabulary/dashboard/overview/DashboardMascots";
import StreakFlame from "../../../pages/Vocabulary/dashboard/overview/StreakFlame";
import { Backdrop, Badge, CardStatus, DashboardCard, Dot, Mascot } from "./DashboardParts";
import { formatNumber } from "./dashboardData";

const RANKS = [
  { color: "#f08c00", tilt: "rotate-[.8deg]" },
  { color: "#8d93a0", tilt: "-rotate-[.8deg]" },
  { color: "#b0704a", tilt: "rotate-[.6deg]" },
];

export default function TopLearnersCard({ request }) {
  const data = request.data;
  const latest = data?.latestStudyDate?.slice(5).split("-").reverse().join("/");
  return (
    <DashboardCard className="gap-4 bg-linear-170 from-[#ff9a76] via-dash-orange via-60% to-[#e5482a] p-6 text-dash-paper">
      <Backdrop><Dot className="-right-10 -top-16 size-[220px] bg-white/20" /></Backdrop>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-[24px] font-bold @min-[80rem]:text-[28px] leading-none tracking-[-0.03em]">Học viên chăm chỉ.</h2>
          <p className="m-0 mt-2 text-base font-bold">Xếp theo lượt làm bài · tất cả thời gian</p>
        </div>
        <Mascot className="-mt-2 size-[68px] animate-dash-bob"><MintPlanet /></Mascot>
      </div>
      {!data ? <CardStatus request={request} /> : <>
        <ol className="m-0 flex flex-1 list-none flex-col gap-3 p-0">
          {RANKS.map(({ color, tilt }, index) => {
            const learner = data.topLearners[index];
            return learner ? (
              <li key={color} className={`flex min-h-[82px] flex-1 items-center gap-3.5 rounded-[22px] bg-white px-4 py-3 text-[#1b1d22] shadow-[0_18px_30px_-18px_rgba(120,30,10,.6)] transition-transform duration-[250ms] hover:-translate-y-1 hover:rotate-0 ${tilt}`}>
                <Badge color={color} size={46}><span className="text-[19px]">{index + 1}</span></Badge>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate text-[19px] font-extrabold leading-tight">{learner.name}</strong>
                  <span className="mt-0.5 block text-[15px] font-bold text-[#6b7080]">{formatNumber(learner.attemptCount)} lượt làm · {formatNumber(learner.progressCount)} mục tiến độ</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-[19px] font-extrabold" title="Chuỗi ngày học hiện tại">
                  <StreakFlame size={30} active={learner.currentStreak > 0} />{learner.currentStreak}
                </span>
              </li>
            ) : (
              <li key={color} className="flex min-h-[82px] flex-1 items-center gap-3.5 rounded-[22px] border-2 border-dashed border-white/60 px-4 py-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-white/70 text-[18px] font-extrabold">{index + 1}</span>
                <span className="text-base font-bold">Còn trống, chờ học viên mới leo hạng</span>
              </li>
            );
          })}
        </ol>
        <dl className="m-0 grid grid-cols-2 gap-2.5">
          {[["Streak dài nhất", `${data.longestStreak} ngày`], ["Lần học gần nhất", latest || "—"]].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end rounded-[20px] bg-white/20 px-4 py-3">
              <dt className="text-[14px] font-bold leading-tight">{label}</dt>
              <dd className="m-0 text-[24px] font-bold leading-tight">{value}</dd>
            </div>
          ))}
        </dl>
      </>}
    </DashboardCard>
  );
}
