import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, RefreshCw, Trash2 } from "lucide-react";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminVisibilityIcon from "../../../components/admin/AdminVisibilityIcon";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAdminTopic, getAdminTopic, updateAdminTopicStatus } from "../../../services/adminApi";
import { getAdminImageSrc } from "../../../components/admin/adminUtils";
import TopicStatusBadge from "./TopicStatusBadge";
import { getUsageParts, getUsageTotal, moduleLabel, topicButtonClass } from "./adminTopicUtils";

export default function AdminTopicDetailPage() {
  const ask = useAdminConfirm();
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busy, setBusy] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminTopic(id)
      .then((data) => {
        if (active) {
          setTopic(data);
          setError("");
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, refreshVersion]);

  function reload() {
    setError("");
    setLoading(true);
    setRefreshVersion((version) => version + 1);
  }

  async function changeStatus() {
    const nextActive = !topic.isActive;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateAdminTopicStatus(topic.id, nextActive);
      setNotice(nextActive ? "Đã hiển thị lại topic." : "Đã ẩn topic.");
      setLoading(true);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeTopic() {
    if (!await ask({
      title: "Xóa topic?",
      message: <>Bạn có chắc muốn xóa <strong>{topic.name}</strong> (#{topic.id})?</>,
      note: "Topic sẽ không còn hiển thị với quản trị viên và học viên. Thao tác này không thể hoàn tác.",
    })) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await deleteAdminTopic(topic.id);
      navigate("/admin/topics", { replace: true, state: { notice: "Đã xóa topic." } });
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-detail-card admin-list-empty" role="status">
        Đang tải topic...
      </div>
    );
  }

  const usageParts = getUsageParts(topic?.usage);
  const usageTotal = getUsageTotal(topic?.usage);
  const imageSrc = getAdminImageSrc(topic?.imageURL);

  return (
    <div>
      {error && (
        <div
          className="
            mb-3.25 rounded-xl border border-[#f1c1c5] bg-[#fff4f5]
            px-3.75 py-3.25 text-[15px] text-[#a63240] [&_p]:mb-2 [&_p]:mt-0
          "
          role="alert"
        ><Toast message={error} type="error" />
          <p>{error}</p>
          <button type="button" className={topicButtonClass.outline} onClick={reload}>
            <RefreshCw size={14} />
            Thử lại
          </button>
        </div>
      )}
      <Toast message={notice} onClose={() => setNotice("")} />

      {!topic ? (
        !error && (
          <div className="admin-detail-card admin-list-empty">
            Không tìm thấy topic.
          </div>
        )
      ) : (
        <>
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <AdminPageTitle title={topic.name} highlight={false} />
              <p className="m-0">Topic #{topic.id} · {moduleLabel(topic.moduleType)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className={topicButtonClass.outline} to="/admin/topics">
                <ArrowLeft size={15} />
                Danh sách
              </Link>
              <Link className={topicButtonClass.primary} to={`/admin/topics/${topic.id}/edit`}>
                <Pencil size={14} />
                Chỉnh sửa
              </Link>
              <button type="button" className={topicButtonClass.outline} disabled={busy} onClick={changeStatus} role="switch" aria-checked={topic.isActive}>
                <AdminVisibilityIcon active={topic.isActive} pending={busy} />
                {topic.isActive ? "Ẩn topic" : "Hiện topic"}
              </button>
              <button
                type="button"
                className={topicButtonClass.danger}
                disabled={busy || usageTotal > 0}
                title={usageTotal > 0 ? "Topic đang có nội dung, hãy ẩn thay vì xóa" : undefined}
                onClick={removeTopic}
              >
                <Trash2 size={14} />
                Xóa
              </button>
            </div>
          </div>

          <section className="admin-detail-card">
            <h3>Thông tin topic</h3>
            <div className="grid gap-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
              {imageSrc ? (
                <img
                  className="h-auto max-h-150 w-full rounded-xl border border-[#e4e7ed] bg-[#f1f3f7] object-contain"
                  src={imageSrc}
                  alt={topic.name}
                />
              ) : (
                <div
                  className="
                    flex aspect-4/3 w-full items-center justify-center rounded-xl
                    border border-[#e4e7ed] bg-[#f1f3f7] text-base text-[#6b7080]
                  "
                >
                  Chưa có ảnh
                </div>
              )}
              <dl className="admin-detail-list">
                <div>
                  <dt>Module</dt>
                  <dd>{moduleLabel(topic.moduleType)}</dd>
                </div>
                <div>
                  <dt>Trạng thái</dt>
                  <dd><TopicStatusBadge isActive={topic.isActive} /></dd>
                </div>
                <div>
                  <dt>Người tạo</dt>
                  <dd>{topic.createBy || "Hệ thống"}</dd>
                </div>
                <div>
                  <dt>Đường dẫn ảnh</dt>
                  <dd>{topic.imageURL || "—"}</dd>
                </div>
                <div>
                  <dt>Mô tả</dt>
                  <dd className="whitespace-pre-wrap">{topic.description || "—"}</dd>
                </div>
                <div>
                  <dt>Nội dung đang dùng topic</dt>
                  <dd>
                    {usageParts.length > 0
                      ? usageParts.map((part) => `${part.label}: ${part.count}`).join(" · ")
                      : "Không có nội dung"}
                  </dd>
                  <dd className="admin-detail-hint">
                    {usageTotal > 0
                      ? "Topic có nội dung tham chiếu nên không thể xóa hoặc đổi module; hãy ẩn nếu không muốn hiển thị."
                      : "Chưa có nội dung nào tham chiếu, topic có thể xóa."}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
