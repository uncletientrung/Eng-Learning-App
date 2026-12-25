import { useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { createAdminVocabularySet, createAdminVocabularySetWithImage, getAdminVocabularySet, updateAdminVocabularySet, updateAdminVocabularySetWithImage } from "../../../services/adminApi";
import { useAdminVocabularyData, vocabularyReturnTo } from "./useAdminVocabulary";
import { VocabularyLoadState, VocabularySubHeader } from "./AdminVocabularyUi";
import AdminVocabularySetForm from "./AdminVocabularySetForm";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";

const config = {
  basePath: "/admin/vocabulary",
  label: "bộ từ",
  createTitle: "Thêm bộ từ vựng",
  editTitle: "Chỉnh sửa bộ từ vựng",
  createdNotice: "Đã tạo bộ từ vựng. Bạn có thể thêm từ ngay bên dưới.",
  updatedNotice: "Đã cập nhật bộ từ vựng.",
  create: createAdminVocabularySet,
  createWithImage: createAdminVocabularySetWithImage,
  update: updateAdminVocabularySet,
  updateWithImage: updateAdminVocabularySetWithImage,
};

export default function AdminVocabularySetFormPage() {
  const { id } = useParams();
  const location = useLocation();
  const listUrl = vocabularyReturnTo(location.state?.listUrl);
  const returnTo = vocabularyReturnTo(location.state?.returnTo, id ? `/admin/vocabulary/${id}` : listUrl);
  const load = useCallback(() => id ? getAdminVocabularySet(id) : Promise.resolve({}), [id]);
  const { data, loading, error, reload } = useAdminVocabularyData(load, id || "create");
  return <section className="av-page">
    <AdminBreadcrumb items={[{ label: "Bộ từ vựng", to: listUrl }, ...(id ? [{ label: data?.name, to: `/admin/vocabulary/${id}`, state: { listUrl } }, { label: "Chỉnh sửa" }] : [{ label: "Thêm bộ từ" }])]} />
    {loading || error ? <>
      <VocabularySubHeader title={id ? config.editTitle : config.createTitle}><Link to={returnTo} state={{ listUrl }} className="admin-button"><ArrowLeft size={15} /> Quay lại</Link></VocabularySubHeader>
      <div className="av-card"><VocabularyLoadState loading={loading} error={error} onRetry={reload} /></div>
    </> : <AdminVocabularySetForm key={id || "create"} initial={data} id={id} listUrl={listUrl} returnTo={returnTo} config={config} />}
  </section>;
}
