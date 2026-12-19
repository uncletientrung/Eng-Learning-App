import { useEffect, useState } from "react";
import AdminConfirmDialog from "../../../components/admin/AdminConfirmDialog";

export default function GrammarDeleteDialog({ target, details, busy, error, onClose, onConfirm }) {
  const [done, setDone] = useState(false);

  // Đóng sau khi trang đã cập nhật kết quả xóa, để onClose đọc được dữ liệu mới nhất.
  useEffect(() => {
    if (done) onClose();
  }, [done, onClose]);

  const { kind, item } = target;
  const isCategory = kind === "category";
  const isGroup = isCategory && item.parentId == null;
  const title = isGroup ? "Xóa nhóm Grammar?" : isCategory ? "Xóa chủ đề Grammar?" : "Xóa bài học?";
  let note = "Chỉ bài học này sẽ bị xóa. Thao tác này không thể hoàn tác.";
  if (isGroup)
    note = <>Nhóm cùng <strong>{details.childCount} chủ đề con</strong> và <strong>{details.lessonCount} bài học</strong> bên trong cũng sẽ bị xóa. Thao tác này không thể hoàn tác.</>;
  else if (isCategory)
    note = <>Chủ đề cùng <strong>{details.nestedCount} chủ đề lồng bên trong</strong> và <strong>{details.lessonCount} bài học</strong> cũng sẽ bị xóa. Thao tác này không thể hoàn tác.</>;

  return <AdminConfirmDialog
    title={title}
    message={<>Bạn có chắc muốn xóa <strong>{item.name || item.title}</strong> (#{item.id})?</>}
    note={note}
    pending={busy || done}
    error={error}
    onCancel={onClose}
    onConfirm={async () => { if (await onConfirm()) setDone(true); }}
  />;
}
