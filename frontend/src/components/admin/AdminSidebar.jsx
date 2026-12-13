import {
  ChevronDown,
  ChartColumn,
  BookText,
  BookOpen,
  CreditCard,
  Package,
  Headphones,
  PenLine,
  SpellCheck,
  LayoutDashboard,
  Languages,
  LogOut,
  Mic,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  X, Tags, Users, MessageSquareQuote
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getCurrentUser } from "../../services/authApi";
import "./AdminSidebar.css";

const dashboard = { label: "Dashboard", to: "/admin", icon: LayoutDashboard, end: true };

const groups = [
  {
    key: "content",
    title: "Quản lý nội dung học",
    items: [
      { label: "Vocabulary", to: "/admin/vocabulary", icon: BookOpen },
      { label: "Reading", to: "/admin/reading", icon: BookText },
      { label: "Listening", to: "/admin/listening", icon: Headphones },
      { label: "Writing", to: "/admin/writing", icon: PenLine },
      { label: "Speaking", to: "/admin/speaking", icon: Mic },
      { label: "Translation", to: "/admin/translation", icon: Languages },
      { label: "Grammar", to: "/admin/grammar", icon: SpellCheck },
      { label: "Idioms", to: "/admin/idioms", icon: MessageSquareQuote },
      { label: "Topics", to: "/admin/topics", icon: Tags },
    ],
  },
  {
    key: "system",
    title: "Quản lý hệ thống",
    items: [
      { label: "Users", to: "/admin/users", icon: Users },
      { label: "Đơn hàng", to: "/admin/payments", icon: CreditCard },
      { label: "Gói học", to: "/admin/packages", icon: Package },
      { label: "Thống kê", to: "/admin/statistics", icon: ChartColumn },
    ],
  },
];

const CLOSED_GROUPS_KEY = "admin-sidebar-closed-groups";

function readClosedGroups() {
  try {
    const value = JSON.parse(window.localStorage.getItem(CLOSED_GROUPS_KEY));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function AdminThemeButton({ dark, onToggle }) {
  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      title="Chế độ sáng / tối"
      aria-label="Chế độ sáng / tối"
      onClick={onToggle}
      className="admin-sidebar-theme"
    >
      <Icon size={17} />
    </button>
  );
}

export default function AdminSidebar({ expanded, onToggleExpanded, mobileOpen, onCloseMobile, onLogout, dark, onToggleTheme }) {
  const user = getCurrentUser();
  const name = user?.name || "Quản trị viên";
  const { pathname } = useLocation();
  const [closedGroups, setClosedGroups] = useState(readClosedGroups);

  const toggleGroup = (key) => {
    const next = closedGroups.includes(key)
      ? closedGroups.filter((item) => item !== key)
      : [...closedGroups, key];
    setClosedGroups(next);
    window.localStorage.setItem(CLOSED_GROUPS_KEY, JSON.stringify(next));
  };

  const renderItem = ({ label, to, icon: Icon, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={onCloseMobile}
      title={label}
      className={({ isActive }) => `admin-sidebar-item${isActive ? " is-active" : ""}`}
    >
      <Icon size={20} />
      <span>{label}</span>
    </NavLink>
  );

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          className="admin-sidebar-backdrop"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`admin-sidebar${expanded ? " is-expanded" : ""}${mobileOpen ? " is-mobile-open" : ""}${dark ? " is-dark" : ""}`}
        aria-label="Menu quản trị"
      >
        <div className="admin-sidebar-top">
          <Link to="/" title="Về trang chủ" className="admin-sidebar-brand">
            <img src="/assets/logo-finall.png" alt="The IELTS Dictionary" />
            <span>The IELTS Dictionary</span>
          </Link>
          <div className="admin-sidebar-tools">
            <AdminThemeButton dark={dark} onToggle={onToggleTheme} />
            <button
              type="button"
              className="admin-sidebar-icon admin-sidebar-expand"
              title={expanded ? "Thu gọn menu" : "Mở rộng menu"}
              aria-label={expanded ? "Thu gọn menu" : "Mở rộng menu"}
              aria-expanded={expanded}
              onClick={onToggleExpanded}
            >
              {expanded ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
            </button>
            <button
              type="button"
              className="admin-sidebar-icon admin-sidebar-mobile-close"
              aria-label="Đóng menu"
              onClick={onCloseMobile}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="admin-sidebar-separator" role="separator" />
        <nav className="admin-sidebar-nav" aria-label="Điều hướng quản trị">
          {renderItem(dashboard)}
          {groups.map(({ key, title, items }) => {
            const closed = closedGroups.includes(key);
            const hasActive = items.some((item) => pathname.startsWith(item.to));
            return (
              <div key={key} className="flex flex-col gap-0.5">
                {/* Menu thu gọn chỉ còn biểu tượng: thay tiêu đề nhóm bằng đường kẻ và luôn hiện đủ mục. */}
                <div aria-hidden="true" className={`mx-2 my-1.5 h-px bg-[var(--admin-sidebar-line)] ${expanded ? "hidden" : "max-md:hidden"}`} />
                <button
                  type="button"
                  aria-expanded={!closed}
                  onClick={() => toggleGroup(key)}
                  className={`mt-2 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border-0 bg-transparent px-3 py-1.5 text-left text-[11px]! font-black! uppercase tracking-wide hover:bg-[var(--admin-sidebar-surface)] ${closed && hasActive ? "text-[#4f7cf7]" : "text-[var(--admin-sidebar-muted)]"} ${expanded ? "flex" : "hidden max-md:flex"}`}
                >
                  <span className="truncate">{title}</span>
                  <ChevronDown size={14} className={`shrink-0 transition-transform ${closed ? "-rotate-90" : ""}`} />
                </button>
                <div className={`flex-col gap-0.5 ${!closed ? "flex" : expanded ? "hidden" : "flex max-md:hidden"}`}>
                  {items.map(renderItem)}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-divider" />
          <div className="admin-sidebar-account">
            <div className="admin-sidebar-avatar" aria-hidden="true">
              {name.trim().charAt(0).toUpperCase() || "A"}
            </div>
            <span>{name}</span>
          </div>
          <button type="button" title="Đăng xuất" aria-label="Đăng xuất" onClick={onLogout} className="admin-sidebar-item admin-sidebar-exit">
            <LogOut size={20} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>
    </>
  );
}
