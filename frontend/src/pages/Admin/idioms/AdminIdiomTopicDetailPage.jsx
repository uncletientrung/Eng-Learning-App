import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useCallback, useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAdminIdiomTopic, deleteAdminIdiom, getAdminIdiomTopic, getAdminIdioms, updateAdminIdiomStatus, updateAdminIdiomTopicStatus } from "../../../services/adminApi";
import { idiomsReturnTo, useAdminVocabularyData, useAdminVocabularyQuery } from "../vocabulary/useAdminVocabulary";
import { VocabularyDeleteDialog, VocabularyEmpty, VocabularyLoadState, VocabularyNotice, VocabularyOverview, VocabularySubHeader, VocabularyPagination, VocabularySearch, VocabularySortHeader, VocabularyStatusFilter, VocabularyVisibilityButton } from "../vocabulary/AdminVocabularyUi";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";

export default function AdminIdiomTopicDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const listUrl = idiomsReturnTo(location.state?.listUrl);
  const returnTo = location.pathname + location.search;
  const routeState = { listUrl, returnTo };
  const { page, pageSize, search, isActive, sortBy, sortDirection, sort, update } = useAdminVocabularyQuery("idioms");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [actionError, setActionError] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deletingTopic, setDeletingTopic] = useState(false);
  const loadTopic = useCallback(() => getAdminIdiomTopic(id), [id]);
  const { data: topic, loading: loadingTopic, error: topicError, refreshing: refreshingTopic, reload: reloadTopic } = useAdminVocabularyData(loadTopic, id);
  const loadIdioms = useCallback((signal) => getAdminIdioms(id, { page, pageSize, search, isActive, sortBy, sortDirection }, signal), [id, page, pageSize, search, isActive, sortBy, sortDirection]);
  const { data: idioms, loading: loadingIdioms, error: idiomsError, refreshing: refreshingIdioms, reload: reloadIdioms } = useAdminVocabularyData(loadIdioms, JSON.stringify([id, page, pageSize, search, isActive, sortBy, sortDirection]), id);
  const data = topic && idioms ? { topic, idioms } : null;
  const refreshing = refreshingTopic || refreshingIdioms;
  const error = topicError || idiomsError;
  const reload = () => { reloadTopic(); reloadIdioms(); };
  const sorting = { sortBy, sortDirection, onSort: sort };
  const changeStatus = async (item, isTopic = false) => {
    setPendingId(isTopic ? "topic" : item.id);
    setActionError("");
    setNotice("");
    try {
      if (isTopic) await updateAdminIdiomTopicStatus(id, !item.isActive);
      else await updateAdminIdiomStatus(id, item.id, !item.isActive);
      setNotice(`Đã ${item.isActive ? "ẩn" : "hiện"} ${isTopic ? "chủ đề" : "thành ngữ"} “${isTopic ? item.name : item.text}”.`);
      reload();
    } catch (failure) { setActionError(failure.message); }
    finally { setPendingId(null); }
  };
  const remove = async () => {
    await deleteAdminIdiom(id, deleting.id);
    setDeleting(null);
    setNotice("Đã xóa thành ngữ.");
    reload();
  };
  const removeTopic = async () => {
    await deleteAdminIdiomTopic(id);
    navigate(listUrl, { replace: true, state: { notice: "Đã xóa chủ đề thành ngữ." } });
  };
  return <section className="av-page">
    <AdminBreadcrumb items={[{ label: "Chủ đề thành ngữ", to: listUrl }, { label: topic?.name }]} />
    <VocabularySubHeader title={data?.topic.name || "Chi tiết chủ đề thành ngữ"}>
      {!data && <Link className="admin-button" to={listUrl}><ArrowLeft size={15} /> Danh sách</Link>}
    </VocabularySubHeader>
    <VocabularyNotice message={notice} onClose={() => setNotice("")} />
    <VocabularyNotice message={actionError} error onClose={() => setActionError("")} />
    {!data ? <div className="av-card"><VocabularyLoadState loading={loadingTopic || loadingIdioms} error={error} onRetry={reload} /></div> : <>
      <VocabularyOverview item={data.topic} label="chủ đề" disabled={refreshing || pendingId !== null} onToggleStatus={() => changeStatus(data.topic, true)} />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <h2 id="av-idiom-list-heading" className="admin-section-title m-0!">Danh sách thành ngữ</h2>
        <div className="flex flex-wrap items-center gap-2 [&_.admin-button]:min-h-[54px]! max-[767px]:[&_.admin-button]:min-h-[46px]!">
          <Link className="admin-button" to={listUrl}><ArrowLeft size={15} /> Danh sách</Link>
          <Link className="admin-button is-primary" to={`/admin/idioms/${id}/edit`} state={routeState}><Pencil size={15} /> Chỉnh sửa</Link>
          <button type="button" className="admin-button is-danger" disabled={refreshing || pendingId !== null} onClick={() => setDeletingTopic(true)}><Trash2 size={15} /> Xóa</button>
          <Link className="admin-list-create" to={`/admin/idioms/${id}/idioms/create`} state={routeState}><Plus size={20} /> Thêm thành ngữ</Link>
        </div>
      </div>
      <div className="av-table-toolbar">
        <VocabularySearch key={search} value={search} placeholder="Tìm thành ngữ, nghĩa hoặc ví dụ" onSearch={(value) => update({ search: value, page: 1 })} />
        <VocabularyStatusFilter value={isActive} onChange={(value) => update({ isActive: value, page: 1 })} />
        {(search || isActive) && <button type="button" className="av-reset" onClick={() => update({ search: "", isActive: "", page: 1 })}>Đặt lại bộ lọc</button>}
      </div>
      <div className="av-card">
        <VocabularyLoadState error={error} onRetry={reload} />
        <div className="av-table-scroll" aria-busy={refreshing}><table className="admin-data-table admin-table-idiom-list av-table av-words-table" aria-labelledby="av-idiom-list-heading">
          <colgroup>
            <col style={{ width: "20%" }} />
            <col style={{ width: "16%" }} />
            <col style={{ width: "26%" }} />
            <col style={{ width: "25%" }} />
            <col style={{ width: "13%" }} />
          </colgroup>
          <thead><tr>
            <VocabularySortHeader column="text" {...sorting}>Thành ngữ</VocabularySortHeader>
            <VocabularySortHeader column="phonetic" {...sorting}>Phiên âm</VocabularySortHeader>
            <VocabularySortHeader column="meaningVi" {...sorting}>Nghĩa</VocabularySortHeader>
            <VocabularySortHeader column="exampleEn" {...sorting}>Ví dụ</VocabularySortHeader>
            <th scope="col">Thao tác</th></tr></thead>
          <tbody>{data.idioms.items.map((idiom) => <tr key={idiom.id}>
            <td><strong className="av-word">{idiom.text}</strong><small className="av-word-id">#{idiom.id}</small>
              {!idiom.isActive && <span className="av-hidden-label">Đã ẩn</span>}</td>
            <td><span className="av-phonetic">{idiom.phonetic || "—"}</span></td>
            <td className="av-meaning">{idiom.meaningVi}<small className="av-second-line">{idiom.meaningEn}</small></td>
            <td className="av-example">{idiom.exampleEn || idiom.exampleVi ? <>{idiom.exampleEn}{idiom.exampleVi && <small className="av-second-line">{idiom.exampleVi}</small>}</> : <span className="av-muted">Chưa có ví dụ</span>}</td>
            <td><AdminRowActions><Link to={`/admin/idioms/${id}/idioms/${idiom.id}/edit`} state={routeState} title="Chỉnh sửa thành ngữ" aria-label={`Chỉnh sửa ${idiom.text}`}><Pencil size={15} /></Link>
              <VocabularyVisibilityButton isActive={idiom.isActive} name={`thành ngữ ${idiom.text}`} pending={pendingId === idiom.id} disabled={refreshing || pendingId !== null} onClick={() => changeStatus(idiom)} />
              <button type="button" title="Xóa thành ngữ" aria-label={`Xóa ${idiom.text}`} disabled={refreshing || pendingId !== null} onClick={() => setDeleting(idiom)}><Trash2 size={15} /></button></AdminRowActions></td>
          </tr>)}</tbody>
        </table></div>
        {!data.idioms.items.length && <VocabularyEmpty filtered={!!(search || isActive)}>Chủ đề này chưa có thành ngữ. Bấm “Thêm thành ngữ” để thêm.</VocabularyEmpty>}
        <VocabularyPagination {...data.idioms} disabled={refreshing} onChange={(nextPage, nextSize) => update({ page: nextPage, pageSize: nextSize })} />
      </div>
    </>}
    {deletingTopic && data && <VocabularyDeleteDialog item={{ type: "chủ đề", name: data.topic.name, description: `Toàn bộ ${data.topic.idiomCount} thành ngữ trong chủ đề cũng sẽ bị xóa. Chủ đề sẽ không còn hiển thị với quản trị viên và học viên.` }} onCancel={() => setDeletingTopic(false)} onDelete={removeTopic} />}
    {deleting && <VocabularyDeleteDialog item={{ type: "thành ngữ", name: deleting.text, description: "Thành ngữ này sẽ không còn hiển thị với quản trị viên và học viên." }} onCancel={() => setDeleting(null)} onDelete={remove} />}
  </section>;
}
