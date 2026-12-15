import { useState } from "react";
import { Sun } from "lucide-react";
import { SunMascot } from "../../../pages/Vocabulary/dashboard/overview/DashboardMascots";
import { Backdrop, CardStatus, DashboardCard, Dot, Mascot } from "./DashboardParts";
import { formatAmount, formatLongDate } from "./dashboardData";

const PERIODS = [["TODAY", "Hôm nay"], ["LAST_7_DAYS", "7 ngày"], ["MONTH", "Tháng"]];
const BAR_GAP = "gap-[clamp(3px,1cqw,14px)]";

/** Tháng và ngày có nhiều cột nên chỉ ghi nhãn cách quãng. */
function showLabel(period, index, count) {
  if (period === "LAST_7_DAYS") return true;
  if (period === "TODAY") return index % 3 === 0;
  const day = index + 1;
  if (day === 1 || day === count) return true;
  return day % 5 === 0 && count - day > 1;
}

function tooltipPosition(index, count) {
  if (index < count / 3) return "left-0";
  return index > (count * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2";
}

function RevenueBars({ period, buckets, month }) {
  const max = Math.max(...buckets.map((bucket) => bucket.revenue));
  const describe = (bucket) => `${period === "MONTH" ? `${bucket.label}/${month}` : bucket.label}: ${formatAmount(bucket.revenue)} · ${bucket.orderCount} đơn`;
  const sold = buckets.filter((bucket) => bucket.orderCount > 0);
  return (
    <div role="img" aria-label={sold.length ? `Biểu đồ doanh thu. ${sold.map(describe).join("; ")}` : "Chưa có doanh thu trong kỳ này"}>
      <div className={`flex h-36 items-end ${BAR_GAP}`}>
        {buckets.map((bucket, index) => (
          <div key={bucket.label} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
            <span
              className={`w-full max-w-20 transition-colors ${bucket.revenue > 0 ? "rounded-[clamp(3px,1cqw,12px)] bg-dash-ink group-hover:bg-dash-orange" : "h-1.5 rounded-full bg-dash-brown/25"}`}
              style={bucket.revenue > 0 ? { height: `${Math.max(12, (bucket.revenue / max) * 100)}%` } : undefined}
            />
            <span className={`pointer-events-none absolute bottom-full z-10 mb-1.5 whitespace-nowrap rounded-xl bg-dash-ink px-3 py-1.5 text-[13px] font-bold text-dash-paper opacity-0 transition-opacity group-hover:opacity-100 ${tooltipPosition(index, buckets.length)}`}>{describe(bucket)}</span>
          </div>
        ))}
      </div>
      <div className={`mt-2 flex text-[13px] font-extrabold text-dash-brown ${BAR_GAP}`}>
        {buckets.map((bucket, index) => (
          <span key={bucket.label} className={`flex min-w-0 flex-1 justify-center text-center ${period === "LAST_7_DAYS" ? "" : "whitespace-nowrap"}`}>{showLabel(period, index, buckets.length) && bucket.label}</span>
        ))}
      </div>
    </div>
  );
}

/** Câu thoại của mặt trời: ưu tiên doanh thu hôm nay, không có thì nhắc hôm qua. */
function sunMessage(week) {
  if (!week) return null;
  const [yesterday, today] = week.buckets.slice(-2);
  if (today.revenue > 0) return `+${formatAmount(today.revenue)} hôm nay!`;
  if (yesterday.revenue > 0) return `+${formatAmount(yesterday.revenue)} hôm qua!`;
  return "Chờ đơn mới nhé!";
}

export default function RevenueHero({ userName, today, requests }) {
  const [period, setPeriod] = useState("MONTH");
  const request = requests[period];
  const data = request.data;
  const month = Number(today.slice(5, 7));
  const name = { TODAY: "Hôm nay", LAST_7_DAYS: "7 ngày gần nhất", MONTH: `Tháng ${month}` }[period];
  const message = sunMessage(requests.LAST_7_DAYS.data);
  return (
    <DashboardCard className="min-h-[420px] bg-dash-yellow p-5 text-dash-ink @2xl:col-span-2 @2xl:p-7">
      <Backdrop>
        <Dot className="-right-[90px] -top-[110px] size-[300px] bg-white/28" />
        <Dot className="-bottom-[70px] left-[46%] size-40 bg-white/18" />
        <Dot className="left-[51%] top-6 size-[9px] animate-dash-float bg-white/90" />
        <Dot className="left-[62%] top-[44%] size-[22px] animate-dash-float border-[3px] border-white/90 [animation-delay:-.8s]" />
      </Backdrop>
      <div className="@container flex flex-1 flex-col justify-between gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex max-w-full items-center gap-2 rounded-[20px] bg-dash-paper py-[7px] pl-2 pr-3.5 text-[15px] font-bold shadow-[0_8px_18px_-10px_rgba(107,74,0,.6)]">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-dash-ink text-dash-yellow"><Sun size={15} aria-hidden="true" /></span>
            <span className="min-w-0">Chào {userName} · {formatLongDate(today)}</span>
          </span>
          <div className="flex gap-1 rounded-[18px] bg-white/35 p-1" role="group" aria-label="Kỳ doanh thu">
            {PERIODS.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)} className="rounded-[14px] px-3.5 py-2 text-[15px] font-extrabold! text-dash-brown transition-colors not-aria-pressed:hover:bg-white/40 aria-pressed:bg-dash-paper aria-pressed:text-dash-ink">{label}</button>
            ))}
          </div>
        </div>
        {!data ? <CardStatus request={request} /> : <>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-4">
            <div className="min-w-0">
              <span className="text-[13px] font-extrabold uppercase tracking-[0.12em] text-dash-brown">Doanh thu {name}</span>
              <p className="m-0 mt-1 text-[clamp(44px,9cqw,80px)] font-bold leading-[0.95] tracking-[-0.05em] tabular-nums">{formatAmount(data.summary.revenue)}</p>
              <p className="m-0 mt-3 text-[18px] font-semibold text-[#3d2c00]">{data.summary.orderCount} đơn đã thanh toán{data.summary.orderCount > 0 && ` · TB ${formatAmount(data.summary.averageOrderValue)}/đơn`}</p>
            </div>
            <div className="ml-auto flex items-start gap-2">
              {message && <span className="mt-1 rounded-[18px] rounded-br-md bg-dash-paper px-4 py-2 text-[15px] font-extrabold shadow-[0_8px_18px_-10px_rgba(107,74,0,.6)]">{message}</span>}
              <Mascot className="h-[84px] w-20 animate-dash-bob drop-shadow-[0_12px_14px_rgba(107,74,0,.28)] @min-[560px]:h-[101px] @min-[560px]:w-24 @min-[660px]:h-[114px] @min-[660px]:w-[108px]"><SunMascot /></Mascot>
            </div>
          </div>
          <RevenueBars period={period} month={month} buckets={period === "MONTH" ? data.buckets.slice(0, Number(today.slice(8))) : data.buckets} />
        </>}
      </div>
    </DashboardCard>
  );
}
