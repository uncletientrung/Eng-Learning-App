import { useCallback, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { createAdminIdiom, getAdminIdiom, getAdminIdiomTopic, updateAdminIdiom } from "../../../services/adminApi";
import { idiomsReturnTo, useAdminVocabularyData, vocabularyFieldClass } from "../vocabulary/useAdminVocabulary";
import { VocabularyLoadState, VocabularyErrorBox, VocabularySubHeader } from "../vocabulary/AdminVocabularyUi";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";

const fields = ["text", "phonetic", "meaningVi", "meaningEn", "exampleEn", "exampleVi"];

function IdiomForm({ initial, id, idiomId, title, listUrl, returnTo }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((name) => [name, initial?.[name] || ""])));
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const update = (event) => setValues((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  const save = async (event) => {
    event.preventDefault();
    const payload = Object.fromEntries(fields.map((name) => [name, values[name].trim()]));
    if (!payload.text || !payload.meaningVi || !payload.meaningEn) {
      setError("Vui lòng nhập đầy đủ thành ngữ, nghĩa tiếng Việt và nghĩa tiếng Anh."); return;
    }
    setSaving(true);
    setError("");
    try {
      if (idiomId) await updateAdminIdiom(id, idiomId, payload);
      else await createAdminIdiom(id, payload);
      navigate(returnTo, { state: { listUrl, notice: idiomId ? "Đã cập nhật thành ngữ." : "Đã thêm thành ngữ vào chủ đề." }, replace: true });
    } catch (failure) { setError(failure.message); setSaving(false); }
  };
  return <>
    <VocabularySubHeader title={title}>
      <Link className="admin-button" to={returnTo} state={{ listUrl }}><ArrowLeft size={15} /> Quay lại chủ đề</Link>
    </VocabularySubHeader>
    <VocabularyErrorBox message={error} />
    <form className="admin-detail-card" onSubmit={save} onInput={markDirty}>
      <fieldset disabled={saving}>
        <div className="grid grid-cols-2 gap-[18px] max-[760px]:grid-cols-1">
          <label className={vocabularyFieldClass}>Thành ngữ *
            <input className="admin-field" name="text" value={values.text} onChange={update} required maxLength={255} placeholder="Ví dụ: a piece of cake" autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus />
          </label>
          <label className={vocabularyFieldClass}>Phiên âm (không bắt buộc)
            <input className="admin-field" name="phonetic" value={values.phonetic} onChange={update} maxLength={255} placeholder="Ví dụ: ə ˌpiːs əv ˈkeɪk" />
          </label>
          <label className={vocabularyFieldClass}>Nghĩa tiếng Việt *
            <textarea className="admin-field min-h-28 resize-y" name="meaningVi" value={values.meaningVi} onChange={update} required maxLength={10000} placeholder="Nhập nghĩa tiếng Việt của thành ngữ" />
          </label>
          <label className={vocabularyFieldClass}>Nghĩa tiếng Anh *
            <textarea className="admin-field min-h-28 resize-y" name="meaningEn" value={values.meaningEn} onChange={update} required maxLength={10000} placeholder="Giải thích thành ngữ bằng tiếng Anh" />
          </label>
          <label className={vocabularyFieldClass}>Ví dụ tiếng Anh (không bắt buộc)
            <textarea className="admin-field min-h-28 resize-y" name="exampleEn" value={values.exampleEn} onChange={update} maxLength={10000} placeholder="Nhập câu ví dụ có sử dụng thành ngữ" />
          </label>
          <label className={vocabularyFieldClass}>Bản dịch ví dụ (không bắt buộc)
            <textarea className="admin-field min-h-28 resize-y" name="exampleVi" value={values.exampleVi} onChange={update} maxLength={10000} placeholder="Nhập bản dịch tiếng Việt của câu ví dụ" />
          </label>
        </div>
        <div className="mt-[18px] flex flex-wrap justify-end gap-2">
          <Link className="admin-button" to={returnTo} state={{ listUrl }}>Hủy</Link>
          <button type="submit" className="admin-button is-primary"><Save size={15} /> {saving ? "Đang lưu..." : idiomId ? "Lưu thay đổi" : "Thêm thành ngữ"}</button>
        </div>
      </fieldset>
    </form>
  </>;
}

export default function AdminIdiomFormPage() {
  const { id, idiomId } = useParams();
  const location = useLocation();
  const listUrl = idiomsReturnTo(location.state?.listUrl);
  const returnTo = idiomsReturnTo(location.state?.returnTo, `/admin/idioms/${id}`);
  const title = idiomId ? "Chỉnh sửa thành ngữ" : "Thêm thành ngữ";
  const load = useCallback(async () => {
    const [topic, idiom] = await Promise.all([getAdminIdiomTopic(id), idiomId ? getAdminIdiom(id, idiomId) : null]);
    return { topic, idiom };
  }, [id, idiomId]);
  const key = `${id}:${idiomId || "create"}`;
  const { data, loading, error, reload } = useAdminVocabularyData(load, key);
  return <section className="av-page">
    <AdminBreadcrumb items={[{ label: "Chủ đề thành ngữ", to: listUrl }, { label: data?.topic.name, to: returnTo, state: { listUrl } }, { label: idiomId ? data?.idiom.text : "Thêm thành ngữ" }]} />
    {loading || error ? <>
      <VocabularySubHeader title={title}><Link to={returnTo} state={{ listUrl }} className="admin-button"><ArrowLeft size={15} /> Quay lại</Link></VocabularySubHeader>
      <div className="av-card"><VocabularyLoadState loading={loading} error={error} onRetry={reload} /></div>
    </> : <IdiomForm key={key} initial={data.idiom} id={id} idiomId={idiomId} title={title} listUrl={listUrl} returnTo={returnTo} />}
  </section>;
}
