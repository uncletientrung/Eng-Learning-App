import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, LoaderCircle, RotateCcw, Save } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { createAdminVocabularyWord, getAdminVocabularySet, getAdminVocabularyWord, updateAdminVocabularyWord } from "../../../services/adminApi";
import { normalizePartOfSpeech, partOfSpeechLabel, partsOfSpeech, useAdminVocabularyData, vocabularyFieldClass, vocabularyReturnTo } from "./useAdminVocabulary";
import { VocabularyLoadState, VocabularyErrorBox, VocabularySubHeader } from "./AdminVocabularyUi";
import { DICTIONARY_DEBOUNCE_MS, getCachedDictionaryWord, lookupDictionaryWord } from "../../Vocabulary/dashboard/notebook/dictionaryApi";
import DefinitionCombobox from "../../Vocabulary/dashboard/notebook/DefinitionCombobox";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";

const renderPartOfSpeech = (option) => <span className="av-pos-label">{option.label}</span>;

const normalizeWord = (word) => word.trim().replace(/\s+/g, " ").toLowerCase();

function useWordSuggestions(query) {
  const word = normalizeWord(query);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retryWord = useRef(null);
  const cached = getCachedDictionaryWord(word);
  const requestKey = `${word}:${attempt}`;
  useEffect(() => {
    if (!word || cached) return;
    let active = true;
    const controller = new AbortController();
    const retry = retryWord.current === word;
    retryWord.current = null;
    const timer = setTimeout(async () => {
      try {
        const options = await lookupDictionaryWord(word, controller.signal, { retry });
        if (active) setResult({ key: requestKey, options, status: "ready", error: "" });
      } catch (error) {
        if (active && error.name !== "AbortError") setResult({ key: requestKey, options: [], status: "error", error: error.message });
      }
    }, retry ? 0 : DICTIONARY_DEBOUNCE_MS);
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [word, cached, requestKey]);
  const current = !word ? { options: [], status: "idle", error: "" }
    : cached ? { options: cached, status: "ready", error: "" }
      : result?.key === requestKey ? result : { options: [], status: "loading", error: "" };
  return { ...current, retry: () => { retryWord.current = word; setAttempt((value) => value + 1); } };
}

function WordForm({ initial, id, wordId, listUrl, returnTo }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => ({ word: initial?.word || "", meaning: initial?.meaning || "", phonetic: initial?.phonetic || "", partOfSpeech: normalizePartOfSpeech(initial?.partOfSpeech), example: initial?.example || "" }));
  const selectedParts = values.partOfSpeech.split("/").filter(Boolean);
  const partOfSpeechOptions = [...new Set([
    ...partsOfSpeech.map((part) => part.value), ...normalizePartOfSpeech(initial?.partOfSpeech).split("/"), ...selectedParts,
  ].filter(Boolean))].map((value) => ({ id: value, label: partOfSpeechLabel(value) }));
  const [selection, setSelection] = useState(null);
  const [partOfSpeechInvalid, setPartOfSpeechInvalid] = useState(false);
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const lookup = useWordSuggestions(values.word);
  const selectedMeaning = selection?.query === normalizeWord(values.word) ? lookup.options.find((option) => option.id === selection.id) : null;
  const updateValue = (name, value) => {
    markDirty();
    setValues((previous) => ({ ...previous, [name]: value }));
    setSelection(null);
    if (name === "partOfSpeech") setPartOfSpeechInvalid(false);
  };
  const update = (event) => updateValue(event.target.name, event.target.value);
  const selectMeaning = (option) => {
    markDirty();
    setValues((previous) => ({ ...previous, meaning: option.meaning, partOfSpeech: normalizePartOfSpeech(option.type), phonetic: option.phonetic || "", example: option.example || "" }));
    setSelection({ query: normalizeWord(values.word), id: option.id });
    setPartOfSpeechInvalid(false);
  };
  const save = async (event) => {
    event.preventDefault();
    if (![values.word, values.meaning, values.partOfSpeech].every((value) => value.trim())) {
      setError("Vui lòng nhập đầy đủ từ vựng, nghĩa và từ loại."); return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
      if (wordId) await updateAdminVocabularyWord(id, wordId, payload);
      else await createAdminVocabularyWord(id, payload);
      navigate(returnTo, { state: { listUrl, notice: wordId ? "Đã cập nhật từ vựng." : "Đã thêm từ vựng vào bộ từ." }, replace: true });
    } catch (failure) { setError(failure.message); setSaving(false); }
  };
  return <>
    <VocabularySubHeader title={wordId ? "Chỉnh sửa từ vựng" : "Thêm từ vựng"}>
      <Link className="admin-button" to={returnTo} state={{ listUrl }}><ArrowLeft size={15} /> Quay lại bộ từ</Link>
    </VocabularySubHeader>
    <VocabularyErrorBox message={error} />
    <form className="admin-detail-card" onSubmit={save} onInput={markDirty}>
      <fieldset disabled={saving}>
        <div className="grid grid-cols-2 gap-[18px] max-[760px]:grid-cols-1">
          <label className={vocabularyFieldClass}>Từ vựng *
            <input className="admin-field" name="word" value={values.word} onChange={update} required maxLength={255} placeholder="Ví dụ: environment" autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus />
          </label>
          <label className={vocabularyFieldClass}>Phiên âm (không bắt buộc)
            <input className="admin-field" name="phonetic" value={values.phonetic} onChange={update} maxLength={255} placeholder="Ví dụ: /ɪnˈvaɪrənmənt/" />
          </label>
          <div className={`${vocabularyFieldClass} col-span-full`}>
            <span id="av-dictionary-meaning-label">Chọn nhanh từ từ điển (không bắt buộc)</span>
            <DefinitionCombobox key={normalizeWord(values.word)} labelId="av-dictionary-meaning-label" descriptionId="av-dictionary-status" options={lookup.options} value={selectedMeaning} onChange={selectMeaning} disabled={lookup.status !== "ready" || !lookup.options.length}
              placeholder={lookup.status === "loading" ? "Đang tra từ..." : lookup.status === "ready" ? `Chọn trong ${lookup.options.length} định nghĩa` : lookup.status === "idle" ? "Nhập từ tiếng Anh ở trên để tra nghĩa" : "Chưa có định nghĩa để chọn"} />
            <div className="av-dictionary-status" id="av-dictionary-status" role="status">
              {lookup.status === "loading" ? <span><LoaderCircle size={14} className="av-spin" aria-hidden="true" />Đang tìm nghĩa từ điển...</span>
                : lookup.status === "error" ? <><span>{lookup.error} Bạn vẫn có thể tự nhập bên dưới.</span><button type="button" className="av-reset" onClick={lookup.retry}><RotateCcw size={13} aria-hidden="true" />Thử lại</button></>
                  : <span>Chọn nghĩa để điền nhanh. Bạn có thể sửa các thông tin bên dưới.</span>}
            </div>
          </div>
          <div className={`${vocabularyFieldClass} relative col-span-full`}>
            <label id="av-part-of-speech-label" htmlFor="av-part-of-speech">Từ loại *</label>
            <DefinitionCombobox className="av-pos-combo" buttonId="av-part-of-speech" labelId="av-part-of-speech-label" descriptionId={`av-part-of-speech-hint${partOfSpeechInvalid ? " av-part-of-speech-error" : ""}`} options={partOfSpeechOptions} value={selectedParts.map((value) => partOfSpeechOptions.find((part) => part.id === value))} onChange={(parts) => updateValue("partOfSpeech", parts.map((part) => part.id).join("/"))} renderOption={renderPartOfSpeech} placeholder="Chọn từ loại" disabled={saving} required invalid={partOfSpeechInvalid} multiple />
            <select className="av-pos-native" name="partOfSpeech" value={selectedParts} onChange={(event) => updateValue("partOfSpeech", Array.from(event.target.selectedOptions, (part) => part.value).join("/"))} multiple required tabIndex={-1} aria-hidden="true" onInvalid={(event) => { event.preventDefault(); setPartOfSpeechInvalid(true); document.getElementById("av-part-of-speech")?.focus(); }}>
              {partOfSpeechOptions.map((part) => <option value={part.id} key={part.id}>{part.label}</option>)}
            </select>
            {partOfSpeechInvalid && <small className="av-field-error" id="av-part-of-speech-error" role="alert">Vui lòng chọn ít nhất một từ loại.</small>}
          </div>
          <label className={`${vocabularyFieldClass} col-span-full`}>Nghĩa *
            <textarea className="admin-field min-h-28 resize-y" name="meaning" value={values.meaning} onChange={update} required maxLength={10000} placeholder="Nhập nghĩa tiếng Việt của từ" />
          </label>
          <label className={`${vocabularyFieldClass} col-span-full`}>Ví dụ (không bắt buộc)
            <textarea className="admin-field min-h-28 resize-y" name="example" value={values.example} onChange={update} maxLength={10000} placeholder="Nhập câu ví dụ có sử dụng từ vựng" />
          </label>
        </div>
        <div className="mt-[18px] flex flex-wrap justify-end gap-2">
          <Link className="admin-button" to={returnTo} state={{ listUrl }}>Hủy</Link>
          <button type="submit" className="admin-button is-primary"><Save size={15} /> {saving ? "Đang lưu..." : wordId ? "Lưu thay đổi" : "Thêm từ vựng"}</button>
        </div>
      </fieldset>
    </form>
  </>;
}

export default function AdminVocabularyWordFormPage() {
  const { id, wordId } = useParams();
  const location = useLocation();
  const listUrl = vocabularyReturnTo(location.state?.listUrl);
  const returnTo = vocabularyReturnTo(location.state?.returnTo, `/admin/vocabulary/${id}`);
  const load = useCallback(async () => {
    const [set, word] = await Promise.all([getAdminVocabularySet(id), wordId ? getAdminVocabularyWord(id, wordId) : Promise.resolve(null)]);
    return { set, word };
  }, [id, wordId]);
  const { data, loading, error, reload } = useAdminVocabularyData(load, `${id}:${wordId || "create"}`);
  return <section className="av-page">
    <AdminBreadcrumb items={[{ label: "Bộ từ vựng", to: listUrl }, { label: data?.set.name, to: returnTo, state: { listUrl } }, { label: wordId ? data?.word.word : "Thêm từ vựng" }]} />
    {loading || error ? <>
      <VocabularySubHeader title={wordId ? "Chỉnh sửa từ vựng" : "Thêm từ vựng"}><Link to={returnTo} state={{ listUrl }} className="admin-button"><ArrowLeft size={15} /> Quay lại</Link></VocabularySubHeader>
      <div className="av-card"><VocabularyLoadState loading={loading} error={error} onRetry={reload} /></div>
    </> : <WordForm key={`${id}:${wordId || "create"}`} initial={data.word} id={id} wordId={wordId} listUrl={listUrl} returnTo={returnTo} />}
  </section>;
}
