import { Link } from "react-router-dom";
import AdminBreadcrumb from "../../components/admin/AdminBreadcrumb";

export default function AdminNotFoundPage() {
  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Không tìm thấy trang" }]} />
      <div className="admin-detail-card admin-list-empty">
        <strong>Không tìm thấy trang này</strong>
        Đường dẫn có thể bị gõ sai hoặc trang đã được chuyển đi nơi khác.
        <div className="mt-5 flex justify-center">
          <Link className="admin-button is-primary" to="/admin">Về Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
