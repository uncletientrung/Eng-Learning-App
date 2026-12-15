import Toast from "../../components/ui/Toast";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BookOpen,
  BookText,
  ChevronRight,
  FileText,
  Headphones,
  Languages,
  Mic,
  RefreshCw,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getAdminDashboard } from "../../services/adminApi";

const numberFormat = new Intl.NumberFormat("vi-VN");
const modules = [
  { code: "VOCABULARY", label: "Vocabulary" },
  { code: "LISTENING", label: "Listening" },
  { code: "READING", label: "Reading" },
  { code: "WRITING", label: "Writing" },
  { code: "SPEAKING", label: "Speaking" },
  { code: "TRANSLATION", label: "Translation" },
];
const shortcuts = [
  { label: "Writing", to: "/admin/writing", icon: FileText },
  { label: "Listening", to: "/admin", icon: Headphones },
  { label: "Speaking", to: "/admin/speaking", icon: Mic },
  { label: "Vocab", to: "/admin/vocabulary", icon: BookOpen },
  { label: "Reading", to: "/admin/reading", icon: BookText },
  { label: "Translation", to: "/admin", icon: Languages },
];

function animateChalk(board, chalk) {
  if (!board || !chalk || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return null;
  }

  const boardBox = board.getBoundingClientRect();
  const originX = boardBox.left + board.clientLeft + chalk.offsetLeft;
  const originY = boardBox.top + board.clientTop + chalk.offsetTop;
  const horizontal = getComputedStyle(board).getPropertyValue("--dashboard-horizontal").trim() === "1";
  const duration = 1450;
  const angle = 28;
  const radians = angle * Math.PI / 180;
  const animations = [];
  const frames = [{ transform: "translate(0, 0) rotate(-7deg) scale(1)", offset: 0 }];

  board.querySelectorAll(".admin-dashboard-ink").forEach((ink, index) => {
    const box = ink.getBoundingClientRect();
    const barBox = ink.querySelector(".admin-dashboard-bar").getBoundingClientRect();
    const delay = 70 + index * 205;
    const sweep = 175;
    const width = horizontal ? 54 : Math.max(100, barBox.width * 1.5 + 24);
    const height = 18;
    const centerX = (width * Math.cos(radians) - height * Math.sin(radians)) / 2;
    const centerY = (width * Math.sin(radians) + height * Math.cos(radians)) / 2;
    const verticalRadius = (width * Math.sin(radians) + height * Math.cos(radians)) / 2;
    const distance = horizontal ? box.width + 30 : box.height;
    const upward = !horizontal && index % 2 === 1;
    const transform = (progress) => {
      const stroke = upward ? 1 - progress : progress;
      const x = horizontal ? box.left + distance * progress : barBox.left + barBox.width * (0.25 + progress * 0.5);
      const y = horizontal
        ? box.top + box.height / 2 + Math.sin(progress * Math.PI * 2) * 5
        : box.top + verticalRadius + Math.max(0, box.height - verticalRadius * 2) * stroke;
      return `translate(${x - originX - centerX}px, ${y - originY - centerY}px) rotate(${angle}deg) scale(${width / chalk.offsetWidth}, ${height / chalk.offsetHeight})`;
    };
    [0, 0.25, 0.5, 0.75, 1].forEach((progress) => {
      frames.push({ transform: transform(progress), offset: (delay + sweep * progress) / duration });
    });
    animations.push(ink.animate([
      { clipPath: "inset(0px -30px 0px 0px)" },
      { clipPath: horizontal ? `inset(0px -30px 0px ${distance}px)` : upward ? `inset(0px -30px ${distance}px 0px)` : `inset(${distance}px -30px 0px 0px)` },
    ], { delay, duration: sweep, easing: "linear", fill: "forwards" }));
  });

  frames.push({ transform: "translate(0, 0) rotate(-7deg) scale(1)", offset: 1 });
  animations.push(chalk.animate(frames, { duration, easing: "linear" }));
  const cancel = () => {
    window.removeEventListener("resize", cancel);
    animations.forEach((animation) => animation.cancel());
  };
  window.addEventListener("resize", cancel);
  return { finished: Promise.all(animations.map((animation) => animation.finished)), cancel };
}

function EngagementChart({ data }) {
  const maximum = Math.max(4, ...data.map((item) => item.count));
  const magnitude = 10 ** Math.floor(Math.log10(maximum));
  const step = Math.ceil(Math.ceil(maximum / magnitude) * magnitude / 4);
  const ceiling = step * 4;

  return (
    <div
      className="admin-dashboard-chart"
      role="img"
      aria-label={"Số người đã học theo chức năng: " + data.map((item) => item.label + ": " + numberFormat.format(item.count) + " người").join(", ") + "."}
    >
      <div className="admin-dashboard-y-axis" aria-hidden="true">
        {[4, 3, 2, 1, 0].map((tick) => <span key={tick} style={{ top: `${(4 - tick) * 25}%` }}>{numberFormat.format(tick * step)}</span>)}
      </div>
      <div className="admin-dashboard-plot" aria-hidden="true">
        <div className="admin-dashboard-grid">
          {[0, 1, 2, 3, 4].map((line) => <span key={line} />)}
        </div>
        <div className="admin-dashboard-columns">
          {data.map((item, index) => (
            <div className="admin-dashboard-column" key={item.code} style={{ "--column-index": index }}>
              <div className="admin-dashboard-ink">
                <div className="admin-dashboard-bar-space">
                  <div className="admin-dashboard-bar" style={{ "--bar-size": (item.count / ceiling * 100) + "%" }}>
                    <span className="admin-dashboard-bar-value">{numberFormat.format(item.count)}</span>
                  </div>
                </div>
              </div>
              <span className="admin-dashboard-x-label">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const boardRef = useRef(null);
  const chalkRef = useRef(null);
  const animationRef = useRef(null);
  const mountedRef = useRef(false);
  const refreshingRef = useRef(false);

  useLayoutEffect(() => {
    if (refreshing || !animationRef.current) return;
    animationRef.current.cancel();
    animationRef.current = null;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const horizontal = getComputedStyle(boardRef.current).getPropertyValue("--dashboard-horizontal").trim() === "1";
      boardRef.current.querySelectorAll(".admin-dashboard-bar").forEach((bar, index) => {
        bar.animate([{ transform: horizontal ? "scaleX(0)" : "scaleY(0)" }, { transform: "scale(1)" }], {
          duration: 280, delay: index * 35, fill: "backwards", easing: "ease-out",
        });
      });
    }
  }, [refreshing]);

  useEffect(() => {
    let active = true;
    mountedRef.current = true;
    getAdminDashboard()
      .then((data) => { if (active) setDashboard(data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      mountedRef.current = false;
      animationRef.current?.cancel();
    };
  }, []);

  async function refreshDashboard() {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setError("");
    animationRef.current = animateChalk(boardRef.current, chalkRef.current);
    setRefreshing(true);
    try {
      const [result] = await Promise.allSettled([
        getAdminDashboard(),
        animationRef.current?.finished ?? Promise.resolve(),
      ]);
      if (!mountedRef.current) return;
      if (result.status === "fulfilled") setDashboard(result.value);
      else setError(result.reason?.message || "Không thể làm mới số liệu. Vui lòng thử lại.");
    } finally {
      refreshingRef.current = false;
      if (mountedRef.current) setRefreshing(false);
    }
  }

  if (loading) {
    return <div className="py-9 text-center text-base text-[#6b7080]" role="status">Đang tải số liệu quản trị...</div>;
  }

  const retryButton = (
    <button className="admin-dashboard-retry" type="button" onClick={refreshDashboard} disabled={refreshing}>
      <RefreshCw size={15} aria-hidden="true" /> {refreshing ? "Đang tải..." : "Thử lại"}
    </button>
  );

  if (!dashboard) {
    return <div className="admin-dashboard-error" role="alert"><Toast message={error || "Không thể tải số liệu quản trị."} type="error" /><p>{error || "Không thể tải số liệu quản trị."}</p>{retryButton}</div>;
  }

  const stats = [
    { label: "Tổng người dùng", value: dashboard.totalUsers, icon: Users },
    { label: "Đề Writing", value: dashboard.totalWritingExercises, icon: FileText },
    { label: "Đề Speaking", value: dashboard.totalSpeakingExercises, icon: Mic },
    { label: "Đề Listening", value: dashboard.totalListeningExercises, icon: Headphones },
    { label: "Đề Reading", value: dashboard.totalReadingExercises, icon: BookText },
    { label: "Tổng từ vựng", value: dashboard.totalWords, icon: BookOpen },
  ];
  const engagement = modules.map((module) => ({
    ...module,
    count: dashboard.learningEngagement?.find((item) => item.module === module.code)?.count ?? 0,
  }));

  return (
    <div className="admin-dashboard">
      <section className="admin-dashboard-stats" aria-label="Thống kê tổng quan">
        {stats.map(({ label, value, icon: Icon }) => (
          <article className="admin-dashboard-stat" key={label}>
            <div className="admin-dashboard-stat-label"><Icon size={17} aria-hidden="true" /><span>{label}</span></div>
            <strong>{value == null ? "—" : numberFormat.format(value)}</strong>
          </article>
        ))}
      </section>

      {error && <div className="admin-dashboard-error" role="alert"><Toast message={error} type="error" /><p>{error}</p>{retryButton}</div>}

      <section
        className="admin-dashboard-board"
        ref={boardRef}
        data-refreshing={refreshing}
        aria-labelledby="admin-engagement-title"
        aria-busy={refreshing}
      >
        <div className="admin-dashboard-board-heading">
          <h2 id="admin-engagement-title">Số người học theo chức năng</h2>
          <button className="admin-dashboard-reload" type="button" onClick={refreshDashboard} disabled={refreshing}>
            <RefreshCw size={16} aria-hidden="true" /> {refreshing ? "Đang làm mới..." : "Làm mới"}
          </button>
        </div>
        <EngagementChart data={engagement} />
        <span className="admin-dashboard-tray" aria-hidden="true" />
        <span className="admin-dashboard-chalk" ref={chalkRef} aria-hidden="true" />
      </section>

      <nav className="admin-dashboard-shortcuts" aria-label="Thao tác nhanh">
        {shortcuts.map(({ label, to, icon: Icon }) => (
          <Link className="admin-dashboard-shortcut" to={to} key={label}>
            <Icon size={18} aria-hidden="true" /><span>{label}</span><ChevronRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </div>
  );
}
