import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import useAdminConfirm from "./useAdminConfirm";

// Hộp thoại dùng chung: đóng bằng Esc, giữ con trỏ bàn phím bên trong và trả về nút đã mở nó.
export default function AdminModal({ title, description, onClose, busy = false, dirty = false, className = "max-w-lg", children }) {
  const ref = useRef(null);
  const id = useId();
  const ask = useAdminConfirm();

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function requestClose() {
    if (busy) return;
    if (dirty && !await ask({
      title: "Đóng khi chưa lưu?",
      message: "Những thay đổi bạn vừa nhập sẽ bị mất.",
      confirmLabel: "Đóng, không lưu",
      icon: null,
    })) return;
    onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      className={`admin-dialog m-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto text-left backdrop:bg-black/40 ${className}`}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return; // Ô chọn tệp cũng phát sự kiện cancel.
        event.preventDefault();
        requestClose();
      }}
      onClose={(event) => { if (event.target === event.currentTarget && !event.currentTarget.open) onClose(); }}
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="[overflow-wrap:anywhere]">{title}</h2>
          {description && <p id={`${id}-description`} className="mt-1! text-[15px] text-(--am-muted)">{description}</p>}
        </div>
        <button type="button" className="admin-dialog-close" aria-label="Đóng" disabled={busy} onClick={requestClose}><X size={20} aria-hidden="true" /></button>
      </div>
      {children}
    </dialog>
  );
}
