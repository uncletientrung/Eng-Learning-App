import { Fragment } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useListeningTest } from "./listeningStore.js";

// Đường dẫn: Đề Listening › tên đề › Part › trang hiện tại.
export default function ListeningBreadcrumb({ testId, exerciseId, current }) {
  const test = useListeningTest(testId);
  const part = test?.listeningExercises?.find((item) => String(item.id) === String(exerciseId));

  const items = [{ label: "Đề Listening", to: "/admin/listening" }];
  if (testId) items.push({ label: test?.title || "…", to: `/admin/listening/${testId}` });
  if (exerciseId) items.push({ label: part ? `Part ${part.part}` : "…", to: `/admin/listening/${testId}/exercises/${exerciseId}` });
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
