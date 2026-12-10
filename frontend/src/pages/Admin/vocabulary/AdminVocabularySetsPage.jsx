import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useCallback, useState } from "react";
import { ArrowUpRight, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { deleteAdminVocabularySet, getAdminVocabularySets, updateAdminVocabularySetStatus } from "../../../services/adminApi";
import { useAdminVocabularyData, useAdminVocabularyQuery } from "./useAdminVocabulary";
import { VocabularyDeleteDialog, VocabularyEmpty, VocabularyLoadState, VocabularyNotice, VocabularyPageHeader, VocabularyPagination, VocabularySearch, VocabularySortHeader, VocabularyStatusFilter, VocabularyVisibilityButton } from "./AdminVocabularyUi";

export default function AdminVocabularySetsPage() {
  const { page, pageSize, search, isActive, sortBy, sortDirection, sort, update } = useAdminVocabularyQuery();
  const location = useLocation();
  const listUrl = location.pathname + location.search;
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [actionError, setActionError] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const load = useCallback((signal) => getAdminVocabularySets({ page, pageSize, search, isActive, sortBy, sortDirection }, signal), [page, pageSize, search, isActive, sortBy, sortDirection]);
  const { data, loading, refreshing, error, reload } = useAdminVocabularyData(load, JSON.stringify([page, pageSize, search, isActive, sortBy, sortDirection]), "sets");
  const sorting = { sortBy, sortDirection, onSort: sort };
  const changeStatus = async (set) => {
    setPendingId(set.id);
    setActionError("");
    setNotice("");
    try {
      await updateAdminVocabularySetStatus(set.id, !set.isActive);
      setNotice(`Đã ${set.isActive ? "ẩn" : "hiện"} bộ từ “${set.name}”.`);
      reload();
    } catch (failure) { setActionError(failure.message); }
    finally { setPendingId(null); }
  };
  const remove = async () => {
    await deleteAdminVocabularySet(deleting.id);
    setDeleting(null);
    setNotice("Đã xóa bộ từ vựng.");
    reload();
  };
  return <section className="av-page">
    <VocabularyPageHeader title="Quản lý Vocabulary" >
      <Link className="av-button av-primary" to="/admin/vocabulary/create" state={{ listUrl }}><Plus size={17} />Thêm bộ từ</Link>
    </VocabularyPageHeader>
    <VocabularyNotice message={notice} onClose={() => setNotice("")} />
    <VocabularyNotice message={actionError} error onClose={() => setActionError("")} />
    <div className="av-table-toolbar">
        <VocabularySearch key={search} value={search} placeholder="Tìm tên hoặc mô tả bộ từ" onSearch={(value) => update({ search: value, page: 1 })} />
        <VocabularyStatusFilter value={isActive} onChange={(value) => update({ isActive: value, page: 1 })} />
        {(search || isActive) && <button type="button" className="av-reset" onClick={() => update({ search: "", isActive: "", page: 1 })}>Đặt lại bộ lọc</button>}
      </div>
    <div className="av-card">

      <VocabularyLoadState loading={loading} error={error} onRetry={reload} />
      {data && <>
        <div className="av-table-scroll" aria-busy={refreshing}><table className="admin-data-table admin-table-vocabulary av-table av-sets-table">
                <colgroup>
                  <col style={{ width: "4%" }} />
                  <col style={{ width: "5%" }} />
                  <col style={{ width: "29%" }} />
                  <col style={{ width: "23%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "30%" }} />
                </colgroup>
          <thead><tr><th scope="col">STT</th>
            <VocabularySortHeader column="id" {...sorting}>ID</VocabularySortHeader>
            <VocabularySortHeader column="name" {...sorting}>Tên bộ từ</VocabularySortHeader>
            <VocabularySortHeader column="description" {...sorting}>Mô tả</VocabularySortHeader>
            <VocabularySortHeader column="wordCount" {...sorting}>Số từ</VocabularySortHeader>
            <th scope="col">Thao tác</th></tr></thead>
          <tbody>{data.items.map((set, index) => <tr key={set.id}>
            <td className="av-muted">{(data.page - 1) * data.pageSize + index + 1}</td><td>#{set.id}</td>
            <td><Link className="av-text-link av-name" to={`/admin/vocabulary/${set.id}`} state={{ listUrl }}>{set.name}</Link>
              {!set.isActive && <span className="av-hidden-label">Đã ẩn</span>}</td>
            <td><span className="av-description">{set.description || <span className="av-muted">Chưa có mô tả</span>}</span></td>
            <td><span className="admin-badge av-tag">{set.wordCount} từ</span></td>
            <td><AdminRowActions>
              <Link
                className="
                  inline-flex min-h-[39px] shrink-0 cursor-pointer items-center justify-center
                  gap-[7px] rounded-[10px] border border-[#4f7cf7] bg-[#4f7cf7]
                  px-2 py-[5px] text-[10px] font-extrabold text-white no-underline
                  whitespace-nowrap shadow-[0_3px_8px_#315fc52e]
                  hover:translate-y-[-1px] hover:border-[#3d68d8]
                  hover:bg-[#3d68d8] hover:shadow-[0_5px_12px_#315fc545]
                  focus-visible:outline-2 focus-visible:outline-offset-2
                  focus-visible:outline-[#4f7cf7]
                "
                to={`/admin/vocabulary/${set.id}`}
                state={{ listUrl }}
              >
                Xem chi tiết
                <ArrowUpRight size={14} />
              </Link>
              <Link className="av-icon-button" to={`/admin/vocabulary/${set.id}/edit`} state={{ listUrl }} title="Chỉnh sửa" aria-label={`Chỉnh sửa ${set.name}`}><Pencil size={15} /></Link>
              <VocabularyVisibilityButton isActive={set.isActive} name={`bộ từ ${set.name}`} pending={pendingId === set.id} disabled={refreshing || pendingId !== null} onClick={() => changeStatus(set)} />
              <button type="button" className="av-icon-button av-delete" title="Xóa bộ từ" aria-label={`Xóa ${set.name}`} disabled={refreshing || pendingId !== null} onClick={() => setDeleting(set)}><Trash2 size={15} /></button>
            </AdminRowActions></td>
          </tr>)}</tbody>
        </table></div>
        {!data.items.length && <VocabularyEmpty filtered={!!(search || isActive)}>Thêm bộ từ đầu tiên để bắt đầu quản lý Vocabulary.</VocabularyEmpty>}
        <VocabularyPagination {...data} disabled={refreshing} onChange={(nextPage, nextSize) => update({ page: nextPage, pageSize: nextSize })} />
      </>}
    </div>
    {deleting && <VocabularyDeleteDialog item={{ type: "bộ từ", name: deleting.name, description: `Toàn bộ ${deleting.wordCount} từ trong bộ cũng sẽ bị xóa. Bộ từ đã có tiến độ học sẽ không thể xóa.` }} onCancel={() => setDeleting(null)} onDelete={remove} />}
  </section>;
}
