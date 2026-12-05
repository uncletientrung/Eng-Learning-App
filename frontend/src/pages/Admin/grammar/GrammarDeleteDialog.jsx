import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";

export default function GrammarDeleteDialog({ target, details, busy, error, onClose, onConfirm }) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setVisible(true));
    return () => {
      window.cancelAnimationFrame(frame);
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);
  if (!target) return null;

  const isCategory = target.kind === "category";
  const isGroup = isCategory && target.item.parentId == null;
  const title = isGroup ? "Xóa nhóm Grammar?" : isCategory ? "Xóa chủ đề Grammar?" : "Xóa bài học?";
  const beginClose = () => {
    if (closing) return;
    setClosing(true);
    setVisible(false);
    closeTimer.current = window.setTimeout(() => onCloseRef.current(), 200);
  };
  const requestClose = () => {
    if (!busy) beginClose();
  };
  const confirm = async () => {
    const succeeded = await onConfirm();
    if (succeeded) beginClose();
  };

  return <div
    className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#111827a8] p-4 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${visible ? "opacity-100" : "opacity-0"}`}
    role="presentation"
    onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}
  >
    <section
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="grammar-delete-title"
      aria-describedby="grammar-delete-description"
      className={`w-full max-w-lg overflow-hidden rounded-2xl border border-[#e4e7ed] bg-white shadow-2xl transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#1f232b] ${visible ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-[0.98] opacity-0"}`}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <header className="flex items-start justify-between gap-4 border-b border-[#e9ecf1] px-5 py-4 [.is-dark_&]:border-[#343944]">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fff0f1] text-[#b42332] [.is-dark_&]:bg-[#3a1d22]"><Trash2 size={19}/></span><div><h2 id="grammar-delete-title" className="m-0 text-base font-black text-[#1b1d22] [.is-dark_&]:text-[#eef0f4]">{title}</h2><p className="mb-0 mt-1 text-sm font-semibold text-[#515866] [.is-dark_&]:text-[#c4c9d2]">{target.item.name || target.item.title}</p></div></div>
        <button type="button" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#737987] transition hover:bg-[#f1f3f7] disabled:opacity-50 [.is-dark_&]:hover:bg-[#2a2f39]" aria-label="Đóng" disabled={busy} onClick={requestClose}><X size={17}/></button>
      </header>
      <div className="space-y-3 px-5 py-5">
        {isCategory ? <div className="rounded-xl border-2 border-[#e9aab1] bg-[#fff3f4] p-4 [.is-dark_&]:border-[#81343e] [.is-dark_&]:bg-[#30191e]">
          <div className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-wide text-[#a63240] [.is-dark_&]:text-[#fda4af]"><AlertTriangle size={16}/>Quy tắc xóa dây chuyền</div>
          <p id="grammar-delete-description" className="m-0 text-sm leading-6 text-[#71323a] [.is-dark_&]:text-[#fecdd3]">
            {isGroup
              ? <>Xóa nhóm này sẽ xóa <strong>{details.childCount} chủ đề con</strong> và <strong>{details.lessonCount} bài học</strong> thuộc nhóm cùng các chủ đề con.</>
              : <>Xóa chủ đề này sẽ xóa <strong>{details.nestedCount} chủ đề lồng bên trong</strong> và <strong>{details.lessonCount} bài học</strong> thuộc chủ đề này cùng các chủ đề lồng bên trong.</>}
            {" "}Thao tác này không thể hoàn tác.
          </p>
        </div> : <p id="grammar-delete-description" className="m-0 text-sm leading-6 text-[#515866] [.is-dark_&]:text-[#c4c9d2]">Chỉ bài học này sẽ bị xóa. Thao tác này không thể hoàn tác.</p>}
        {error && <p className="m-0 rounded-lg border border-[#f1c1c5] bg-[#fff4f5] px-3 py-2 text-sm text-[#a63240]" role="alert">{error}</p>}
      </div>
      <footer className="flex justify-end gap-2 border-t border-[#e9ecf1] bg-[#f7f8fa] px-5 py-4 [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#171a20]">
        <button type="button" className="rounded-lg border border-[#dfe3ea] bg-white px-4 py-2.5 text-xs font-extrabold text-[#424956] hover:bg-[#f1f3f7] disabled:opacity-50 [.is-dark_&]:border-[#343944] [.is-dark_&]:bg-[#20242c] [.is-dark_&]:text-[#e5e7eb]" disabled={busy} onClick={requestClose}>Hủy</button>
        <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-[#a63240] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#8d2935] disabled:opacity-50" disabled={busy} onClick={confirm}><Trash2 size={14}/>{busy ? "Đang xóa…" : "Xóa vĩnh viễn"}</button>
      </footer>
    </section>
  </div>;
}
