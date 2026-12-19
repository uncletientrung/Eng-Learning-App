import { isInProgress, statusNames } from "./examSubmission";

export default function ExamStatusBadge({ attempt }) {
  return isInProgress(attempt)
    ? <span className="admin-badge admin-badge-amber">{statusNames.IN_PROGRESS}</span>
    : <span className="admin-badge admin-badge-green">{statusNames.SUBMITTED}</span>;
}
