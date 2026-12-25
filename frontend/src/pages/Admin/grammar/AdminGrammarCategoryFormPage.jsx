import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { fieldLabelClass, pageHeaderClass } from "../../../components/admin/adminUtils";
import { useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createAdminGrammarCategory, updateAdminGrammarCategory } from "../../../services/adminApi";
import { categoryTrail, findCategory, nextOrder, refreshGrammarCache, useGrammarData } from "./grammarData";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";

// Thêm hoặc sửa nhóm (không có parentId) và chủ đề (thuộc một nhóm).
export default function AdminGrammarCategoryFormPage() {
  const { categoryId } = useParams();
  const [searchParams] = useSearchParams();
  const { data, error, reload } = useGrammarData({ fresh: true });
  const category = findCategory(data, categoryId);
  const parentId = categoryId ? category?.parentId ?? null : Number(searchParams.get("parentId")) || null;
  const missing = data && ((categoryId && !category) || (parentId && !findCategory(data, parentId)));
  const noun = parentId ? "chủ đề" : "nhóm";
  const backId = categoryId || parentId;
  const backUrl = listUrl(backId ? `/admin/grammar/${backId}` : "/admin/grammar");

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Grammar", to: "/admin/grammar" }, ...(backId ? categoryTrail(data, backId) : []), { label: categoryId ? "Chỉnh sửa" : `Thêm ${noun}` }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={`${categoryId ? "Chỉnh sửa" : "Thêm"} ${noun}`} /></div>
        <Link className="admin-button" to={backUrl}><ArrowLeft size={15} /> {categoryId ? `Chi tiết ${noun}` : "Danh sách"}</Link>
      </div>
      <AdminErrorBox message={error || (missing ? "Không tìm thấy nhóm hoặc chủ đề Grammar." : "")} onRetry={reload} />
      {data && !missing
        ? <CategoryForm key={`${categoryId}:${parentId}`} category={category} parentId={parentId} noun={noun} backUrl={backUrl}
          defaultOrder={nextOrder(data.categories.filter((item) => item.parentId === parentId))} />
        : !error && !missing && <div className="admin-list-empty admin-detail-card" role="status">Đang tải dữ liệu {noun}...</div>}
    </div>
  );
}

function CategoryForm({ category, parentId, noun, backUrl, defaultOrder }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: category?.name ?? "",
    description: category?.description ?? "",
    displayOrder: String(category?.displayOrder ?? defaultOrder),
    isActive: String(category?.isActive ?? true),
  });
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError(`Vui lòng nhập tên ${noun}.`);
      return;
    }
    setSaving(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      displayOrder: Number(form.displayOrder),
      isActive: form.isActive === "true",
    };
    try {
      const created = category
        ? await updateAdminGrammarCategory(category.id, payload)
        : await createAdminGrammarCategory({ ...payload, parentId });
      await refreshGrammarCache();
      navigate(`/admin/grammar/${category?.id ?? created.id}`, {
        replace: true,
        state: { notice: `${category ? "Đã cập nhật" : "Đã tạo"} ${noun}.` },
      });
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };

  return (
    <>
      <AdminErrorBox message={error} />
      <form className="admin-detail-card" onSubmit={submit} onInput={markDirty}>
        <div className="grid grid-cols-2 gap-[14px] max-[760px]:grid-cols-1">
          <label className={`${fieldLabelClass} col-span-full`}>Tên {noun} *
            <input className="admin-field" name="name" value={form.name} maxLength={255} required onChange={updateField} />
          </label>
          <label className={`${fieldLabelClass} col-span-full`}>Mô tả (không bắt buộc)
            <textarea className="admin-field min-h-28 resize-y" name="description" value={form.description} maxLength={1000} onChange={updateField} />
          </label>
          <label className={fieldLabelClass}>Thứ tự hiển thị *
            <input className="admin-field" name="displayOrder" type="number" min="0" step="1" required value={form.displayOrder} onChange={updateField} />
          </label>
          <label className={fieldLabelClass}>Trạng thái
            <select className="admin-field" name="isActive" value={form.isActive} onChange={updateField}>
              <option value="true">Đang hiển thị</option>
              <option value="false">Đã ẩn</option>
            </select>
          </label>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Link className="admin-button" to={backUrl}>Hủy</Link>
          <button type="submit" className="admin-button is-primary" disabled={saving}><Save size={15} /> {saving ? "Đang lưu..." : category ? "Lưu thay đổi" : `Tạo ${noun}`}</button>
        </div>
      </form>
    </>
  );
}
