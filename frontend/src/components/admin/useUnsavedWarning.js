import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAdminConfirm from "./useAdminConfirm";

// Hỏi lại khi bấm liên kết, tải lại hoặc đóng tab lúc còn thay đổi chưa lưu.
export default function useUnsavedWarning(dirty) {
  const ask = useAdminConfirm();
  const navigate = useNavigate();

  useEffect(() => {
    if (!dirty) return undefined;
    const beforeUnload = (event) => event.preventDefault();
    const onClick = async (event) => {
      const link = event.target.closest?.("a[href]");
      if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if ((link.target && link.target !== "_self") || link.origin !== window.location.origin) return;
      event.preventDefault(); // Link của React Router bỏ qua sự kiện đã bị chặn.
      const accepted = await ask({
        title: "Rời trang khi chưa lưu?",
        message: "Những thay đổi bạn vừa nhập sẽ bị mất.",
        confirmLabel: "Rời trang",
        icon: null,
      });
      if (accepted) navigate(link.pathname + link.search + link.hash);
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, ask, navigate]);
}

// Dùng: <form onInput={markDirty}>. Gọi markDirty() khi thêm/xóa dòng bằng nút, markDirty(false) sau khi lưu.
export function useUnsavedForm() {
  const [dirty, setDirty] = useState(false);
  useUnsavedWarning(dirty);
  return useCallback((value) => setDirty(value !== false), []);
}
