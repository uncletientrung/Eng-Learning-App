import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { formatDate, infoListClass, pageHeaderClass } from "../../../components/admin/adminUtils";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAdminSpeakingExercise, getAdminSpeakingExercise, updateAdminSpeakingExercise, updateAdminSpeakingExerciseStatus } from "../../../services/adminApi";
import { listUrl } from "../../../components/admin/useUrlState";

const typeNames = { INTRODUCTION_INTERVIEW: "Part 1", TOPIC: "Part 2", TOPIC_DISCUSS: "Part 3" };
const seconds = (value) => value == null ? "—" : `${value} giây`;

export default function AdminSpeakingExerciseDetailPage() {
  const ask = useAdminConfirm();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [exercise, setExercise] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busy, setBusy] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminSpeakingExercise(id)
      .then((data) => { if (active) setExercise(data); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [id, refreshVersion]);

  const runAction = async (action, successNotice) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successNotice);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = (event) => {
    const isActive = event.target.value === "true";
    return runAction(async () => {
      await updateAdminSpeakingExerciseStatus(id, isActive);
      setExercise((current) => ({ ...current, isActive }));
    }, isActive ? "Đã hiện đề Speaking." : "Đã ẩn đề Speaking.");
  };

  const removeExercise = async () => {
    if (!await ask({
      title: "Xóa đề Speaking?",
      message: <>Bạn có chắc muốn xóa <strong>{exercise.title}</strong> (#{exercise.id})?</>,
      note: "Đề sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.",
    })) return;
    setBusy(true);
    setError("");
    try {
      await deleteAdminSpeakingExercise(exercise.id);
      navigate(listUrl("/admin/speaking"), { replace: true, state: { notice: "Đã xóa đề Speaking." } });
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  };

  const removeQuestion = async (question) => {
    if (!await ask({
      title: "Xóa câu hỏi?",
      message: <>Bạn có chắc muốn xóa <strong>câu {question.questionNumber}</strong> khỏi đề này?</>,
      note: "Các câu phía sau sẽ được đánh số lại.",
    })) return;
    await runAction(async () => {
      setExercise(await updateAdminSpeakingExercise(id, {
        topicId: exercise.topicId,
        title: exercise.title,
        speakingType: exercise.speakingType,
        questions: exercise.questions.filter((item) => item.id !== question.id).map((item, index) => ({
          questionNumber: index + 1,
          questionText: item.questionText,
          cues: item.cues ?? [],
          closing: item.closing ?? null,
          preparationTime: item.preparationTime ?? null,
          responseTime: item.responseTime ?? null,
        })),
      }));
    }, "Đã xóa câu hỏi.");
  };

  const listLink = <Link className="admin-button" to={listUrl("/admin/speaking")}><ArrowLeft size={15} /> Danh sách</Link>;
  if (!exercise) return (
    <div>
      <AdminBreadcrumb items={[{ label: "Đề Speaking", to: "/admin/speaking" }, { label: "" }]} />
      {error
        ? <AdminErrorBox message={error} onRetry={() => { setError(""); setRefreshVersion((version) => version + 1); }}>{listLink}</AdminErrorBox>
        : <div className="admin-list-empty admin-detail-card" role="status">Đang tải chi tiết đề...</div>}
    </div>
  );

  // Đề đã có lượt làm thì máy chủ không cho đổi nội dung; Part 2 chỉ có một cue card.
  const locked = exercise.submissionCount > 0;
  const lockedTitle = locked ? "Đề đã có lượt làm nên không thể thay đổi nội dung." : undefined;
  const isCueCard = exercise.speakingType === "TOPIC";
  const editUrl = `/admin/speaking/edit/${exercise.id}`;
  const firstQuestion = exercise.questions[0];

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Đề Speaking", to: "/admin/speaking" }, { label: exercise.title }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={exercise.title} /></div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {listLink}
          <button type="button" className="admin-button is-primary" disabled={locked} title={lockedTitle} onClick={() => navigate(editUrl)}><Pencil size={15} /> Chỉnh sửa</button>
          <button type="button" className="admin-button is-danger" disabled={busy} onClick={removeExercise}><Trash2 size={15} /> Xóa</button>
          {!isCueCard && <button type="button" className="admin-list-create disabled:opacity-50" disabled={locked} title={lockedTitle} onClick={() => navigate(editUrl, { state: { question: "new" } })}><Plus size={16} />Thêm câu hỏi</button>}
        </div>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />
      <AdminErrorBox message={error} />
      {locked && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] text-amber-900" role="status">Đề đã có {exercise.submissionCount} lượt làm nên không thể thêm, sửa hoặc xóa câu hỏi. Nếu cần thay đổi, hãy tạo đề mới.</p>}

      <section className="admin-detail-card">
        <h3>Thông tin đề</h3>
        <dl className={infoListClass}>
          <dt>Chủ đề</dt><dd>{exercise.topicName}</dd>
          <dt>Part</dt><dd>{typeNames[exercise.speakingType] || exercise.speakingType}</dd>
          {isCueCard && <><dt>Thời gian chuẩn bị</dt><dd>{seconds(firstQuestion?.preparationTime)}</dd></>}
          <dt>Thời gian trả lời cả part</dt><dd>{seconds(firstQuestion?.responseTime)}</dd>
          <dt>Ngày tạo</dt><dd>{formatDate(exercise.createdAt)}</dd>
          <dt>Số lượt làm</dt><dd>{exercise.submissionCount}</dd>
          <dt className="mt-2.5">Trạng thái</dt>
          <dd>
            <select className="admin-field w-auto! min-w-[180px]" value={String(exercise.isActive)} disabled={busy} onChange={changeStatus} aria-label="Thay đổi trạng thái đề">
              <option value="true">Hoạt động</option>
              <option value="false">Đã ẩn</option>
            </select>
          </dd>
        </dl>
      </section>

      <h2 className="admin-section-title">Danh sách câu hỏi ({exercise.questions.length})</h2>
      <section className="admin-list-table-wrap">
        {exercise.questions.length ? (
          <div className="w-full overflow-x-auto">
            <table className="admin-data-table admin-detail-table">
              <colgroup>
                <col style={{ width: "10%" }} />
                <col style={{ width: "68%" }} />
                <col style={{ width: "22%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Câu</th>
                  <th scope="col">Nội dung</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {exercise.questions.map((question, index) => (
                  <tr key={question.id}>
                    <td className="font-extrabold">{question.questionNumber}</td>
                    <td>
                      <div className="whitespace-pre-line">{question.questionText}</div>
                      {question.cues?.length > 0 && <>
                        <p className="mb-1 mt-3 font-extrabold">You should say:</p>
                        <ul className="m-0 list-disc space-y-1 pl-5">{question.cues.map((cue) => <li key={cue}>{cue}</li>)}</ul>
                      </>}
                      {question.closing && <p className="mb-0 mt-3">{question.closing}</p>}
                    </td>
                    <td>
                      <AdminRowActions>
                        <button type="button" disabled={locked} title={lockedTitle} onClick={() => navigate(editUrl, { state: { question: index } })}><Pencil size={13} /> Sửa</button>
                        <button type="button" disabled={locked || busy || exercise.questions.length === 1} title={lockedTitle || (exercise.questions.length === 1 ? "Đề phải có ít nhất một câu hỏi." : undefined)} onClick={() => removeQuestion(question)}><Trash2 size={13} /> Xóa</button>
                      </AdminRowActions>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="admin-list-empty">Đề này chưa có câu hỏi.</div>}
      </section>

      <div className="mt-[14px]">
        <Link className="admin-button" to={`/admin/speaking/submissions?exerciseId=${exercise.id}`}>Xem bài nộp liên quan</Link>
      </div>
    </div>
  );
}
