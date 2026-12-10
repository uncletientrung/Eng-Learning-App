import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useCallback, useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { deleteAdminVocabularyWord, getAdminVocabularySet, getAdminVocabularyWords, updateAdminVocabularySetStatus, updateAdminVocabularyWordStatus } from "../../../services/adminApi";
import { partOfSpeechLabel, useAdminVocabularyData, useAdminVocabularyQuery, vocabularyReturnTo } from "./useAdminVocabulary";
import { VocabularyDeleteDialog, VocabularyEmpty, VocabularyLoadState, VocabularyNotice, VocabularyPageHeader, VocabularyPagination, VocabularySearch, VocabularySortHeader, VocabularyStatusFilter, VocabularyVisibilityButton } from "./AdminVocabularyUi";

export default function AdminVocabularySetDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const listUrl = vocabularyReturnTo(location.state?.listUrl);
  const returnTo = location.pathname + location.search;
  const routeState = { listUrl, returnTo };
  const { page, pageSize, search, partOfSpeech, isActive, sortBy, sortDirection, sort, update } = useAdminVocabularyQuery("words");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [actionError, setActionError] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const [deleting, setDeleting] = useState(null);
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
  return <section className="av-page av-set-detail">
    <div className="av-back-row">
      <Link className="av-button" to={listUrl}><ArrowLeft size={16} />Danh sách bộ từ</Link>
    </div>
    <VocabularyPageHeader
      title={data?.set.name || "Chi tiết bộ từ vựng"}
      highlight={!data?.set?.name}
      titleActions={data && <>
        <span className="admin-badge av-tag av-set-count">{data.set.wordCount} từ</span>
        {!data.set.isActive && <span className="av-hidden-label">Đã ẩn</span>}
        <Link className="av-button av-secondary" to={`/admin/vocabulary/${id}/edit`} state={routeState}><Pencil size={16} />Sửa bộ từ</Link>
        <VocabularyVisibilityButton isActive={data.set.isActive} name={`bộ từ ${data.set.name}`} pending={pendingId === "set"} disabled={refreshing || pendingId !== null} onClick={() => changeStatus(data.set, true)} />
      </>}
      description={data?.set.description?.trim()}

    >
      {data && <Link className="av-button av-primary" to={`/admin/vocabulary/${id}/words/create`} state={routeState}><Plus size={17} />Thêm từ vựng</Link>}
    </VocabularyPageHeader>
    <VocabularyNotice message={notice} onClose={() => setNotice("")} />
    <VocabularyNotice message={actionError} error onClose={() => setActionError("")} />
    {!data ? <div className="av-card"><VocabularyLoadState loading={loading} error={error} onRetry={reload} /></div> : <>
      <div className="av-table-toolbar">
          <VocabularySearch key={search} value={search} placeholder="Tìm từ vựng, nghĩa hoặc ví dụ" onSearch={(value) => update({ search: value, page: 1 })} />
          <select className="av-filter" aria-label="Lọc từ loại" value={partOfSpeech} onChange={(event) => update({ partOfSpeech: event.target.value, page: 1 })}>
            <option value="">Tất cả từ loại</option>
            {partOfSpeech && !data.partOfSpeechOptions.includes(partOfSpeech) && <option value={partOfSpeech}>{partOfSpeechLabel(partOfSpeech)}</option>}
            {data.partOfSpeechOptions.map((part) => <option key={part} value={part}>{partOfSpeechLabel(part)}</option>)}
          </select>
          <VocabularyStatusFilter value={isActive} onChange={(value) => update({ isActive: value, page: 1 })} />
          {(search || partOfSpeech || isActive) && <button type="button" className="av-reset" onClick={() => update({ search: "", partOfSpeech: "", isActive: "", page: 1 })}>Đặt lại bộ lọc</button>}
          <span className="av-muted" id="av-word-list-heading">Danh sách từ vựng</span>
        </div>
    <div className="av-card">
        <VocabularyLoadState error={error} onRetry={reload} />

        <div className="av-table-scroll" aria-busy={refreshing}><table className="admin-data-table admin-table-vocabulary-words av-table av-words-table" aria-labelledby="av-word-list-heading">
                <colgroup>
                  <col style={{ width: "4%" }} />
                  <col style={{ width: "16%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "20%" }} />
                  <col style={{ width: "17%" }} />
                  <col style={{ width: "18%" }} />
                </colgroup>
          <thead><tr>
            <th scope="col">STT</th>
            <VocabularySortHeader column="word" {...sorting}>Từ vựng</VocabularySortHeader>
            <VocabularySortHeader column="phonetic" {...sorting}>Phiên âm</VocabularySortHeader>
            <th scope="col">Từ loại</th>
            <VocabularySortHeader column="meaning" {...sorting}>Nghĩa</VocabularySortHeader>
            <VocabularySortHeader column="example" {...sorting}>Ví dụ</VocabularySortHeader>
            <th scope="col">Thao tác</th></tr></thead>
          <tbody>{data.words.items.map((word, index) => <tr key={word.id}>
            <td className="av-muted">{(data.words.page - 1) * data.words.pageSize + index + 1}</td><td><strong className="av-word">{word.word}</strong><small className="av-word-id">#{word.id}</small>
              {!word.isActive && <span className="av-hidden-label">Đã ẩn</span>}</td>
            <td><span className="av-phonetic">{word.phonetic || "—"}</span></td><td><span className="admin-badge av-tag av-pos">{partOfSpeechLabel(word.partOfSpeech)}</span></td>
            <td className="av-meaning">{word.meaning}</td><td className="av-example">{word.example || <span className="av-muted">Chưa có ví dụ</span>}</td>
            <td><AdminRowActions><Link className="av-icon-button" to={`/admin/vocabulary/${id}/words/${word.id}/edit`} state={routeState} title="Chỉnh sửa từ" aria-label={`Chỉnh sửa ${word.word}`}><Pencil size={15} /></Link>
              <VocabularyVisibilityButton isActive={word.isActive} name={`từ ${word.word}`} pending={pendingId === word.id} disabled={refreshing || pendingId !== null} onClick={() => changeStatus(word)} />
              <button type="button" className="av-icon-button av-delete" title="Xóa từ" aria-label={`Xóa ${word.word}`} disabled={refreshing || pendingId !== null} onClick={() => setDeleting(word)}><Trash2 size={15} /></button></AdminRowActions></td>
          </tr>)}</tbody>
        </table></div>
        {!data.words.items.length && <VocabularyEmpty filtered={!!(search || partOfSpeech || isActive)}>Bộ từ này chưa có từ vựng. Bấm “Thêm từ vựng” để thêm từ.</VocabularyEmpty>}
        <VocabularyPagination {...data.words} disabled={refreshing} onChange={(nextPage, nextSize) => update({ page: nextPage, pageSize: nextSize })} />
      </div>
    </>}
    {deleting && <VocabularyDeleteDialog item={{ type: "từ vựng", name: deleting.word, description: "Từ đã có tiến độ học sẽ không thể xóa." }} onCancel={() => setDeleting(null)} onDelete={remove} />}
  </section>;
}
