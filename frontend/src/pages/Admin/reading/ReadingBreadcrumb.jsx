import { Fragment } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useReadingTest } from "./readingStore.js";

// Đường dẫn: Đề Reading › tên đề › Passage › trang hiện tại.
export default function ReadingBreadcrumb({ testId, exerciseId, current }) {
  const test = useReadingTest(testId);
  const passage = test?.readingExercises?.find((item) => String(item.id) === String(exerciseId));

  const items = [{ label: "Đề Reading", to: "/admin/reading" }];
  if (testId) items.push({ label: test?.title || "…", to: `/admin/reading/${testId}` });
  if (exerciseId) items.push({ label: passage ? `Passage ${passage.passage}` : "…", to: `/admin/reading/${testId}/exercises/${exerciseId}` });
  if (current) items.push({ label: current });

  return (
    <nav className="admin-breadcrumb" aria-label="Đường dẫn">
      {items.map(({ label, to }, index) => {
        const isLast = index === items.length - 1;
        return (
          <Fragment key={index}>
            {index > 0 && <ChevronRight size={16} aria-hidden="true" />}
            {isLast ? <span aria-current="page">{label}</span> : <Link to={to}>{label}</Link>}
          </Fragment>
        );
      })}
    </nav>
  );
}
