import Toast from "../../../components/ui/Toast";

export default function DashboardDialog({ notice, onClose }) {
  return <Toast message={notice.description} title={notice.title} type="info" onClose={onClose} />;
}
