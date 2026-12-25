import { Fragment } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { listUrl } from "./useUrlState";

const root = { label: "Dashboard", to: "/admin" };

// Đường dẫn đầu trang quản trị. Mỗi mục: { label, to, state }; mục không có `to` chỉ hiện chữ, mục cuối là trang đang mở.
export default function AdminBreadcrumb({ items }) {
  const trail = [root, ...items];
  return (
    <nav className="admin-breadcrumb" aria-label="Đường dẫn">
      {trail.map(({ label, to, state }, index) => {
        const text = label || "…";
        return (
          <Fragment key={index}>
            {index > 0 && <ChevronRight size={16} aria-hidden="true" />}
            {index === trail.length - 1 ? <span aria-current="page">{text}</span>
              : to ? <Link to={listUrl(to)} state={state}>{text}</Link> : <span>{text}</span>}
          </Fragment>
        );
      })}
    </nav>
  );
}
