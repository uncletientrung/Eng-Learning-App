import Toast from "../../../components/ui/Toast";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import { pageHeaderClass } from "../../../components/admin/adminUtils";
import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import GrammarTable from "./GrammarTable";
import { getLessons, getTopics, useGrammarData } from "./grammarData";
import useGrammarActions from "./useGrammarActions";

export default function AdminGrammarPage() {
  const location = useLocation();
  const { data, error, setError, reload } = useGrammarData();
  const actions = useGrammarActions({ data, setError, reload, initialNotice: location.state?.notice });
  const groups = (data?.categories ?? []).filter((category) => category.parentId == null);

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Grammar" }]} />
      <div className={pageHeaderClass}>
        <div><AdminPageTitle title="Quản lý Grammar" /></div>
        <Link className="admin-list-create" to="/admin/grammar/create"><Plus size={16} />Thêm nhóm</Link>
      </div>
      <Toast message={actions.notice} onClose={() => actions.setNotice("")} />
      <AdminErrorBox message={error} onRetry={reload} />
      {!data ? !error && <div className="admin-list-empty admin-detail-card" role="status">Đang tải nội dung Grammar...</div> : (
        <GrammarTable
          rows={groups.map((group) => {
            const topics = getTopics(data, group.id);
            return {
              id: group.id, name: group.name, displayOrder: group.displayOrder, isActive: group.isActive, item: group,
              count: topics.length,
              children: topics.flatMap((topic) => [topic.name, ...getLessons(data, topic.id).map((lesson) => lesson.title)]),
              viewUrl: `/admin/grammar/${group.id}`, editUrl: `/admin/grammar/${group.id}/edit`,
            };
          })}
          nameLabel="Tên nhóm" countLabel="Số chủ đề" countUnit="chủ đề"
          searchLabel="Tìm nhóm, chủ đề hoặc bài học"
          emptyText="Chưa có nhóm nào. Bấm “Thêm nhóm” để bắt đầu."
          busyId={actions.busyId}
          onToggle={actions.toggleCategory}
          onRemove={async (group) => { if (await actions.removeCategory(group)) reload(); }}
        />
      )}
    </div>
  );
}
