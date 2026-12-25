import { RefreshCw } from "lucide-react";
import Toast from "../ui/Toast";

// Khung báo lỗi dùng chung cho các trang quản trị.
export default function AdminErrorBox({ message, onRetry, children }) {
  if (!message) return null;
  return (
    <div className="
      mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px]
      py-[13px] text-[15px] text-[#a63240] [&_p]:m-0
    " role="alert">
      <Toast message={message} type="error" />
      <p>{message}</p>
      {(onRetry || children) && <div className="mt-2 flex flex-wrap gap-2">
        {onRetry && <button type="button" className="admin-button" onClick={onRetry}><RefreshCw size={14} /> Thử lại</button>}
        {children}
      </div>}
    </div>
  );
}
