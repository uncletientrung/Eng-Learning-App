import { useEffect, useState } from "react";
import { BookOpenCheck, Headphones, Languages, Mic, Package, PenLine, Star } from "lucide-react";
import { getAdminStatistics } from "../../../services/paymentApi";

const TIME_ZONE = "Asia/Ho_Chi_Minh";
const numberFormat = new Intl.NumberFormat("vi-VN");

export const formatNumber = (value) => numberFormat.format(value);
export const formatAmount = (value) => `${numberFormat.format(value)}đ`;

/** Ngày hiện tại theo giờ Việt Nam, dạng yyyy-MM-dd. */
export const vietnamToday = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());

/** "2026-12-16" → "Thứ Tư, 16/12/2026". */
export function formatLongDate(date) {
  const weekday = new Intl.DateTimeFormat("vi-VN", { weekday: "long", timeZone: TIME_ZONE }).format(new Date(`${date}T12:00:00+07:00`));
  return `${weekday}, ${date.split("-").reverse().join("/")}`;
}

/** "14:05 · 16/12" theo giờ Việt Nam. */
export function formatOrderTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", timeZone: TIME_ZONE,
  }).formatToParts(date).map(({ type, value: text }) => [type, text]));
  return `${parts.hour}:${parts.minute} · ${parts.day}/${parts.month}`;
}

export const skillStyles = {
  LISTENING: { label: "Nghe · Listening", icon: Headphones, color: "#f08c00" },
  SPEAKING: { label: "Nói · Speaking", icon: Mic, color: "#4f7cf7" },
  READING: { label: "Đọc · Reading", icon: BookOpenCheck, color: "#20a86f" },
  WRITING: { label: "Viết · Writing", icon: PenLine, color: "#e5566b" },
};

/** Biểu tượng của gói học, đoán theo kỹ năng có trong mã hoặc tên gói. */
export function packageStyle({ planCode, planName }) {
  const text = `${planCode} ${planName}`.toUpperCase();
  const skills = Object.keys(skillStyles).filter((skill) => text.includes(skill));
  if (skills.length === 1) return skillStyles[skills[0]];
  if (skills.length > 1 || text.includes("ALL") || text.includes("FULL")) return { icon: Star, color: "#e0a000" };
  return text.includes("TRANSLATION") ? { icon: Languages, color: "#20b486" } : { icon: Package, color: "#5b79fa" };
}

/** key: "TODAY", "LAST_7_DAYS", "MONTH" (tháng này) hoặc "MONTH:2026:12". */
export function loadStatistics(key) {
  const [period, year, month] = key.split(":");
  return getAdminStatistics({ period, year, month });
}

/** Tải dữ liệu theo key. `load` phải là hàm cố định khai báo ngoài component. */
export function useRequest(load, key = "") {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({});
  const requestId = `${key}#${version}`;

  useEffect(() => {
    let active = true;
    load(key).then(
      (data) => { if (active) setResult({ requestId, data }); },
      (error) => { if (active) setResult({ requestId, error: error.message || "Không thể tải dữ liệu." }); },
    );
    return () => { active = false; };
  }, [load, key, requestId]);

  const current = result.requestId === requestId ? result : {};
  return {
    data: current.data ?? null,
    error: current.error ?? null,
    loading: current !== result,
    retry: () => setVersion((value) => value + 1),
  };
}
