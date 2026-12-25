import { useEffect, useId, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import Toast from "../ui/Toast";

// Hộp thoại xác nhận dùng chung cho mọi trang quản trị.
export default function AdminConfirmDialog({
  title,
  message,
  note,
  danger = true,
  icon: Icon = danger ? Trash2 : null,
  confirmLabel = "Xác nhận xóa",
  pendingLabel = "Đang xóa...",
  reasonLabel,
  pending = false,
  error = "",
  onCancel,
  onConfirm,
}) {
  const ref = useRef(null);
  const id = useId();
  const [reason, setReason] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-message`}
      className="admin-dialog m-auto w-[calc(100%-2rem)] max-w-md text-left backdrop:bg-black/40"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      onClose={(event) => { if (!event.currentTarget.open) onCancel(); }}
    >
      <h2 id={`${id}-title`} className="text-base font-black text-[#1b1d22]">{title}</h2>
      <div id={`${id}-message`}>
        <p className="mt-3! text-[15px] leading-6 text-slate-600 [overflow-wrap:anywhere]">{message}</p>
        {note && <p className="mt-2! rounded-lg bg-amber-50 p-3 text-[15px] leading-5 text-amber-800">{note}</p>}
      </div>
      {reasonLabel && (
        <label className="mt-4 grid gap-2 text-[15px] font-bold">
          {reasonLabel}
          <textarea
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="w-full resize-y border px-3 py-2 font-normal"
          />
        </label>
      )}
      {error && (
        <p role="alert" className="mt-3! rounded-lg bg-red-50 p-3 text-[15px] text-red-600">
          <Toast message={error} type="error" />{error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="admin-button" disabled={pending} onClick={onCancel}>Hủy</button>
        <button type="button" className={`admin-button ${danger ? "is-delete" : "is-primary"}`} disabled={pending} onClick={() => onConfirm(reason.trim())}>
          {Icon && <Icon size={15} aria-hidden="true" />} {pending ? pendingLabel : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
