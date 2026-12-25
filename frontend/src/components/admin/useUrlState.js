import { useCallback, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const listeners = new Set();
const lastSearch = new Map();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function parse(raw, initial) {
  if (raw === null) return initial;
  if (typeof initial !== "number") return raw;
  const number = Number(raw);
  return Number.isSafeInteger(number) && number > 0 ? number : initial;
}

// AdminLayout ghi lại bộ lọc của từng trang; listUrl trả đường dẫn kèm bộ lọc dùng lần gần nhất.
export const rememberSearch = (path, search) => lastSearch.set(path, search);
export const listUrl = (path) => path + (lastSearch.get(path) || "");

// Dùng như useState nhưng giá trị nằm trên URL, để quay lại trang vẫn còn bộ lọc và số trang.
export default function useUrlState(key, initial) {
  const navigate = useNavigate();
  const { pathname, search: routedSearch } = useLocation();
  // Đọc thẳng từ thanh địa chỉ để ô nhập không bị trễ khi gõ.
  const search = useSyncExternalStore(subscribe, () => window.location.pathname === pathname ? window.location.search : routedSearch);

  const setValue = useCallback((next) => {
    const params = new URLSearchParams(window.location.search);
    const value = typeof next === "function" ? next(parse(params.get(key), initial)) : next;
    if (value === initial) params.delete(key);
    else params.set(key, String(value));
    const query = params.toString();
    if (query === window.location.search.slice(1)) return;
    navigate({ search: query }, { replace: true });
    listeners.forEach((listener) => listener());
  }, [key, initial, navigate]);

  return [parse(new URLSearchParams(search).get(key), initial), setValue];
}
