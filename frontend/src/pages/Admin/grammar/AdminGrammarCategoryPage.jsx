import Toast from "../../../components/ui/Toast";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { pageHeaderClass } from "../../../components/admin/adminUtils";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import GrammarTable from "./GrammarTable";
import { categoryTrail, findCategory, getLessons, getTopics, refreshGrammarCache, useGrammarData } from "./grammarData";
import useGrammarActions from "./useGrammarActions";
import { listUrl } from "../../../components/admin/useUrlState";

// Nhóm và chủ đề cùng là danh mục: nhóm liệt kê chủ đề, chủ đề liệt kê bài học.
export default function AdminGrammarCategoryPage() {
  const { categoryId } = useParams();
  return <CategoryDetail key={categoryId} categoryId={categoryId} />;
}

function CategoryDetail({ categoryId }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { data, error, setError, reload } = useGrammarData();
  const actions = useGrammarActions({ data, setError, reload, initialNotice: location.state?.notice });
  const category = findCategory(data, categoryId);
  const isGroup = category?.parentId == null;
  const backUrl = listUrl(isGroup ? "/admin/grammar" : `/admin/grammar/${category.parentId}`);
  const breadcrumb = <AdminBreadcrumb items={[{ label: "Grammar", to: "/admin/grammar" }, ...(category ? categoryTrail(data, category.id) : [{ label: "" }])]} />;

  if (!category) return (
    <div>
      {breadcrumb}
      {error || data
        ? <AdminErrorBox message={error || "Không tìm thấy nhóm hoặc chủ đề Grammar."} onRetry={reload}><Link className="admin-button" to={listUrl("/admin/grammar")}><ArrowLeft size={15} /> Danh sách</Link></AdminErrorBox>
        : <div className="admin-list-empty admin-detail-card" role="status">Đang tải nội dung Grammar...</div>}
    </div>
  );

  const removeCategory = async () => {
    if (!await actions.removeCategory(category)) return;
    await refreshGrammarCache();
    navigate(backUrl, { replace: true, state: { notice: isGroup ? "Đã xóa nhóm." : "Đã xóa chủ đề." } });
  };

  return (
    <div>
      {breadcrumb}
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title={category.name} /></div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link className="admin-button" to={backUrl}><ArrowLeft size={15} /> Danh sách</Link>
          <Link className="admin-button is-primary" to={`/admin/grammar/${category.id}/edit`}><Pencil size={15} /> Chỉnh sửa</Link>
          <button type="button" className="admin-button is-danger" disabled={actions.busyId !== null} onClick={removeCategory}><Trash2 size={15} /> Xóa</button>
          <Link className="admin-list-create" to={isGroup ? `/admin/grammar/create?parentId=${category.id}` : `/admin/grammar/lessons/new?categoryId=${category.id}`}>
            <Plus size={16} />{isGroup ? "Thêm chủ đề" : "Thêm bài học"}
          </Link>
        </div>
      </div>
      <Toast message={actions.notice} onClose={() => actions.setNotice("")} />
      <AdminErrorBox message={error} onRetry={reload} />

      <h2 className="admin-section-title">{isGroup ? "Danh sách chủ đề" : "Danh sách bài học"}</h2>
      {isGroup ? (
        <GrammarTable
          rows={getTopics(data, category.id).map((topic) => {
            const lessons = getLessons(data, topic.id);
            return {
              id: topic.id, name: topic.name, displayOrder: topic.displayOrder, isActive: topic.isActive, item: topic,
              count: lessons.length, children: lessons.map((lesson) => lesson.title),
              viewUrl: `/admin/grammar/${topic.id}`, editUrl: `/admin/grammar/${topic.id}/edit`,
            };
          })}
          nameLabel="Tên chủ đề" countLabel="Số bài" countUnit="bài"
          searchLabel="Tìm chủ đề hoặc bài học"
          emptyText="Nhóm này chưa có chủ đề. Bấm “Thêm chủ đề” để bắt đầu."
          busyId={actions.busyId}
          onToggle={actions.toggleCategory}
          onRemove={async (topic) => { if (await actions.removeCategory(topic)) reload(); }}
        />
      ) : (
        <GrammarTable
          rows={getLessons(data, category.id).map((lesson) => ({
            id: lesson.id, name: lesson.title, displayOrder: lesson.displayOrder, isActive: lesson.isActive, item: lesson,
            editUrl: `/admin/grammar/lessons/${lesson.id}`,
          }))}
          nameLabel="Tên bài học"
          searchLabel="Tìm tên bài học"
          emptyText="Chủ đề này chưa có bài học. Bấm “Thêm bài học” để bắt đầu."
          busyId={actions.busyId}
          onToggle={actions.toggleLesson}
          onRemove={async (lesson) => { if (await actions.removeLesson(lesson)) reload(); }}
        />
      )}
    </div>
  );
}
