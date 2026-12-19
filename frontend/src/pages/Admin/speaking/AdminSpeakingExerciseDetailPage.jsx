import Toast from "../../../components/ui/Toast";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getAdminSpeakingExercise } from "../../../services/adminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";

const typeNames = { INTRODUCTION_INTERVIEW: "Part 1", TOPIC: "Part 2", TOPIC_DISCUSS: "Part 3" };

export default function AdminSpeakingExerciseDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const [exercise, setExercise] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    getAdminSpeakingExercise(id)
      .then((data) => { if (active) setExercise(data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <p className="rounded-xl bg-white p-8 text-center text-base" role="status">Đang tải chi tiết đề...</p>;
  if (error || !exercise) return <p className="rounded-xl border border-rose-200 bg-white p-4 text-base text-rose-700" role="alert"><Toast message={error || "Không tìm thấy đề Speaking."} type="error" />{error || "Không tìm thấy đề Speaking."}</p>;
  return (
    <div>
      <Toast message={location.state?.notice} />
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><p className="admin-page-note">{exercise.topicName} · {typeNames[exercise.speakingType]}</p><AdminPageTitle title={exercise.title} /><p className="text-base text-slate-500">{exercise.questionCount} câu hỏi · {exercise.submissionCount} lượt làm · {exercise.isActive ? "Đang hoạt động" : "Đã ẩn"}</p></div><div className="flex flex-wrap gap-2"><Link className="admin-button" to="/admin/speaking"><ArrowLeft size={15} />Danh sách</Link>{!exercise.submissionCount && <Link className="admin-button is-primary" to={`/admin/speaking/edit/${exercise.id}`}><Pencil size={14} />Sửa đề</Link>}<Link className="admin-button" to={`/admin/speaking/submissions?exerciseId=${exercise.id}`}>Xem bài nộp</Link></div></header>
      {exercise.submissionCount > 0 && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-base text-amber-900">Nội dung đề đã khóa vì có học viên làm bài, nhằm giữ nguyên ngữ cảnh chấm lịch sử.</p>}
      <div className="grid gap-4">{exercise.questions.map((question) => <article key={question.id} className="admin-detail-card"><h3>Câu {question.questionNumber}</h3><p className="whitespace-pre-wrap text-base leading-6">{question.questionText}</p>{question.cues?.length > 0 && <><p className="mb-1 font-bold">You should say:</p><ul className="list-disc space-y-1 pl-5 text-base">{question.cues.map((cue) => <li key={cue}>{cue}</li>)}</ul></>}{question.closing && <p>{question.closing}</p>}<p className="mb-0 mt-4 text-[15px] text-slate-500">Chuẩn bị: {question.preparationTime ?? "—"} giây · Trả lời cả part: {question.responseTime ?? "—"} giây</p></article>)}</div>
    </div>
  );
}
