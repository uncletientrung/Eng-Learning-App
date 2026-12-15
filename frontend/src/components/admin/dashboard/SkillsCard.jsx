import { SkyPlanet } from "../../../pages/Vocabulary/dashboard/overview/DashboardMascots";
import { Backdrop, Badge, CardStatus, DashboardCard, Dot, Mascot } from "./DashboardParts";
import { formatNumber, skillStyles } from "./dashboardData";

export default function SkillsCard({ request }) {
  const skills = request.data?.skills;
  const total = skills?.reduce((sum, skill) => sum + skill.attemptCount, 0);
  return (
    <DashboardCard className="gap-3 bg-dash-green p-6 text-dash-paper @2xl:col-span-2 @min-[60rem]:col-span-1">
      <Backdrop>
        <Dot className="-bottom-20 -right-[60px] size-[220px] bg-white/14" />
        <Dot className="-left-10 -top-[50px] size-[120px] bg-white/10" />
      </Backdrop>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-[24px] font-bold @min-[80rem]:text-[28px] leading-[1.05] tracking-[-0.03em]">Kỹ năng toàn hệ thống.</h2>
          <p className="m-0 mt-2 text-base font-bold">{skills ? `${formatNumber(total)} lượt làm bài · ` : ""}30 ngày qua</p>
        </div>
        <Mascot className="-mt-2 size-[68px] animate-dash-bob"><SkyPlanet /></Mascot>
      </div>
      {!skills ? <CardStatus request={request} /> : skills.map(({ skill, attemptCount, averageBand }) => {
        const { label, icon: Icon, color } = skillStyles[skill];
        return (
          <div key={skill} className="flex flex-[1_0_auto] items-center gap-3 rounded-[22px] bg-white py-3 pl-3 pr-4 text-[#1b1d22] shadow-[0_20px_30px_-18px_rgba(10,70,50,.5)] transition-transform duration-200 hover:translate-x-1">
            <Badge color={color} size={48}><Icon size={20} aria-hidden="true" /></Badge>
            <span className="min-w-0 flex-1">
              <span className="block whitespace-nowrap text-[12.5px] font-extrabold uppercase tracking-[0.04em]" style={{ color }}>{label}</span>
              <span className="mt-0.5 block text-[17px] font-extrabold">{attemptCount ? `${formatNumber(attemptCount)} lượt làm` : "Chưa có bài"}</span>
            </span>
            <span className="shrink-0 text-right">
              <strong className="block text-[26px] font-bold leading-none tracking-[-0.02em]">{averageBand == null ? "—" : averageBand.toFixed(1)}</strong>
              <span className="mt-1 block text-[14px] font-bold text-[#6b7080]">{averageBand == null ? "chưa có band" : "band TB"}</span>
            </span>
          </div>
        );
      })}
    </DashboardCard>
  );
}
