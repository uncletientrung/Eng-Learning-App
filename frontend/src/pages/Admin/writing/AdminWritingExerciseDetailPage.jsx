import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAdminWritingExercise, getAdminWritingExercise, updateAdminWritingStatus } from "../../../services/adminApi";
import { getAdminImageSrc, infoListClass, longTextClass, pageHeaderClass } from "../../../components/admin/adminUtils";
import { getWritingTaskLabel } from "../../../constant/writingConstant";
import { listUrl } from "../../../components/admin/useUrlState";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });
const statusNames = { DRAFT: "Bản nháp", PUBLISHED: "Công khai", HIDDEN: "Đã ẩn" };

export default function AdminWritingExerciseDetailPage() {
  const ask = useAdminConfirm();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const listPath = listUrl("/admin/writing");
  const [exercise, setExercise] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [savingStatus, setSavingStatus] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminWritingExercise(id)
      .then((data) => { if (active) setExercise(data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, refreshVersion]);

  function retryLoad() {
    setLoading(true);
    setError("");
    setRefreshVersion((version) => version + 1);
  }

  async function changeStatus(event) {
    const status = event.target.value;
    setSavingStatus(true);
    setError("");
    try {
      await updateAdminWritingStatus(id, status);
      setExercise((current) => ({ ...current, status, updatedAt: new Date().toISOString() }));
      setNotice(`Đã cập nhật trạng thái: ${statusNames[status]}.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingStatus(false);
    }
  }

  async function removeExercise() {
    if (!await ask({
      title: "Xóa đề Writing?",
      message: <>Bạn có chắc muốn xóa <strong>{exercise.title}</strong> (#{id})?</>,
      note: "Đề sẽ không còn hiển thị với quản trị viên và học viên. Bài nộp cũ vẫn được giữ lại.",
    })) return;
    setError("");
    try {
      await deleteAdminWritingExercise(id);
      navigate(listPath, { replace: true, state: { notice: "Đã xóa đề Writing." } });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) return <div><div className="admin-list-empty admin-detail-card" role="status">Đang tải chi tiết đề...</div></div>;
  if (error && !exercise) {
    return <div><AdminErrorBox message={error} onRetry={retryLoad} /></div>;
  }
  if (!exercise) return <div><div className="admin-list-empty admin-detail-card">Không tìm thấy đề Writing.</div></div>;

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Đề Writing", to: "/admin/writing" }, { label: exercise.title }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={exercise.title} /></div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link className="admin-button" to={listPath}><ArrowLeft size={15} /> Danh sách</Link>
          <Link className="admin-button is-primary" to={`/admin/writing/edit/${exercise.id}`}><Pencil size={15} /> Chỉnh sửa</Link>
          <button type="button" className="admin-button is-danger" onClick={removeExercise}><Trash2 size={15} /> Xóa</button>
        </div>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />
      <AdminErrorBox message={error} />
      <div className="mb-[14px] grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
        <section className="admin-detail-card">
          <h3>Nội dung đề</h3>
          {exercise.imageUrl && <img className="
            my-[10px] block max-h-[280px] max-w-full rounded-xl border border-(--am-line)
            object-contain
          " src={getAdminImageSrc(exercise.imageUrl)} alt={`Hình minh họa ${exercise.title}`} />}
          <div className={longTextClass}>{exercise.questionText}</div>
          {exercise.instruction && <div className="
            mt-[9px] text-[14px] leading-[1.6] [&_strong]:mb-0.5 [&_strong]:block
            [&_p]:m-0 [&_p]:whitespace-pre-wrap [&_p]:text-(--am-muted)
          "><strong className="text-base font-black">Hướng dẫn</strong><p>{exercise.instruction}</p></div>}
        </section>
        <section className="admin-detail-card">
          <h3>Thông tin đề</h3>
          <dl className={infoListClass}>
            <dt>Chủ đề</dt><dd>{exercise.topicName}</dd>
            <dt>Loại bài</dt><dd>{getWritingTaskLabel(exercise.writingType, exercise.topicName) || "Chưa xác định"}</dd>
            <dt>Ngày tạo</dt><dd>{dateFormat.format(new Date(exercise.createdAt))}</dd>
            <dt>Cập nhật</dt><dd>{exercise.updatedAt ? dateFormat.format(new Date(exercise.updatedAt)) : "Chưa cập nhật"}</dd>
            <dt>Số lượt làm</dt><dd>{exercise.submissionCount}</dd>
            <dt className="self-center">Trạng thái</dt>
            <dd>
              <select className="admin-field w-auto min-w-[125px]" value={exercise.status} disabled={savingStatus} onChange={changeStatus} aria-label="Thay đổi trạng thái đề">
                <option value="DRAFT">Bản nháp</option><option value="PUBLISHED">Công khai</option><option value="HIDDEN">Ẩn</option>
              </select>
            </dd>
          </dl>
        </section>

      </div>
      {exercise.referenceAnswer && (
        <section className="admin-detail-card">
          <h3>Bài tham khảo</h3><div className={longTextClass}>{exercise.referenceAnswer}</div>
        </section>
      )}
      <div className="mt-[14px]">
        <Link className="admin-button" to={`/admin/writing/submissions?exerciseId=${exercise.id}`}>Xem bài nộp liên quan</Link>
      </div>
    </div>
  );
}
