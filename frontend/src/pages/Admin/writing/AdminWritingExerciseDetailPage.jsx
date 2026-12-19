import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, RefreshCw, Trash2 } from "lucide-react";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAdminWritingExercise, getAdminWritingExercise, updateAdminWritingStatus } from "../../../services/adminApi";
import { getAdminImageSrc } from "../../../components/admin/adminUtils";
import { getWritingTaskLabel } from "../../../constant/writingConstant";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });
const statusNames = { DRAFT: "Bản nháp", PUBLISHED: "Công khai", HIDDEN: "Đã ẩn" };

export default function AdminWritingExerciseDetailPage() {
  const ask = useAdminConfirm();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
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
      navigate("/admin/writing", { replace: true, state: { notice: "Đã xóa đề Writing." } });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) return <div><div className="admin-list-empty admin-detail-card" role="status">Đang tải chi tiết đề...</div></div>;
  if (error && !exercise) {
    return <div><div className="
      mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px]
      py-[13px] text-[15px] text-[#a63240] [&_p]:mb-2 [&_p]:mt-0
    " role="alert"><Toast message={error} type="error" /><p>{error}</p><button className="admin-button" type="button" onClick={retryLoad}><RefreshCw size={14} /> Thử lại</button></div></div>;
  }
  if (!exercise) return <div><div className="admin-list-empty admin-detail-card">Không tìm thấy đề Writing.</div></div>;

  return (
    <div>
      <div className="
        mb-[22px] flex items-start justify-between gap-4 [&_p]:mt-[5px] [&_p]:mb-0 [&_p]:text-[15px]
        [&_p]:text-[#6b7080] max-[760px]:mb-4 max-[760px]:items-stretch
        max-[760px]:flex-col
      ">
        <div>
          <AdminPageTitle title={exercise.title} />
          <p>Đề Writing #{exercise.id} · {exercise.submissionCount} bài nộp</p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <Link className="admin-button" to="/admin/writing"><ArrowLeft size={15} /> Danh sách</Link>
          <Link className="admin-button is-primary" to={`/admin/writing/edit/${exercise.id}`}><Pencil size={15} /> Chỉnh sửa</Link>
          <button type="button" className="admin-button is-danger" onClick={removeExercise}><Trash2 size={15} /> Xóa</button>
        </div>
      </div>
      <Toast message={notice} onClose={() => setNotice("")} />
      {error && <div className="
        mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px]
        py-[13px] text-[15px] text-[#a63240] [&_p]:mb-2 [&_p]:mt-0
      " role="alert"><Toast message={error} type="error" />{error}</div>}
      <div className="mb-[14px] grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
        <section className="admin-detail-card">
          <h3>Nội dung đề</h3>
          {exercise.imageUrl && <img className="
            my-[10px] block max-h-[280px] max-w-full rounded-xl border border-[#e4e7ed]
            object-contain
          " src={getAdminImageSrc(exercise.imageUrl)} alt={`Hình minh họa ${exercise.title}`} />}
          <div className="whitespace-pre-wrap break-words text-[15px] leading-[1.75] text-[#1b1d22]">{exercise.questionText}</div>
          {exercise.instruction && <div className="
            mt-[9px] text-[14px] leading-[1.6] [&_strong]:mb-0.5 [&_strong]:block
            [&_p]:m-0 [&_p]:whitespace-pre-wrap [&_p]:text-[#6b7080]
          "><strong className="text-base font-black">Hướng dẫn</strong><p>{exercise.instruction}</p></div>}
        </section>
        <section className="admin-detail-card">
          <h3>Thông tin đề</h3>
          <dl className="
            m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-[14px] gap-y-2
            text-[14px] max-[760px]:grid-cols-1 max-[760px]:gap-y-[3px]
            [&_dt]:text-[#6b7080] [&_dd]:m-0 [&_dd]:min-w-0
            [&_dd]:[overflow-wrap:anywhere] [&_dd]:font-extrabold
          ">
            <dt>Chủ đề</dt><dd>{exercise.topicName}</dd>
            <dt>Loại bài</dt><dd>{getWritingTaskLabel(exercise.writingType, exercise.topicName) || "Chưa xác định"}</dd>
            <dt>Trạng thái</dt><dd><span className={`admin-badge ${exercise.status === "PUBLISHED" ? "admin-badge-green" : exercise.status === "DRAFT" ? "admin-badge-amber" : "admin-badge-red"}`}>{statusNames[exercise.status] || exercise.status}</span></dd>
            <dt>Ngày tạo</dt><dd>{dateFormat.format(new Date(exercise.createdAt))}</dd>
            <dt>Cập nhật</dt><dd>{exercise.updatedAt ? dateFormat.format(new Date(exercise.updatedAt)) : "Chưa cập nhật"}</dd>
            <dt>Số lượt làm</dt><dd>{exercise.submissionCount}</dd>
            <dt className="mt-2.5">Trạng thái hiển thị</dt>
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
          <h3>Bài tham khảo</h3><div className="whitespace-pre-wrap break-words text-[15px] leading-[1.75] text-[#1b1d22]">{exercise.referenceAnswer}</div>
        </section>
      )}
      <div className="mt-[14px]">
        <Link className="admin-button" to={`/admin/writing/submissions?exerciseId=${exercise.id}`}>Xem bài nộp liên quan</Link>
      </div>
    </div>
  );
}
