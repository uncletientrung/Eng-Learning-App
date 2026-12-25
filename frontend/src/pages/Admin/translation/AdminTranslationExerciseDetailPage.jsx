import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAdminTranslationExercise, getAdminTranslationExercise, getAdminTranslationParents, updateAdminTranslationStatus } from "../../../services/adminApi";
import ErrorBox from "../../../components/admin/AdminErrorBox";
import { StatusBadge, StatusOptions, TranslationBreadcrumb } from "./TranslationUi";
import { infoListClass, pageHeaderClass, statusNames } from "./translationUtils";

export default function AdminTranslationExerciseDetailPage() {
  const ask = useAdminConfirm();
  const { groupId, exerciseId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [exercise, setExercise] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busy, setBusy] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const groupUrl = `/admin/translation/${groupId}`;

  useEffect(() => {
    let active = true;
    Promise.all([getAdminTranslationParents(), getAdminTranslationExercise(exerciseId)])
      .then(([groups, data]) => {
        if (!active) return;
        if (String(data.parentId) !== groupId) throw new Error("Bài dịch không thuộc nhóm này.");
        setGroup(groups.find((item) => String(item.id) === groupId) ?? null);
        setExercise(data);
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [groupId, exerciseId, refreshVersion]);

  const retryLoad = () => {
    setError("");
    setRefreshVersion((version) => version + 1);
  };

  const changeStatus = async (event) => {
    const status = event.target.value;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateAdminTranslationStatus(exerciseId, status);
      setExercise((current) => ({ ...current, status }));
      setNotice(`Đã cập nhật trạng thái: ${statusNames[status]}.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const removeExercise = async () => {
    if (!await ask({
      title: "Xóa bài dịch?",
      message: <>Bạn có chắc muốn xóa <strong>{exercise.title}</strong> (#{exercise.id})?</>,
      note: "Bài sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.",
    })) return;
    setBusy(true);
    setError("");
    try {
      await deleteAdminTranslationExercise(exerciseId);
      navigate(groupUrl, { replace: true, state: { notice: "Đã xóa bài dịch." } });
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  };

  const breadcrumb = <TranslationBreadcrumb groupId={groupId} groupTitle={group?.title} exerciseId={exerciseId} exerciseTitle={exercise?.title} />;

  if (!exercise) return (
    <div>
      {breadcrumb}
      {error
        ? <ErrorBox message={error} onRetry={retryLoad}><Link className="admin-button" to={groupUrl}><ArrowLeft size={15} /> Chi tiết nhóm</Link></ErrorBox>
        : <div className="admin-list-empty admin-detail-card" role="status">Đang tải bài dịch...</div>}
    </div>
  );

  return (
    <div>
      {breadcrumb}
      <div className={pageHeaderClass}>
        <div>
          <AdminPageTitle title={exercise.title} />
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link className="admin-button" to={groupUrl}><ArrowLeft size={15} /> Danh sách</Link>
          <Link className="admin-button is-primary" to={`${groupUrl}/exercises/${exercise.id}/edit`}><Pencil size={15} /> Chỉnh sửa</Link>
          <button type="button" className="admin-button is-danger" disabled={busy} onClick={removeExercise}><Trash2 size={15} /> Xóa</button>
        </div>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />
      <ErrorBox message={error} />

      <section className="admin-detail-card mb-5">
        <h3>Thông tin bài dịch</h3>
        <dl className={infoListClass}>
          <dt>Nhóm</dt><dd>{group?.title || "—"}</dd>
          <dt>Thứ tự hiển thị</dt><dd>{exercise.displayOrder}</dd>
          <dt className="mt-2.5">Trạng thái</dt>
          <dd>
            <select className="admin-field w-auto! min-w-[180px]" value={exercise.status} disabled={busy} onChange={changeStatus} aria-label="Thay đổi trạng thái bài dịch"><StatusOptions /></select>
          </dd>
        </dl>
      </section>

      <section className="admin-detail-card">
        <h3>Câu dịch</h3>
        {exercise.contents.length ? (
          <div className="admin-detail-table-scroll">
            <table className="admin-data-table admin-detail-table">
              <colgroup>
                <col style={{ width: "9%" }} />
                <col style={{ width: "39%" }} />
                <col style={{ width: "39%" }} />
                <col style={{ width: "13%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Câu</th>
                  <th scope="col">Câu tiếng Việt</th>
                  <th scope="col">Bản dịch tham khảo</th>
                  <th scope="col">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {exercise.contents.map((content) => (
                  <tr key={content.id}>
                    <td><strong>{content.displayOrder}</strong><span className="admin-list-sub">#{content.id}</span></td>
                    <td className="whitespace-pre-line">{content.vietnameseText}</td>
                    <td className="whitespace-pre-line">{content.answer}</td>
                    <td><StatusBadge status={content.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="admin-list-empty">Bài dịch này chưa có câu nào.</div>}
      </section>
      <div className="mt-[14px]">
        <Link className="admin-button" to={`/admin/translation/submissions?exerciseId=${exercise.id}`}>Xem bài nộp liên quan</Link>
      </div>
    </div>
  );
}
