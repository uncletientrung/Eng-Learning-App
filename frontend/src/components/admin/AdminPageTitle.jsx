export default function AdminPageTitle({ title }) {
  const text = String(title ?? "").trim();
  return text ? <h3 className="admin-page-title">{text}</h3> : null;
}
