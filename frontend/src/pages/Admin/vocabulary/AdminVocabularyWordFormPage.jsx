import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, LoaderCircle, RotateCcw, Save } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { createAdminVocabularyWord, getAdminVocabularySet, getAdminVocabularyWord, updateAdminVocabularyWord } from "../../../services/adminApi";
import { normalizePartOfSpeech, partOfSpeechLabel, partsOfSpeech, useAdminVocabularyData, vocabularyReturnTo } from "./useAdminVocabulary";
import { VocabularyLoadState, VocabularyNotice, VocabularyPageHeader } from "./AdminVocabularyUi";
import { DICTIONARY_DEBOUNCE_MS, getCachedDictionaryWord, lookupDictionaryWord } from "../../Vocabulary/dashboard/notebook/dictionaryApi";
import DefinitionCombobox from "../../Vocabulary/dashboard/notebook/DefinitionCombobox";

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

function WordForm({ set, initial, id, wordId, listUrl, returnTo }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => ({ word: initial?.word || "", meaning: initial?.meaning || "", phonetic: initial?.phonetic || "", partOfSpeech: normalizePartOfSpeech(initial?.partOfSpeech), example: initial?.example || "" }));
  const selectedParts = values.partOfSpeech.split("/").filter(Boolean);
  const partOfSpeechOptions = [...new Set([
    ...partsOfSpeech.map((part) => part.value), ...normalizePartOfSpeech(initial?.partOfSpeech).split("/"), ...selectedParts,
  ].filter(Boolean))].map((value) => ({ id: value, label: partOfSpeechLabel(value) }));
  const [selection, setSelection] = useState(null);
  const [partOfSpeechInvalid, setPartOfSpeechInvalid] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const lookup = useWordSuggestions(values.word);
  const selectedMeaning = selection?.query === normalizeWord(values.word) ? lookup.options.find((option) => option.id === selection.id) : null;
  const updateValue = (name, value) => {
    setValues((previous) => ({ ...previous, [name]: value }));
    setSelection(null);
    if (name === "partOfSpeech") setPartOfSpeechInvalid(false);
  };
  const update = (event) => updateValue(event.target.name, event.target.value);
  const selectMeaning = (option) => {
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
    <VocabularyPageHeader title={wordId ? "Chỉnh sửa từ vựng" : "Thêm từ vựng"} links={[{ label: "Vocabulary", to: listUrl }, { label: set.name, to: returnTo, state: { listUrl } }, { label: wordId ? "Chỉnh sửa từ" : "Thêm từ" }]}>
      <button type="button" className="av-button" disabled={saving} onClick={() => navigate(returnTo, { state: { listUrl } })}><ArrowLeft size={16} />Hủy</button>
      <button type="submit" form="av-word-form" className="av-button av-primary" disabled={saving}>{saving ? <LoaderCircle size={16} className="av-spin" /> : <Save size={16} />}{saving ? "Đang lưu..." : "Lưu thay đổi"}</button>
    </VocabularyPageHeader>
    <VocabularyNotice message={error} error />
    <form id="av-word-form" className="av-card av-form-card av-word-form" onSubmit={save}>
      <fieldset disabled={saving}>
        <div className="av-field">
          <label htmlFor="av-word">Từ vựng <span className="av-required">*</span></label>
          <input id="av-word" name="word" value={values.word} onChange={update} required maxLength={255} placeholder="Ví dụ: environment" autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus />
        </div>
        <div className="av-field">
          <span className="av-field-label" id="av-dictionary-meaning-label">Loại từ & định nghĩa</span>
          <DefinitionCombobox key={normalizeWord(values.word)} labelId="av-dictionary-meaning-label" descriptionId="av-dictionary-status" options={lookup.options} value={selectedMeaning} onChange={selectMeaning} disabled={lookup.status !== "ready" || !lookup.options.length}
            placeholder={lookup.status === "loading" ? "Đang tra từ..." : lookup.status === "ready" ? `Chọn trong ${lookup.options.length} định nghĩa` : lookup.status === "idle" ? "Nhập từ tiếng Anh ở trên để tra nghĩa" : "Chưa có định nghĩa để chọn"} />
          <div className="av-dictionary-status" id="av-dictionary-status" role="status">
            {lookup.status === "loading" ? <span><LoaderCircle size={14} className="av-spin" aria-hidden="true" />Đang tìm nghĩa từ điển...</span>
              : lookup.status === "error" ? <><span>{lookup.error} Bạn vẫn có thể tự nhập bên dưới.</span><button type="button" className="av-reset" onClick={lookup.retry}><RotateCcw size={13} aria-hidden="true" />Thử lại</button></>
                : <span>Chọn nghĩa để điền nhanh. Bạn có thể sửa các thông tin bên dưới.</span>}
          </div>
        </div>
        <div className="av-form-grid">
          <div className="av-field"><label id="av-part-of-speech-label" htmlFor="av-part-of-speech">Từ loại <span className="av-required">*</span></label>
            <DefinitionCombobox className="av-pos-combo" buttonId="av-part-of-speech" labelId="av-part-of-speech-label" descriptionId={`av-part-of-speech-hint${partOfSpeechInvalid ? " av-part-of-speech-error" : ""}`} options={partOfSpeechOptions} value={selectedParts.map((value) => partOfSpeechOptions.find((part) => part.id === value))} onChange={(parts) => updateValue("partOfSpeech", parts.map((part) => part.id).join("/"))} renderOption={renderPartOfSpeech} placeholder="Chọn từ loại" disabled={saving} required invalid={partOfSpeechInvalid} multiple />
            <select className="av-pos-native" name="partOfSpeech" value={selectedParts} onChange={(event) => updateValue("partOfSpeech", Array.from(event.target.selectedOptions, (part) => part.value).join("/"))} multiple required tabIndex={-1} aria-hidden="true" onInvalid={(event) => { event.preventDefault(); setPartOfSpeechInvalid(true); document.getElementById("av-part-of-speech")?.focus(); }}>
              {partOfSpeechOptions.map((part) => <option value={part.id} key={part.id}>{part.label}</option>)}
            </select>
            {partOfSpeechInvalid && <small className="av-field-error" id="av-part-of-speech-error" role="alert">Vui lòng chọn ít nhất một từ loại.</small>}
          </div>
          <div className="av-field"><label htmlFor="av-phonetic">Phiên âm</label><input id="av-phonetic" name="phonetic" value={values.phonetic} onChange={update} maxLength={255} placeholder="Ví dụ: /ɪnˈvaɪrənmənt/" /></div>
        </div>
        <div className="av-field"><label htmlFor="av-meaning">Nghĩa <span className="av-required">*</span></label><textarea id="av-meaning" name="meaning" rows={3} value={values.meaning} onChange={update} required maxLength={10000} placeholder="Nhập nghĩa tiếng Việt của từ" /></div>
        <div className="av-field"><label htmlFor="av-example">Ví dụ</label><textarea id="av-example" name="example" rows={4} value={values.example} onChange={update} maxLength={10000} placeholder="Nhập câu ví dụ có sử dụng từ vựng" /></div>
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
    {loading || error ? <>
      <VocabularyPageHeader title={wordId ? "Chỉnh sửa từ vựng" : "Thêm từ vựng"} links={[{ label: "Vocabulary", to: listUrl }, { label: wordId ? "Chỉnh sửa từ" : "Thêm từ" }]}><Link to={returnTo} state={{ listUrl }} className="av-button"><ArrowLeft size={16} />Quay lại</Link></VocabularyPageHeader>
      <div className="av-card"><VocabularyLoadState loading={loading} error={error} onRetry={reload} /></div>
    </> : <WordForm key={`${id}:${wordId || "create"}`} set={data.set} initial={data.word} id={id} wordId={wordId} listUrl={listUrl} returnTo={returnTo} />}
  </section>;
}
