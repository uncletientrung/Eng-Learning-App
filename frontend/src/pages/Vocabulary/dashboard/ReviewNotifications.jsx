import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, RotateCcw, X } from "lucide-react";
import { Link } from "react-router-dom";
import { reviewDate } from "./flashcard/flashcardProgress";
import { useDueFolders, useDueIdiomTopics, dueFolderLink, dueIdiomTopicLink } from "./flashcard/useDueFolders";
import "./ReviewNotifications.css";
import Toast from "../../../components/ui/Toast";

export default function ReviewNotifications() {
  const words = useDueFolders({ forNotifications: true });
  const idioms = useDueIdiomTopics({ forNotifications: true });
  const loading = words.loading || idioms.loading;
  const error = words.error || idioms.error;
  const [open, setOpen] = useState(false);
  const [portalHost, setPortalHost] = useState(null);
  const [dismissed, setDismissed] = useState({});
  const container = useRef(null);
  const panel = useRef(null);
  const button = useRef(null);
  const today = reviewDate();
  const folders = [
    ...words.folders.map((folder) => ({ ...folder, kind: "bộ từ", due: `${folder.dueWords.length} từ`, link: dueFolderLink(folder.id) })),
    ...idioms.topics.map((topic) => ({ ...topic, id: `idioms-${topic.id}`, kind: "chủ đề thành ngữ", due: `${topic.idioms.length} thành ngữ`, link: dueIdiomTopicLink(topic.id) })),
  ].filter((folder) => dismissed[folder.id] !== `${today}:${folder.signature}`);
  useLayoutEffect(() => {
    if (!open || !portalHost || !panel.current || !button.current) return;
    const position = () => {
      const anchor = button.current.getBoundingClientRect();
      const bounds = panel.current.getBoundingClientRect();
      const inset = 12;
      const gap = 8;
      const left = Math.max(inset, Math.min(anchor.left, window.innerWidth - bounds.width - inset));
      const above = anchor.top - bounds.height - gap;
      const top = Math.max(inset, Math.min(above >= inset ? above : anchor.bottom + gap, window.innerHeight - bounds.height - inset));
      panel.current.style.left = `${left}px`;
      panel.current.style.top = `${top}px`;
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(panel.current);
    observer.observe(button.current);
    const sidebar = button.current.closest(".vd-sidebar");
    if (sidebar) observer.observe(sidebar);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open, portalHost]);
  useEffect(() => {
    if (!open) return;
    const outside = (event) => { if (!container.current?.contains(event.target) && !panel.current?.contains(event.target)) setOpen(false); };
    const escape = (event) => { if (event.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  const dismiss = (folder) => {
    setDismissed((previous) => ({ ...previous, [folder.id]: `${today}:${folder.signature}` }));
  };
  return <div className="vr-notifications" ref={container}>
    <button ref={button} type="button" title="Thông báo" aria-label={`Thông báo, ${folders.length} mục cần ôn tập`} aria-expanded={open} className="vd-icon-button vr-bell" onClick={(event) => { setPortalHost(event.currentTarget.closest(".vd-shell")); setOpen(!open); }}><Bell size={18} />{folders.length > 0 && <span className="vr-badge">{folders.length}</span>}</button>
    {open && portalHost && createPortal(<section ref={panel} className="vr-panel" aria-label="Thông báo ôn tập">
      <header><h2>Thông báo</h2><button type="button" aria-label="Đóng thông báo" onClick={() => setOpen(false)}><X size={18} /></button></header>
      <div className="vr-items">
        {folders.map((folder) => <article key={folder.id} className="vr-item"><span className="vr-icon"><RotateCcw size={22} /></span><div><p>Đã đến lịch ôn tập {folder.kind} <strong>“{folder.name}”</strong>.</p><small>{folder.due} đến hạn ôn tập</small><div className="vr-actions"><Link to={folder.link} onClick={() => setOpen(false)}>Ôn ngay</Link><button type="button" onClick={() => dismiss(folder)}>Bỏ qua</button></div></div></article>)}
        <Toast message={error} type="error" />
        {!folders.length && <p className="vr-empty">{error || (loading ? "Đang tải lịch ôn tập..." : "Bạn chưa có thông báo ôn tập mới.")}</p>}
      </div>
      <Link className="vr-all" to="/vocabulary/dashboard?tab=botu" onClick={() => setOpen(false)}>XEM TẤT CẢ BỘ TỪ</Link>
    </section>, portalHost)}
  </div>;
}
