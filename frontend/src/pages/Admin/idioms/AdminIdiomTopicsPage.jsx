import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useCallback, useState } from "react";
import { ArrowUpRight, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { deleteAdminIdiomTopic, getAdminIdiomTopics, updateAdminIdiomTopicStatus } from "../../../services/adminApi";
import { useAdminVocabularyData, useAdminVocabularyQuery } from "../vocabulary/useAdminVocabulary";
import { VocabularyDeleteDialog, VocabularyEmpty, VocabularyLoadState, VocabularyNotice, VocabularyPageHeader, VocabularyPagination, VocabularySearch, VocabularySortHeader, VocabularyStatusFilter, VocabularyVisibilityButton } from "../vocabulary/AdminVocabularyUi";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";

export default function AdminIdiomTopicsPage() {
  const { page, pageSize, search, isActive, sortBy, sortDirection, sort, update } = useAdminVocabularyQuery("idiomTopics");
  const location = useLocation();
  const listUrl = location.pathname + location.search;
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [actionError, setActionError] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const load = useCallback((signal) => getAdminIdiomTopics({ page, pageSize, search, isActive, sortBy, sortDirection }, signal), [page, pageSize, search, isActive, sortBy, sortDirection]);
  const { data, loading, refreshing, error, reload } = useAdminVocabularyData(load, JSON.stringify([page, pageSize, search, isActive, sortBy, sortDirection]), "idiom-topics");
  const sorting = { sortBy, sortDirection, onSort: sort };
  const changeStatus = async (topic) => {
    setPendingId(topic.id);
    setActionError("");
    setNotice("");
    try {
      await updateAdminIdiomTopicStatus(topic.id, !topic.isActive);
      setNotice(`Đã ${topic.isActive ? "ẩn" : "hiện"} chủ đề “${topic.name}”.`);
      reload();
    } catch (failure) { setActionError(failure.message); }
    finally { setPendingId(null); }
  };
  const remove = async () => {
    await deleteAdminIdiomTopic(deleting.id);
    setDeleting(null);
    setNotice("Đã xóa chủ đề thành ngữ.");
    reload();
  };
  return <section className="av-page">
    <AdminBreadcrumb items={[{ label: "Chủ đề thành ngữ" }]} />
    <VocabularyPageHeader title="Quản lý Idioms">
      <Link className="av-button av-primary" to="/admin/idioms/create" state={{ listUrl }}><Plus size={17} />Thêm chủ đề</Link>
    </VocabularyPageHeader>
    <VocabularyNotice message={notice} onClose={() => setNotice("")} />
    <VocabularyNotice message={actionError} error onClose={() => setActionError("")} />
    <div className="av-table-toolbar">
        <VocabularySearch key={search} value={search} placeholder="Tìm tên hoặc mô tả chủ đề" onSearch={(value) => update({ search: value, page: 1 })} />
        <VocabularyStatusFilter value={isActive} onChange={(value) => update({ isActive: value, page: 1 })} />
        {(search || isActive) && <button type="button" className="av-reset" onClick={() => update({ search: "", isActive: "", page: 1 })}>Đặt lại bộ lọc</button>}
      </div>
    <div className="av-card">

      <VocabularyLoadState loading={loading} error={error} onRetry={reload} />
      {data && <>
        <div className="av-table-scroll" aria-busy={refreshing}><table className="admin-data-table admin-table-idioms av-table av-sets-table">
                <colgroup>
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "25%" }} />
                  <col style={{ width: "29%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "28%" }} />
                </colgroup>
          <thead><tr>
            <VocabularySortHeader column="id" {...sorting}>ID</VocabularySortHeader>
            <VocabularySortHeader column="name" {...sorting}>Tên chủ đề</VocabularySortHeader>
            <VocabularySortHeader column="description" {...sorting}>Mô tả</VocabularySortHeader>
            <VocabularySortHeader column="idiomCount" {...sorting}>Số thành ngữ</VocabularySortHeader>
            <th scope="col">Thao tác</th></tr></thead>
          <tbody>{data.items.map((topic) => <tr key={topic.id}>
            <td className="admin-list-id">#{topic.id}</td>
            <td><Link className="av-text-link av-name" to={`/admin/idioms/${topic.id}`} state={{ listUrl }}>{topic.name}</Link>
              {!topic.isActive && <span className="av-hidden-label">Đã ẩn</span>}</td>
            <td><span className="av-description">{topic.description || <span className="av-muted">Chưa có mô tả</span>}</span></td>
            <td><span className="admin-badge av-tag">{topic.idiomCount} thành ngữ</span></td>
            <td><AdminRowActions>
              <Link
                to={`/admin/idioms/${topic.id}`}
                state={{ listUrl }}
              >
                Xem chi tiết
                <ArrowUpRight size={14} />
              </Link>
              <Link to={`/admin/idioms/${topic.id}/edit`} state={{ listUrl }} title="Chỉnh sửa" aria-label={`Chỉnh sửa ${topic.name}`}><Pencil size={15} /></Link>
              <VocabularyVisibilityButton isActive={topic.isActive} name={`chủ đề ${topic.name}`} pending={pendingId === topic.id} disabled={refreshing || pendingId !== null} onClick={() => changeStatus(topic)} />
              <button type="button" title="Xóa chủ đề" aria-label={`Xóa ${topic.name}`} disabled={refreshing || pendingId !== null} onClick={() => setDeleting(topic)}><Trash2 size={15} /></button>
            </AdminRowActions></td>
          </tr>)}</tbody>
        </table></div>
        {!data.items.length && <VocabularyEmpty filtered={!!(search || isActive)}>Thêm chủ đề đầu tiên để bắt đầu quản lý Idioms.</VocabularyEmpty>}
        <VocabularyPagination {...data} disabled={refreshing} onChange={(nextPage, nextSize) => update({ page: nextPage, pageSize: nextSize })} />
      </>}
    </div>
    {deleting && <VocabularyDeleteDialog item={{ type: "chủ đề", name: deleting.name, description: `Toàn bộ ${deleting.idiomCount} thành ngữ trong chủ đề cũng sẽ bị xóa. Chủ đề sẽ không còn hiển thị với quản trị viên và học viên.` }} onCancel={() => setDeleting(null)} onDelete={remove} />}
  </section>;
}
