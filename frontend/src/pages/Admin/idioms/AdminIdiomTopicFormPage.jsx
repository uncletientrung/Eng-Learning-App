import { useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { createAdminIdiomTopic, createAdminIdiomTopicWithImage, getAdminIdiomTopic, updateAdminIdiomTopic, updateAdminIdiomTopicWithImage } from "../../../services/adminApi";
import { useAdminVocabularyData, idiomsReturnTo } from "../vocabulary/useAdminVocabulary";
import { VocabularyLoadState, VocabularySubHeader } from "../vocabulary/AdminVocabularyUi";
import AdminVocabularySetForm from "../vocabulary/AdminVocabularySetForm";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";

const config = {
  basePath: "/admin/idioms",
  label: "chủ đề",
  createTitle: "Thêm chủ đề thành ngữ",
  editTitle: "Chỉnh sửa chủ đề thành ngữ",
  createdNotice: "Đã tạo chủ đề. Bạn có thể thêm thành ngữ ngay bên dưới.",
  updatedNotice: "Đã cập nhật chủ đề.",
  create: createAdminIdiomTopic,
  createWithImage: createAdminIdiomTopicWithImage,
  update: updateAdminIdiomTopic,
  updateWithImage: updateAdminIdiomTopicWithImage,
};

export default function AdminIdiomTopicFormPage() {
  const { id } = useParams();
  const location = useLocation();
  const listUrl = idiomsReturnTo(location.state?.listUrl);
  const returnTo = idiomsReturnTo(location.state?.returnTo, id ? `/admin/idioms/${id}` : listUrl);
  const load = useCallback(() => id ? getAdminIdiomTopic(id) : Promise.resolve({}), [id]);
  const { data, loading, error, reload } = useAdminVocabularyData(load, id || "create");
  return <section className="av-page">
    <AdminBreadcrumb items={[{ label: "Chủ đề thành ngữ", to: listUrl }, ...(id ? [{ label: data?.name, to: `/admin/idioms/${id}`, state: { listUrl } }, { label: "Chỉnh sửa" }] : [{ label: "Thêm chủ đề" }])]} />
    {loading || error ? <>
      <VocabularySubHeader title={id ? config.editTitle : config.createTitle}><Link to={returnTo} state={{ listUrl }} className="admin-button"><ArrowLeft size={15} /> Quay lại</Link></VocabularySubHeader>
      <div className="av-card"><VocabularyLoadState loading={loading} error={error} onRetry={reload} /></div>
    </> : <AdminVocabularySetForm key={id || "create"} initial={data} id={id} listUrl={listUrl} returnTo={returnTo} config={config} />}
  </section>;
}
