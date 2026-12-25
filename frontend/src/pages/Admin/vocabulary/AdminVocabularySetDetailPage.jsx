import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useCallback, useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { deleteAdminVocabularySet, deleteAdminVocabularyWord, getAdminVocabularySet, getAdminVocabularyWords, updateAdminVocabularySetStatus, updateAdminVocabularyWordStatus } from "../../../services/adminApi";
import { partOfSpeechLabel, useAdminVocabularyData, useAdminVocabularyQuery, vocabularyReturnTo } from "./useAdminVocabulary";
import { VocabularyDeleteDialog, VocabularyEmpty, VocabularyLoadState, VocabularyNotice, VocabularyOverview, VocabularySubHeader, VocabularyPagination, VocabularySearch, VocabularySortHeader, VocabularyStatusFilter, VocabularyVisibilityButton } from "./AdminVocabularyUi";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";

export default function AdminVocabularySetDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const listUrl = vocabularyReturnTo(location.state?.listUrl);
  const returnTo = location.pathname + location.search;
  const routeState = { listUrl, returnTo };
  const { page, pageSize, search, partOfSpeech, isActive, sortBy, sortDirection, sort, update } = useAdminVocabularyQuery("words");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [actionError, setActionError] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deletingSet, setDeletingSet] = useState(false);
  const loadSet = useCallback(() => getAdminVocabularySet(id), [id]);
  const { data: set, loading: loadingSet, error: setError, refreshing: refreshingSet, reload: reloadSet } = useAdminVocabularyData(loadSet, id);
  const loadWords = useCallback((signal) => getAdminVocabularyWords(id, { page, pageSize, search, partOfSpeech, isActive, sortBy, sortDirection }, signal), [id, page, pageSize, search, partOfSpeech, isActive, sortBy, sortDirection]);
  const { data: result, loading: loadingWords, error: wordsError, refreshing: refreshingWords, reload: reloadWords } = useAdminVocabularyData(loadWords, JSON.stringify([id, page, pageSize, search, partOfSpeech, isActive, sortBy, sortDirection]), id);
  const data = set && result ? { set, ...result } : null;
  const loading = loadingSet || loadingWords;
  const refreshing = refreshingSet || refreshingWords;
  const error = setError || wordsError;
  const reload = () => { reloadSet(); reloadWords(); };
  const sorting = { sortBy, sortDirection, onSort: sort };
  const changeStatus = async (item, isSet = false) => {
    setPendingId(isSet ? "set" : item.id);
    setActionError("");
    setNotice("");
    try {
      if (isSet) await updateAdminVocabularySetStatus(id, !item.isActive);
      else await updateAdminVocabularyWordStatus(id, item.id, !item.isActive);
      setNotice(`Đã ${item.isActive ? "ẩn" : "hiện"} ${isSet ? "bộ từ" : "từ"} “${isSet ? item.name : item.word}”.`);
      reload();
    } catch (failure) { setActionError(failure.message); }
    finally { setPendingId(null); }
  };
  const remove = async () => {
    await deleteAdminVocabularyWord(id, deleting.id);
    setDeleting(null);
    setNotice("Đã xóa từ vựng.");
    reload();
  };
  const removeSet = async () => {
    await deleteAdminVocabularySet(id);
    navigate(listUrl, { replace: true, state: { notice: "Đã xóa bộ từ vựng." } });
  };
  return <section className="av-page">
    <AdminBreadcrumb items={[{ label: "Bộ từ vựng", to: listUrl }, { label: set?.name }]} />
    <VocabularySubHeader title={data?.set.name || "Chi tiết bộ từ vựng"}>
      {!data && <Link className="admin-button" to={listUrl}><ArrowLeft size={15} /> Danh sách</Link>}
    </VocabularySubHeader>
    <VocabularyNotice message={notice} onClose={() => setNotice("")} />
    <VocabularyNotice message={actionError} error onClose={() => setActionError("")} />
    {!data ? <div className="av-card"><VocabularyLoadState loading={loading} error={error} onRetry={reload} /></div> : <>
      <VocabularyOverview item={data.set} label="bộ từ" disabled={refreshing || pendingId !== null} onToggleStatus={() => changeStatus(data.set, true)} />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <h2 id="av-word-list-heading" className="admin-section-title m-0!">Danh sách từ vựng</h2>
        <div className="flex flex-wrap items-center gap-2 [&_.admin-button]:min-h-[54px]! max-[767px]:[&_.admin-button]:min-h-[46px]!">
          <Link className="admin-button" to={listUrl}><ArrowLeft size={15} /> Danh sách</Link>
          <Link className="admin-button is-primary" to={`/admin/vocabulary/${id}/edit`} state={routeState}><Pencil size={15} /> Chỉnh sửa</Link>
          <button type="button" className="admin-button is-danger" disabled={refreshing || pendingId !== null} onClick={() => setDeletingSet(true)}><Trash2 size={15} /> Xóa</button>
          <Link className="admin-list-create" to={`/admin/vocabulary/${id}/words/create`} state={routeState}><Plus size={20} /> Thêm từ vựng</Link>
        </div>
      </div>
      <div className="av-table-toolbar">
          <VocabularySearch key={search} value={search} placeholder="Tìm từ vựng, nghĩa hoặc ví dụ" onSearch={(value) => update({ search: value, page: 1 })} />
          <select className="av-filter" aria-label="Lọc từ loại" value={partOfSpeech} onChange={(event) => update({ partOfSpeech: event.target.value, page: 1 })}>
            <option value="">Tất cả từ loại</option>
            {partOfSpeech && !data.partOfSpeechOptions.includes(partOfSpeech) && <option value={partOfSpeech}>{partOfSpeechLabel(partOfSpeech)}</option>}
            {data.partOfSpeechOptions.map((part) => <option key={part} value={part}>{partOfSpeechLabel(part)}</option>)}
          </select>
          <VocabularyStatusFilter value={isActive} onChange={(value) => update({ isActive: value, page: 1 })} />
          {(search || partOfSpeech || isActive) && <button type="button" className="av-reset" onClick={() => update({ search: "", partOfSpeech: "", isActive: "", page: 1 })}>Đặt lại bộ lọc</button>}
        </div>
    <div className="av-card">
        <VocabularyLoadState error={error} onRetry={reload} />

        <div className="av-table-scroll" aria-busy={refreshing}><table className="admin-data-table admin-table-vocabulary-words av-table av-words-table" aria-labelledby="av-word-list-heading">
                <colgroup>
                  <col style={{ width: "18%" }} />
                  <col style={{ width: "15%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "21%" }} />
                  <col style={{ width: "20%" }} />
                  <col style={{ width: "13%" }} />
                </colgroup>
          <thead><tr>
            <VocabularySortHeader column="word" {...sorting}>Từ vựng</VocabularySortHeader>
            <VocabularySortHeader column="phonetic" {...sorting}>Phiên âm</VocabularySortHeader>
            <th scope="col">Từ loại</th>
            <VocabularySortHeader column="meaning" {...sorting}>Nghĩa</VocabularySortHeader>
            <VocabularySortHeader column="example" {...sorting}>Ví dụ</VocabularySortHeader>
            <th scope="col">Thao tác</th></tr></thead>
          <tbody>{data.words.items.map((word) => <tr key={word.id}>
            <td><strong className="av-word">{word.word}</strong><small className="av-word-id">#{word.id}</small>
              {!word.isActive && <span className="av-hidden-label">Đã ẩn</span>}</td>
            <td><span className="av-phonetic">{word.phonetic || "—"}</span></td><td><span className="admin-badge av-tag av-pos">{partOfSpeechLabel(word.partOfSpeech)}</span></td>
            <td className="av-meaning">{word.meaning}</td><td className="av-example">{word.example || <span className="av-muted">Chưa có ví dụ</span>}</td>
            <td><AdminRowActions><Link to={`/admin/vocabulary/${id}/words/${word.id}/edit`} state={routeState} title="Chỉnh sửa từ" aria-label={`Chỉnh sửa ${word.word}`}><Pencil size={15} /></Link>
              <VocabularyVisibilityButton isActive={word.isActive} name={`từ ${word.word}`} pending={pendingId === word.id} disabled={refreshing || pendingId !== null} onClick={() => changeStatus(word)} />
              <button type="button" title="Xóa từ" aria-label={`Xóa ${word.word}`} disabled={refreshing || pendingId !== null} onClick={() => setDeleting(word)}><Trash2 size={15} /></button></AdminRowActions></td>
          </tr>)}</tbody>
        </table></div>
        {!data.words.items.length && <VocabularyEmpty filtered={!!(search || partOfSpeech || isActive)}>Bộ từ này chưa có từ vựng. Bấm “Thêm từ vựng” để thêm từ.</VocabularyEmpty>}
        <VocabularyPagination {...data.words} disabled={refreshing} onChange={(nextPage, nextSize) => update({ page: nextPage, pageSize: nextSize })} />
      </div>
    </>}
    {deletingSet && data && <VocabularyDeleteDialog item={{ type: "bộ từ", name: data.set.name, description: `Toàn bộ ${data.set.wordCount} từ trong bộ từ cũng sẽ bị xóa. Bộ từ sẽ không còn hiển thị với quản trị viên và học viên.` }} onCancel={() => setDeletingSet(false)} onDelete={removeSet} />}
    {deleting && <VocabularyDeleteDialog item={{ type: "từ vựng", name: deleting.word, description: "Từ này sẽ không còn hiển thị với quản trị viên và học viên." }} onCancel={() => setDeleting(null)} onDelete={remove} />}
  </section>;
}
