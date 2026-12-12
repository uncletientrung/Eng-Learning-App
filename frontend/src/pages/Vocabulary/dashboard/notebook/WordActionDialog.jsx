import Toast from "../../../../components/ui/Toast";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import DefinitionCombobox from "./DefinitionCombobox";
import { normalizePartOfSpeech, partOfSpeechLabel, partsOfSpeech } from "./dictionaryApi";
import { moveNotebookWord, updateNotebookWord, useNotebookFolders } from "./notebookStorage";
import "./AddWordsDialog.css";

export default function WordActionDialog({ mode, word, folderId, onClose, onSuccess }) {
  const dialogRef = useRef(null);
  const folders = useNotebookFolders().filter((folder) => folder.id !== folderId);
  const [draft, setDraft] = useState(() => ({ word: word.word, type: normalizePartOfSpeech(word.type), meaning: word.meaning, phonetic: word.phonetic || "", example: word.example || "" }));
  const selectedParts = draft.type.split("/").filter(Boolean);
  const typeOptions = [...new Set([
    ...partsOfSpeech.map((part) => part.value), ...normalizePartOfSpeech(word.type).split("/"), ...selectedParts,
  ].filter(Boolean))].map((value) => ({ id: value, label: partOfSpeechLabel(value) }));
  const [targetId, setTargetId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const editing = mode === "edit";
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const change = (field, value) => { setError(""); setDraft((previous) => ({ ...previous, [field]: value })); };
  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (editing && !draft.type.trim()) { setError("Vui lòng chọn ít nhất một từ loại."); return; }
    setSaving(true);
    const result = await (editing ? updateNotebookWord(folderId, word.id, draft) : moveNotebookWord(folderId, targetId, word.id));
    setSaving(false);
    if (result.error) { setError(result.error); return; }
    onSuccess(editing ? `Đã cập nhật từ “${draft.word.trim()}”.` : `Đã chuyển “${word.word}” sang thư mục “${result.targetName}”.`);
    onClose();
  };
  return (
    <dialog ref={dialogRef} className="vd-add-words-dialog vd-word-action-dialog" aria-labelledby="vd-word-action-title" onClose={(event) => { if (!event.currentTarget.open) onClose(); }}>
      <form onSubmit={submit} className="vd-add-words-form">
        <header className="vd-add-words-header">
          <div><h2 id="vd-word-action-title">{editing ? "Chỉnh sửa từ vựng" : "Chuyển sang thư mục khác"}</h2></div>
          <button type="button" className="vd-add-words-close" aria-label="Đóng" onClick={onClose}><X size={21} /></button>
        </header>
        <div className="vd-add-words-body vd-word-action-fields">
          {editing ? <>
            <label>Từ tiếng Anh<input required maxLength={100} value={draft.word} onChange={(event) => change("word", event.target.value)} /></label>
            <div className="vd-edit-word-type">
              <label id="vd-edit-word-type-label" htmlFor="vd-edit-word-type">Từ loại</label>
              <DefinitionCombobox buttonId="vd-edit-word-type" labelId="vd-edit-word-type-label" descriptionId="vd-edit-word-type-hint" options={typeOptions} value={selectedParts.map((value) => typeOptions.find((part) => part.id === value))} onChange={(parts) => change("type", parts.map((part) => part.id).join("/"))} renderOption={(part) => <span>{part.label}</span>} placeholder="Chọn từ loại" disabled={saving} required multiple />
            </div>
            <label>Định nghĩa<textarea required rows={3} value={draft.meaning} onChange={(event) => change("meaning", event.target.value)} /></label>
            <label>Ví dụ (không bắt buộc)<textarea rows={2} value={draft.example} onChange={(event) => change("example", event.target.value)} /></label>
          </> : <>
            <p>Chọn thư mục để chuyển <strong>{word.word}</strong> vào.</p>
            {folders.length ? folders.map((folder) => <label className="vd-move-folder-option" key={folder.id}><input type="radio" name="target-folder" value={folder.id} checked={targetId === folder.id} onChange={() => { setTargetId(folder.id); setError(""); }} /><span>{folder.name}<small>{folder.words.length} từ vựng</small></span></label>) : <p>Bạn cần tạo thêm một thư mục để chuyển từ.</p>}
          </>}
        </div>
        <footer className="vd-add-words-footer">
          {error && <Toast message={error} type="error" onClose={() => setError("")} />}
          <button type="button" className="vd-word-cancel" onClick={onClose}>Hủy</button>
          <button type="submit" className="vd-word-save" disabled={saving || (editing ? !draft.word.trim() || !draft.type.trim() || !draft.meaning.trim() : !targetId)}>{saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Chuyển từ"}</button>
        </footer>
      </form>
    </dialog>
  );
}
