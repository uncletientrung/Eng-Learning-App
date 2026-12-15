import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CalendarBadge from "../../../pages/Vocabulary/dashboard/overview/CalendarBadge";
import CalendarDecoration from "../../../pages/Vocabulary/dashboard/overview/CalendarDecoration";
import { DashboardCard } from "./DashboardParts";
import { formatAmount, loadStatistics, useRequest } from "./dashboardData";

// Càng nhiều đơn càng đậm; chữ đổi màu để luôn đọc được trên nền.
const LEVELS = [
  { badge: "text-[#bfe9d8]", number: "text-dash-ink" },
  { badge: "text-[#5fcba6]", number: "text-dash-ink" },
  { badge: "text-[#12805c]", number: "text-dash-paper" },
];
const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const ARROW = "rounded-xl p-1.5 hover:bg-[#f1f3f7] disabled:opacity-35 disabled:hover:bg-transparent";
const pad = (value) => String(value).padStart(2, "0");

export default function OrderCalendar({ today }) {
  const currentMonth = today.slice(0, 7);
  const [selected, setSelected] = useState(today);
  const [year, month] = selected.split("-").map(Number);
  const yearMonth = selected.slice(0, 7);
  const request = useRequest(loadStatistics, `MONTH:${year}:${month}`);

  const buckets = request.data?.buckets ?? [];
  const max = Math.max(1, ...buckets.map((bucket) => bucket.orderCount));
  const days = new Date(year, month, 0).getDate();
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const picked = buckets[Number(selected.slice(8)) - 1];

  const moveMonth = (direction) => {
    const next = new Date(year, month - 1 + direction, 1);
    const value = `${next.getFullYear()}-${pad(next.getMonth() + 1)}`;
    setSelected(value === currentMonth ? today : `${value}-01`);
  };

  return (
    <DashboardCard className="gap-3.5 bg-white p-6 text-[#1b1d22]">
      <CalendarDecoration />
      <div>
        <h2 className="m-0 pr-14 text-[24px] font-bold @min-[80rem]:text-[28px] leading-[1.1] tracking-[-0.03em]">Đơn hàng theo ngày.</h2>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="text-[18px] font-bold text-[#6b7080]">Tháng {month} · {year}</span>
          <span className="flex gap-1">
            <button type="button" aria-label="Tháng trước" onClick={() => moveMonth(-1)} className={ARROW}><ChevronLeft size={20} /></button>
            <button type="button" aria-label="Tháng sau" onClick={() => moveMonth(1)} disabled={yearMonth >= currentMonth} className={ARROW}><ChevronRight size={20} /></button>
          </span>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5" aria-busy={request.loading}>
        {WEEKDAYS.map((day) => <span key={day} className="text-center text-[14px] font-extrabold text-[#6b7080]">{day}</span>)}
        {Array.from({ length: offset }, (_, index) => <span key={`space-${index}`} />)}
        {Array.from({ length: days }, (_, index) => {
          const date = `${yearMonth}-${pad(index + 1)}`;
          const count = buckets[index]?.orderCount ?? 0;
          const level = count > 0 ? LEVELS[Math.ceil((count / max) * LEVELS.length) - 1] : null;
          const past = date <= today;
          return (
            <button
              key={date}
              type="button"
              aria-pressed={selected === date}
              aria-current={date === today ? "date" : undefined}
              aria-label={`Ngày ${index + 1} tháng ${month}: ${count} đơn`}
              onClick={() => setSelected(date)}
              className={`relative flex h-11 items-center justify-center rounded-2xl transition-transform hover:scale-110 ${level?.badge ?? (past ? "bg-[#f1f3f7]" : "")} ${selected === date ? "ring-2 ring-dash-blue" : ""}`}
            >
              {level && <CalendarBadge size={42} />}
              <span className={`relative text-base font-bold ${level?.number ?? (past ? "text-[#1b1d22]" : "text-[#6b7080]")}`}>{index + 1}</span>
              {date === today && <span className={`absolute bottom-1 size-1 rounded-full ${level ? "bg-dash-ink" : "bg-dash-blue"}`} />}
            </button>
          );
        })}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span role="status" className="rounded-xl bg-[#f1f3f7] px-3 py-2 text-[14px] font-extrabold">
          {request.loading ? "Đang tải..." : request.error ? <>Chưa tải được đơn hàng. <button type="button" onClick={request.retry} title={request.error} className="font-extrabold! underline">Thử lại</button></>
            : `${selected.slice(8)}/${selected.slice(5, 7)} · ${picked?.orderCount ? `${picked.orderCount} đơn · ${formatAmount(picked.revenue)}` : "Chưa có đơn"}`}
        </span>
        <span className="flex items-center gap-1 text-[14px] font-bold text-[#6b7080]" aria-hidden="true">
          Ít {LEVELS.map(({ badge }) => <span key={badge} className={`relative size-5 ${badge}`}><CalendarBadge size={18} /></span>)} Nhiều
        </span>
      </div>
    </DashboardCard>
  );
}
