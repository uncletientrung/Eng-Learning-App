import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { createAdminSpeakingExercise, getAdminSpeakingExercise, updateAdminSpeakingExercise } from "../../../services/adminApi";
import { getTopicByModule } from "../../../services/topicAPI";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { fieldLabelClass, pageHeaderClass } from "../../../components/admin/adminUtils";

const emptyQuestion = (questionNumber = 1) => ({
  questionNumber,
  questionText: "",
  cuesText: "",
  closing: "",
  preparationTime: "",
  responseTime: "",
});
const typeNames = {
  INTRODUCTION_INTERVIEW: "Part 1 — Introduction & Interview",
  TOPIC: "Part 2 — Cue card",
  TOPIC_DISCUSS: "Part 3 — Topic Discussion",
};

export default function AdminSpeakingExerciseFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  // Trang chi tiết gửi sang: "new" để thêm câu, hoặc vị trí câu cần sửa.
  const openQuestion = useLocation().state?.question;
  const editing = Boolean(id);
  const backUrl = listUrl(editing ? `/admin/speaking/${id}` : "/admin/speaking");
  const [topics, setTopics] = useState([]);
  const [exercise, setExercise] = useState(null);
  const [form, setForm] = useState({ topicId: "", title: "", speakingType: "INTRODUCTION_INTERVIEW", questions: [emptyQuestion()] });
  const [loading, setLoading] = useState(editing);
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [topicData, current] = await Promise.all([
          getTopicByModule("SPEAKING"),
          editing ? getAdminSpeakingExercise(id) : Promise.resolve(null),
        ]);
        if (!active) return;
        setTopics(Array.isArray(topicData) ? topicData : []);
        setExercise(current);
        if (current) {
          setForm({
            topicId: String(current.topicId),
            title: current.title,
            speakingType: current.speakingType,
            questions: [
              ...current.questions.map((question) => ({
                questionNumber: question.questionNumber,
                questionText: question.questionText,
                cuesText: (question.cues || []).join("\n"),
                closing: question.closing || "",
                preparationTime: question.preparationTime ?? "",
                responseTime: question.responseTime ?? "",
              })),
              ...(openQuestion === "new" && current.speakingType !== "TOPIC" && !current.submissionCount
                ? [{ ...emptyQuestion(current.questions.length + 1), responseTime: current.questions[0]?.responseTime ?? "" }]
                : []),
            ],
          });
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [editing, id, openQuestion, refresh]);

  const locked = Boolean(exercise?.submissionCount);
  function updateQuestion(index, field, value) {
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, itemIndex) =>
        itemIndex === index ? { ...question, [field]: value } : question),
    }));
  }
  // Part 1 và 3 tính giờ chung cả part, nên mọi câu giữ cùng một thời gian trả lời.
  function updateResponseTime(value) {
    setForm((current) => ({ ...current, questions: current.questions.map((question) => ({ ...question, responseTime: value })) }));
  }
  function moveQuestion(index, offset) {
    const target = index + offset;
    if (target < 0 || target >= form.questions.length) return;
    markDirty();
    setForm((current) => {
      const questions = [...current.questions];
      [questions[index], questions[target]] = [questions[target], questions[index]];
      return { ...current, questions: questions.map((question, itemIndex) => ({ ...question, questionNumber: itemIndex + 1 })) };
    });
  }
  function addQuestion() {
    markDirty();
    setForm((current) => ({ ...current, questions: [...current.questions, { ...emptyQuestion(current.questions.length + 1), responseTime: current.questions[0]?.responseTime ?? "" }] }));
  }
  function removeQuestion(index) {
    markDirty();
    setForm((current) => ({ ...current, questions: current.questions.filter((_, itemIndex) => itemIndex !== index).map((question, itemIndex) => ({ ...question, questionNumber: itemIndex + 1 })) }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (locked) return;
    if (!form.topicId || !form.title.trim() || !form.questions.length || form.questions.some((question) => !question.questionText.trim())) {
      setError("Hãy chọn chủ đề, nhập tiêu đề và nội dung cho tất cả câu hỏi.");
      return;
    }
    if (form.speakingType === "TOPIC" && form.questions.length !== 1) {
      setError("Đề Part 2 chỉ có một cue card.");
      return;
    }
    const payload = {
      topicId: Number(form.topicId),
      title: form.title.trim(),
      speakingType: form.speakingType,
      questions: form.questions.map((question, index) => ({
        questionNumber: index + 1,
        questionText: question.questionText.trim(),
        cues: question.cuesText.split("\n").map((cue) => cue.trim()).filter(Boolean),
        closing: question.closing.trim() || null,
        preparationTime: question.preparationTime === "" ? null : Number(question.preparationTime),
        responseTime: question.responseTime === "" ? null : Number(question.responseTime),
      })),
    };
    setSaving(true);
    try {
      const saved = editing
        ? await updateAdminSpeakingExercise(id, payload)
        : await createAdminSpeakingExercise(payload);
      navigate(`/admin/speaking/${saved.id}`, { replace: true, state: { notice: editing ? "Đã cập nhật đề Speaking." : "Đã tạo đề Speaking." } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="admin-detail-card admin-list-empty" role="status">Đang tải đề Speaking...</div>;
  if (editing && error && !exercise) return <AdminErrorBox message={error} onRetry={() => setRefresh((value) => value + 1)} />;
  const disabled = locked || saving;
  const focusIndex = openQuestion === "new" ? form.questions.length - 1 : openQuestion;

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Đề Speaking", to: "/admin/speaking" }, ...(editing ? [{ label: exercise?.title, to: `/admin/speaking/${id}` }, { label: "Chỉnh sửa" }] : [{ label: "Tạo đề" }])]} />
      <header className={pageHeaderClass}><div><AdminPageTitle title={editing ? "Chỉnh sửa đề Speaking" : "Tạo đề Speaking"} /></div><Link className="admin-button" to={backUrl}><ArrowLeft size={15} />{editing ? "Chi tiết đề" : "Danh sách đề"}</Link></header>
      {locked && <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-base text-amber-900" role="status">Đề này đã có {exercise.submissionCount} lượt làm. Nội dung bị khóa để bảo toàn lịch sử học viên; chỉ có thể đổi trạng thái hoạt động ở danh sách đề.</div>}
      <AdminErrorBox message={error} />
      <form className="grid gap-4" onSubmit={submit} onInput={markDirty}>
        <section className="admin-detail-card grid gap-4 sm:grid-cols-2">
          <label className={fieldLabelClass}>Chủ đề *<select className="admin-field" required disabled={disabled} value={form.topicId} onChange={(event) => setForm((current) => ({ ...current, topicId: event.target.value }))}><option value="">Chọn chủ đề Speaking</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>
          <label className={fieldLabelClass}>Part *<select className="admin-field" disabled={disabled} value={form.speakingType} onChange={(event) => setForm((current) => ({ ...current, speakingType: event.target.value, questions: event.target.value === "TOPIC" ? current.questions.slice(0, 1) : current.questions }))}>{Object.entries(typeNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select></label>
          <label className={`${fieldLabelClass} sm:col-span-2`}>Tiêu đề *<input className="admin-field" required disabled={disabled} maxLength={255} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></label>
        </section>
        {form.questions.map((question, index) => (
          <section className="admin-detail-card grid gap-4" key={index}>
            <header className="flex items-center justify-between gap-2"><h3 className="m-0 text-base font-black">Câu hỏi {index + 1}</h3><div className="flex gap-1"><button type="button" aria-label={`Chuyển câu ${index + 1} lên`} disabled={disabled || index === 0} className="admin-button is-small is-icon" onClick={() => moveQuestion(index, -1)}><ArrowUp size={15} /></button><button type="button" aria-label={`Chuyển câu ${index + 1} xuống`} disabled={disabled || index === form.questions.length - 1} className="admin-button is-small is-icon" onClick={() => moveQuestion(index, 1)}><ArrowDown size={15} /></button>{form.speakingType !== "TOPIC" && form.questions.length > 1 && <button type="button" aria-label={`Xóa câu ${index + 1}`} disabled={disabled} className="admin-button is-small is-icon is-danger" onClick={() => removeQuestion(index)}><Trash2 size={15} /></button>}</div></header>
            <label className={fieldLabelClass}>Nội dung câu hỏi *<textarea required autoFocus={index === focusIndex} className="admin-field min-h-24" disabled={disabled} value={question.questionText} onChange={(event) => updateQuestion(index, "questionText", event.target.value)} /></label>
            {form.speakingType === "TOPIC" && <>
              <label className={fieldLabelClass}>Các ý gợi ý (không bắt buộc, mỗi ý một dòng)<textarea className="admin-field min-h-28" disabled={disabled} value={question.cuesText} onChange={(event) => updateQuestion(index, "cuesText", event.target.value)} /></label>
              <label className={fieldLabelClass}>Câu kết (không bắt buộc)<input className="admin-field" disabled={disabled} value={question.closing} onChange={(event) => updateQuestion(index, "closing", event.target.value)} /></label>
            </>}
            <div className="grid gap-3 sm:grid-cols-2">{form.speakingType === "TOPIC" && <label className={fieldLabelClass}>Thời gian chuẩn bị (giây)<input className="admin-field" type="number" min="0" disabled={disabled} value={question.preparationTime} onChange={(event) => updateQuestion(index, "preparationTime", event.target.value)} /></label>}<label className={fieldLabelClass}>Thời gian trả lời cả part (giây, tối đa 300)<input className="admin-field" type="number" min="0" max="300" disabled={disabled} value={question.responseTime} onChange={(event) => updateResponseTime(event.target.value)} /></label></div>
          </section>
        ))}
        <div className="flex flex-wrap justify-between gap-2">{form.speakingType !== "TOPIC" && <button type="button" disabled={disabled} className="admin-button" onClick={addQuestion}><Plus size={15} />Thêm câu hỏi</button>}<div className="ml-auto flex gap-2"><Link className="admin-button" to={backUrl}>Hủy</Link><button type="submit" disabled={disabled} className="admin-button is-primary"><Save size={15} />{saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Tạo đề Speaking"}</button></div></div>
      </form>
    </div>
  );
}
