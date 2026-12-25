import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useListeningTest } from "./listeningStore.js";

// Đường dẫn: Đề Listening › tên đề › Part › trang hiện tại.
export default function ListeningBreadcrumb({ testId, exerciseId, current }) {
  const test = useListeningTest(testId);
  const part = test?.listeningExercises?.find((item) => String(item.id) === String(exerciseId));

  const items = [{ label: "Đề Listening", to: "/admin/listening" }];
  if (testId) items.push({ label: test?.title, to: `/admin/listening/${testId}` });
  if (exerciseId) items.push({ label: part ? `Part ${part.part}` : "", to: `/admin/listening/${testId}/exercises/${exerciseId}` });
  if (current) items.push({ label: current });

  return <AdminBreadcrumb items={items} />;
}
