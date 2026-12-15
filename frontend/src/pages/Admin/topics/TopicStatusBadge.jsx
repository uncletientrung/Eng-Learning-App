export default function TopicStatusBadge({ isActive }) {
  return (
    <span
      className={`admin-badge ${isActive ? "admin-badge-green" : "admin-badge-red"}`}
    >
      {isActive ? "Đang dùng" : "Đã ẩn"}
    </span>
  );
}
