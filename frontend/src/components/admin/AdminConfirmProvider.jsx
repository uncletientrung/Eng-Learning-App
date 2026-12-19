import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import AdminConfirmDialog from "./AdminConfirmDialog";
import { AdminConfirmContext } from "./useAdminConfirm";

export default function AdminConfirmProvider({ children }) {
  const [options, setOptions] = useState(null);
  const resolver = useRef(null);
  const { pathname } = useLocation();

  const settle = useCallback((result) => {
    resolver.current?.(result);
    resolver.current = null;
    setOptions(null);
  }, []);

  const ask = useCallback((nextOptions) => new Promise((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setOptions(nextOptions);
  }), []);

  // Chuyển trang khi hộp thoại đang mở thì coi như hủy.
  useEffect(() => () => settle(false), [pathname, settle]);

  return (
    <AdminConfirmContext.Provider value={ask}>
      {children}
      {options && <AdminConfirmDialog {...options} onCancel={() => settle(false)} onConfirm={(reason) => settle({ reason })} />}
    </AdminConfirmContext.Provider>
  );
}
