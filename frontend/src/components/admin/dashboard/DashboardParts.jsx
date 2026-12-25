import { Link } from "react-router-dom";
import CalendarBadge from "../../../pages/Vocabulary/dashboard/overview/CalendarBadge";

/** Khung chung của mọi thẻ: bo góc lớn, bật nhẹ khi hiện ra. */
export function DashboardCard({ className = "", children }) {
  return <section className={`relative isolate flex min-w-0 animate-dash-pop flex-col rounded-[30px] motion-reduce:animate-none ${className}`}>{children}</section>;
}

/** Lớp trang trí nằm dưới nội dung, cắt theo góc bo của thẻ. */
export function Backdrop({ children }) {
  return <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[30px]">{children}</span>;
}

/** Hình tròn trang trí; màu, kích thước, vị trí truyền qua className. */
export function Dot({ className }) {
  return <span className={`absolute rounded-full motion-reduce:animate-none ${className}`} />;
}

export function Mascot({ className, children }) {
  return <span aria-hidden="true" className={`pointer-events-none inline-block shrink-0 motion-reduce:animate-none ${className}`}>{children}</span>;
}

export function CardLink({ to, children }) {
  return <Link to={to} className="shrink-0 whitespace-nowrap rounded-lg py-1.5 text-[15px] font-extrabold! underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{children}</Link>;
}

/** Huy hiệu răng cưa của trang học viên, chứa biểu tượng hoặc số hạng. */
export function Badge({ color, size = 44, children }) {
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size, color }}>
      <CalendarBadge size={size} />
      <span className="relative flex items-center justify-center font-extrabold text-dash-paper">{children}</span>
    </span>
  );
}

/** Đang tải hoặc lỗi kèm nút thử lại, dùng màu chữ của thẻ chứa nó. */
export function CardStatus({ request }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center text-base font-bold" role={request.error ? "alert" : "status"}>
      {request.error ? <>
        <span>{request.error}</span>
        <button type="button" onClick={request.retry} className="rounded-[14px] border border-white/25 bg-dash-ink px-4 py-2.5 text-[15px] font-extrabold! text-dash-paper transition-transform duration-300 ease-dash-spring hover:-translate-y-0.5">Thử lại</button>
      </> : "Đang tải..."}
    </div>
  );
}
