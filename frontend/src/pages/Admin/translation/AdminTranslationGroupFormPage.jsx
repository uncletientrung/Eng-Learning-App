import { useEffect, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { createAdminTranslationParent, getAdminTranslationParents, updateAdminTranslationParent } from "../../../services/adminApi";
import ErrorBox from "../../../components/admin/AdminErrorBox";
import { StatusOptions, TranslationBreadcrumb } from "./TranslationUi";
import { fieldLabelClass, pageHeaderClass } from "./translationUtils";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";

export default function AdminTranslationGroupFormPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(groupId);
  const [form, setForm] = useState(null);
  const [groupTitle, setGroupTitle] = useState("");
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const backUrl = listUrl(editing ? `/admin/translation/${groupId}` : "/admin/translation");

  useEffect(() => {
    let active = true;
    getAdminTranslationParents()
      .then((groups) => {
        if (!active) return;
        if (!editing) {
          setForm({ title: "", level: null, displayOrder: String(groups.length + 1), status: "DRAFT" });
          return;
        }
        const group = groups.find((item) => String(item.id) === groupId);
        if (!group) throw new Error("Không tìm thấy nhóm bài dịch.");
        setGroupTitle(group.title);
        // Cấp độ không hiện trên form, chỉ gửi lại để không mất giá trị cũ.
        setForm({ title: group.title, level: group.level, displayOrder: String(group.displayOrder), status: group.status });
      })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [editing, groupId, refreshVersion]);

  const retryLoad = () => {
    setError("");
    setRefreshVersion((version) => version + 1);
  };
  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Vui lòng nhập tên nhóm bài dịch.");
      return;
    }
    setSaving(true);
    setError("");
    const payload = {
      title: form.title.trim(),
      level: form.level,
      displayOrder: Number(form.displayOrder),
      status: form.status,
    };
    try {
      const saved = editing ? await updateAdminTranslationParent(groupId, payload) : await createAdminTranslationParent(payload);
      navigate(`/admin/translation/${saved.id}`, {
        replace: true,
        state: { notice: editing ? "Đã cập nhật nhóm bài dịch." : "Đã tạo nhóm bài dịch." },
      });
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };

  return (
    <div>
      <TranslationBreadcrumb groupId={groupId} groupTitle={groupTitle} current={editing ? "Chỉnh sửa" : "Thêm nhóm"} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={editing ? "Chỉnh sửa nhóm bài dịch" : "Thêm nhóm bài dịch"} /></div>
        <Link className="admin-button" to={backUrl}><ArrowLeft size={15} /> {editing ? "Chi tiết nhóm" : "Danh sách"}</Link>
      </div>
      <ErrorBox message={error} onRetry={form ? undefined : retryLoad} />
      {!form ? !error && <div className="admin-list-empty admin-detail-card" role="status">Đang tải dữ liệu nhóm...</div> : (
        <form className="admin-detail-card" onSubmit={submit} onInput={markDirty}>
          <div className="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
            <label className={`${fieldLabelClass} col-span-full`}>Tên nhóm *
              <input className="admin-field" name="title" value={form.title} maxLength={255} required onChange={updateField} />
            </label>
            <label className={fieldLabelClass}>Thứ tự hiển thị
              <input className="admin-field" name="displayOrder" type="number" min="0" value={form.displayOrder} onChange={updateField} />
            </label>
            <label className={fieldLabelClass}>Trạng thái
              <select className="admin-field" name="status" value={form.status} onChange={updateField}><StatusOptions /></select>
            </label>
          </div>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Link className="admin-button" to={backUrl}>Hủy</Link>
            <button type="submit" className="admin-button is-primary" disabled={saving}><Save size={15} /> {saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Tạo nhóm"}</button>
          </div>
        </form>
      )}
    </div>
  );
}
