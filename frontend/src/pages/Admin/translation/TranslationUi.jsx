import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { isGraded, isPassed, statusNames } from "./translationUtils";

export function StatusBadge({ status }) {
  const color = status === "PUBLISHED" ? "admin-badge-green" : status === "DRAFT" ? "admin-badge-amber" : "admin-badge-red";
  return <span className={`admin-badge ${color}`}>{statusNames[status] || status}</span>;
}

export function GradeBadge({ submission }) {
  if (!isGraded(submission)) return <span className="admin-badge">Chưa chấm</span>;
  return isPassed(submission)
    ? <span className="admin-badge admin-badge-green">Đạt yêu cầu</span>
    : <span className="admin-badge admin-badge-amber">Cần cải thiện</span>;
}

export function StatusOptions() {
  return Object.entries(statusNames).map(([value, name]) => <option value={value} key={value}>{name}</option>);
}

// Đường dẫn: Nhóm bài dịch › tên nhóm › tên bài › trang hiện tại.
export function TranslationBreadcrumb({ groupId, groupTitle, exerciseId, exerciseTitle, current }) {
  const items = [{ label: "Nhóm bài dịch", to: "/admin/translation" }];
  if (groupId) items.push({ label: groupTitle, to: `/admin/translation/${groupId}` });
  if (exerciseId) items.push({ label: exerciseTitle, to: `/admin/translation/${groupId}/exercises/${exerciseId}` });
  if (current) items.push({ label: current });

  return <AdminBreadcrumb items={items} />;
}
