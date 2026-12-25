import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useReadingTest } from "./readingStore.js";

// Đường dẫn: Đề Reading › tên đề › Passage › trang hiện tại.
export default function ReadingBreadcrumb({ testId, exerciseId, current }) {
  const test = useReadingTest(testId);
  const passage = test?.readingExercises?.find((item) => String(item.id) === String(exerciseId));

  const items = [{ label: "Đề Reading", to: "/admin/reading" }];
  if (testId) items.push({ label: test?.title, to: `/admin/reading/${testId}` });
  if (exerciseId) items.push({ label: passage ? `Passage ${passage.passage}` : "", to: `/admin/reading/${testId}/exercises/${exerciseId}` });
  if (current) items.push({ label: current });

  return <AdminBreadcrumb items={items} />;
}
