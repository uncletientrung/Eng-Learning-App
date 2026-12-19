import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, CircleX, Info, TriangleAlert, X } from "lucide-react";
import "./Toast.css";

const ToastContext = createContext(null);
let nextToastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [host, setHost] = useState(() => document.body);
  const viewport = useRef(null);
  const publish = useCallback((toast) => {
    const item = { ...toast, id: ++nextToastId };
    setToasts((previous) => [...previous, item].slice(-4));
  }, []);
  const remove = useCallback((id) => setToasts((previous) => previous.filter((toast) => toast.id !== id)), []);

  useLayoutEffect(() => {
    if (!toasts.length) return;
    const updateHost = () => setHost([...document.querySelectorAll("dialog:modal")].at(-1) || document.body);
    updateHost();
    const observer = new MutationObserver(updateHost);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
    return () => observer.disconnect();
  }, [toasts.length]);

  useLayoutEffect(() => {
    const element = viewport.current;
    // Hộp thoại chứa thông báo vừa đóng: chờ host chuyển về trang rồi mới hiện lại.
    if (!element.isConnected) return;
    if (toasts.length && !element.matches(":popover-open")) element.showPopover();
    else if (!toasts.length && element.matches(":popover-open")) element.hidePopover();
  }, [toasts.length, host]);

  return <ToastContext value={publish}>
    {children}
    {createPortal(<div ref={viewport} popover="manual" className="app-toast-viewport" role="region" aria-label="Thông báo">
      {toasts.map((toast) => <ToastMessage key={toast.id} {...toast} onRemove={remove} />)}
    </div>, host)}
  </ToastContext>;
}

export default function Toast({ message, type = "success", title, persistent = false, onClose }) {
  const publish = useContext(ToastContext);
  const previous = useRef(null);
  useEffect(() => {
    if (!message) { previous.current = null; return; }
    const key = JSON.stringify([message, type, title, persistent]);
    if (previous.current === key) return;
    previous.current = key;
    publish({ message, type, title, persistent });
    onClose?.();
  }, [message, type, title, persistent, publish, onClose]);
  return null;
}

function ToastMessage({ id, message, type, title, persistent = false, onRemove }) {
  const [closing, setClosing] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const remaining = useRef(2000);
  const paused = hovered || focused;
  const Icon = type === "error" ? CircleX : type === "warning" ? TriangleAlert : type === "info" ? Info : Check;

  useEffect(() => {
    if (persistent || paused || closing) return;
    const started = performance.now();
    const timer = window.setTimeout(() => setClosing(true), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - started));
    };
  }, [persistent, paused, closing]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => onRemove(id), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 200);
    return () => window.clearTimeout(timer);
  }, [closing, id, onRemove]);

  return <div className={`app-toast-slot${closing ? " is-closing" : ""}`}>
    <div className="app-toast-clip">
      <div className={`app-toast app-toast-${type}${paused ? " is-paused" : ""}`}
        role={type === "error" || type === "warning" ? "alert" : "status"} aria-atomic="true"
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }} onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
        <span className="app-toast-icon" aria-hidden="true"><Icon size={25} strokeWidth={1.8} /></span>
        <div className="app-toast-content">{title && <strong>{title}</strong>}<p>{message}</p></div>
        <button type="button" className="app-toast-close" aria-label="Đóng thông báo" onClick={() => setClosing(true)}><X size={18} aria-hidden="true" /></button>
        {!persistent && <span className="app-toast-progress-track" aria-hidden="true"><span className="app-toast-progress" /></span>}
      </div>
    </div>
  </div>;
}
