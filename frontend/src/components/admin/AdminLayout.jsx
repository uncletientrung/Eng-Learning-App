import { Suspense, useCallback, useEffect, useState } from "react";
import {
  FileText,
  ClipboardList,
  LogOut,
  Menu,
} from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { getCurrentUser, logout } from "../../services/authApi";
import AdminConfirmProvider from "./AdminConfirmProvider";
import AdminSidebar from "./AdminSidebar";
import { rememberSearch } from "./useUrlState";
import "./AdminLayout.css";
import "./AdminManagement.css";

const examModules = { writing: "Writing", speaking: "Speaking", reading: "Reading", listening: "Listening", translation: "Translation" };

function AdminExamNav({ pathname }) {
  const module = pathname.split("/")[2];
  const label = examModules[module];
  if (!label) return null;
  const submissionsPath = `/admin/${module}/submissions`;
  const onSubmissions = pathname.startsWith(submissionsPath);
  const links = [
    { label: `Quản lý đề ${label}`, to: `/admin/${module}`, icon: FileText, active: !onSubmissions },
    { label: `Bài nộp ${label}`, to: submissionsPath, icon: ClipboardList, active: onSubmissions },
  ];
  return (
    <nav className="admin-section-nav" aria-label={`Điều hướng quản lý ${label}`}>
      {links.map(({ label: text, to, icon: Icon, active }) => (
        <Link key={to} to={to} aria-current={active ? "page" : undefined}><Icon size={18} aria-hidden="true" />{text}</Link>
      ))}
    </nav>
  );
}

function loadPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem("admin-dashboard") || "{}");
    const vocabulary = JSON.parse(localStorage.getItem("vocabulary-dashboard") || "{}");
    return {
      dark: typeof saved.dark === "boolean" ? saved.dark : typeof vocabulary.dark === "boolean" ? vocabulary.dark : true,
      sidebarExpanded: typeof saved.sidebarExpanded === "boolean" ? saved.sidebarExpanded : true,
    };
  } catch {
    return { dark: true, sidebarExpanded: true };
  }
}

function currentTitle(pathname) {
  if (pathname.startsWith("/admin/grammar/lessons/new")) return "Thêm bài học Grammar";
  if (pathname.startsWith("/admin/grammar/lessons/")) return "Chỉnh sửa bài học Grammar";
  if (pathname.startsWith("/admin/grammar")) {
    if (pathname.endsWith("/create")) return "Thêm danh mục Grammar";
    if (pathname.endsWith("/edit")) return "Chỉnh sửa danh mục Grammar";
    return pathname === "/admin/grammar" ? "Quản lý Grammar" : "Chi tiết Grammar";
  }
  if (pathname.startsWith("/admin/users")) {
    if (pathname.endsWith("/create")) return "Thêm người dùng";
    if (pathname.endsWith("/edit")) return "Chỉnh sửa người dùng";
    if (/\/admin\/users\/\d+/.test(pathname)) return "Chi tiết người dùng";
    return "Quản lý Users";
  }
  if (pathname.startsWith("/admin/payments")) return "Quản lý đơn hàng";
  if (pathname.startsWith("/admin/packages")) return "Quản lý gói học";
  if (pathname.startsWith("/admin/statistics")) return "Thống kê";
  if (pathname.startsWith("/admin/translation")) {
    if (pathname.startsWith("/admin/translation/submissions")) return "Bài nộp Translation";
    const noun = pathname.includes("/exercises/") ? "bài dịch" : "nhóm bài dịch";
    if (pathname.endsWith("/create")) return `Thêm ${noun}`;
    if (pathname.endsWith("/edit")) return `Chỉnh sửa ${noun}`;
    return pathname === "/admin/translation" ? "Quản lý Translation" : `Chi tiết ${noun}`;
  }
  if (pathname.startsWith("/admin/idioms")) {
    if (/^\/admin\/idioms\/\d+\/idioms\//.test(pathname)) return pathname.endsWith("/edit") ? "Chỉnh sửa thành ngữ" : "Thêm thành ngữ";
    if (pathname.endsWith("/create")) return "Thêm chủ đề thành ngữ";
    if (pathname.endsWith("/edit")) return "Chỉnh sửa chủ đề thành ngữ";
    return pathname === "/admin/idioms" ? "Quản lý Idioms" : "Chi tiết chủ đề thành ngữ";
  }
  if (pathname.startsWith("/admin/topics")) {
    if (pathname.endsWith("/create")) return "Thêm topic";
    if (pathname.endsWith("/edit")) return "Chỉnh sửa topic";
    return pathname === "/admin/topics" ? "Quản lý Topics" : "Chi tiết topic";
  }
  for (const [module, label] of [["reading", "Reading"], ["listening", "Listening"]]) {
    if (pathname.startsWith(`/admin/${module}`)) {
      if (pathname.includes("/submissions")) return `Bài nộp ${label}`;
      if (pathname.endsWith("/create")) return `Thêm nội dung ${label}`;
      if (pathname.endsWith("/edit")) return `Chỉnh sửa nội dung ${label}`;
      return pathname === `/admin/${module}` ? `Quản lý ${label}` : `Chi tiết ${label}`;
    }
  }
  if (pathname.startsWith("/admin/vocabulary")) {
    if (pathname.includes("/words/")) return pathname.endsWith("/edit") ? "Chỉnh sửa từ vựng" : "Thêm từ vựng";
    if (pathname.endsWith("/create")) return "Thêm bộ từ vựng";
    if (pathname.endsWith("/edit")) return "Chỉnh sửa bộ từ vựng";
    return pathname === "/admin/vocabulary" ? "Quản lý Vocabulary" : "Chi tiết bộ từ vựng";
  }
  if (pathname.startsWith("/admin/speaking")) {
    if (pathname.includes("/submissions")) return "Bài nộp Speaking";
    if (pathname.includes("/create")) return "Thêm đề Speaking";
    if (pathname.includes("/edit/")) return "Chỉnh sửa đề Speaking";
    if (pathname.match(/\/admin\/speaking\/\d+/)) return "Chi tiết đề Speaking";
    return "Quản lý Speaking";
  }
  if (pathname.includes("/submissions")) return "Bài nộp Writing";
  if (pathname.includes("/writing/create")) return "Thêm đề Writing";
  if (pathname.includes("/writing/edit/")) return "Chỉnh sửa đề Writing";
  if (pathname.match(/\/admin\/writing\/\d+/)) return "Chi tiết đề Writing";
  if (pathname.startsWith("/admin/writing")) return "Quản lý Writing";
  return /^\/admin\/?$/.test(pathname) ? "Dashboard" : "Không tìm thấy trang";
}

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [preferences, setPreferences] = useState(loadPreferences);
  const { dark, sidebarExpanded } = preferences;
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => { rememberSearch(location.pathname, location.search); }, [location.pathname, location.search]);
  const user = getCurrentUser();
  const title = currentTitle(location.pathname);
  const initials = (user?.name || "A").trim().charAt(0).toUpperCase();
  const toggleSidebar = useCallback(() => {
    setPreferences((previous) => ({ ...previous, sidebarExpanded: !previous.sidebarExpanded }));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("admin-dashboard", JSON.stringify(preferences));
    } catch { /* The sidebar still works when storage is unavailable. */ }
  }, [preferences]);

  useEffect(() => {
    const shortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "\\") {
        event.preventDefault();
        toggleSidebar();
      }
      if (event.key === "Escape") {
        setMobileOpen(false);
        setAccountOpen(false);
      }
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeMobile = (event) => { if (event.matches) setMobileOpen(false); };
    window.addEventListener("keydown", shortcut);
    desktop.addEventListener("change", closeMobile);
    return () => {
      window.removeEventListener("keydown", shortcut);
      desktop.removeEventListener("change", closeMobile);
    };
  }, [toggleSidebar]);

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className={`admin-layout flex h-dvh min-h-dvh w-full overflow-hidden bg-[#e9edf3] text-[#1b1d22] font-sans [&_*]:box-border [&_button]:[font:inherit] [&_a]:[font:inherit] [&_input]:[font:inherit] [&_select]:[font:inherit] [&_textarea]:[font:inherit] [&_button]:[-webkit-tap-highlight-color:transparent] [&_a]:[-webkit-tap-highlight-color:transparent] [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-[#4f7cf7] [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-[#4f7cf7] [&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-2 [&_input:focus-visible]:outline-[#4f7cf7] [&_select:focus-visible]:outline-2 [&_select:focus-visible]:outline-offset-2 [&_select:focus-visible]:outline-[#4f7cf7] [&_textarea:focus-visible]:outline-2 [&_textarea:focus-visible]:outline-offset-2 [&_textarea:focus-visible]:outline-[#4f7cf7]${dark ? " is-dark" : ""}`}>
      <AdminSidebar
        expanded={sidebarExpanded}
        onToggleExpanded={toggleSidebar}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={signOut}
        dark={dark}
        onToggleTheme={() => setPreferences((previous) => ({ ...previous, dark: !previous.dark }))}
      />

      <div className="admin-sky-page flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="admin-sky" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <span key={index} />)}</div>
        <header className="admin-header relative z-10 flex min-h-[76px] items-center justify-between gap-[18px] border-b border-[#e4e7ed] bg-white px-[30px] py-3 max-[768px]:min-h-[68px] max-[768px]:justify-start max-[768px]:gap-2.5 max-[768px]:px-[14px] max-[768px]:py-2.5">
          <button
            type="button"
            className="hidden size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#f1f3f7] text-[#1b1d22] max-[768px]:inline-flex"
            aria-label="Mở menu"
            aria-controls="admin-sidebar"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="min-w-0 [&_h1]:m-0 [&_h1]:text-lg [&_h1]:font-black max-[768px]:flex-1 [&_h1]:max-[768px]:overflow-hidden [&_h1]:max-[768px]:text-ellipsis [&_h1]:max-[768px]:whitespace-nowrap [&_h1]:max-[768px]:text-[15px]">
            <h1>{title}</h1>
          </div>
          <div className="relative">
            <button
              type="button"
              className="inline-flex items-center gap-[9px] rounded-xl bg-transparent p-1 text-inherit hover:bg-[#f1f3f7]"
              aria-label={`Tài khoản ${user?.name || "Quản trị viên"}`}
              aria-expanded={accountOpen}
              onClick={() => setAccountOpen((value) => !value)}
            >
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e7edff] text-sm font-black text-[#355fc8]">{initials}</span>
              <span className="grid text-left [&_strong]:max-w-40 [&_strong]:overflow-hidden [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_strong]:text-xs [&_small]:text-xs [&_small]:text-(--am-header-muted) max-[768px]:hidden">
                <strong>{user?.name || "Quản trị viên"}</strong>
                <small>Admin</small>
              </span>
            </button>
            {accountOpen && (
              <div className="absolute right-0 top-[calc(100%+9px)] z-30 w-[220px] rounded-[13px] border border-[#e4e7ed] bg-white p-2 shadow-[0_12px_30px_#1720331a] [&_p]:my-1 [&_p]:mx-1.5 [&_p]:overflow-hidden [&_p]:text-ellipsis [&_p]:text-[13px] [&_p]:text-(--am-header-muted) [&_button]:flex [&_button]:w-full [&_button]:items-center [&_button]:gap-2 [&_button]:rounded-[9px] [&_button]:px-[7px] [&_button]:py-[9px] [&_button]:text-left [&_button]:text-[14px] [&_button]:font-extrabold [&_button]:text-(--am-header-danger) [&_button]:hover:bg-[#f1f3f7]">
                <p>{user?.email || ""}</p>
                <button type="button" onClick={signOut}>
                  <LogOut size={16} /> Đăng xuất
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="min-h-0 min-w-0 flex-1 overflow-auto px-[30px] pb-[34px] pt-[26px] max-[768px]:px-[14px] max-[768px]:pb-7 max-[768px]:pt-[19px]">
          <div className="admin-management">
            <AdminExamNav pathname={location.pathname} />
            <AdminConfirmProvider>
              <Suspense fallback={<div className="grid min-h-[50vh] place-items-center text-sm font-bold text-[#737987]" role="status">Đang mở trang…</div>}>
                <Outlet />
              </Suspense>
            </AdminConfirmProvider>
          </div>
        </main>
      </div>
    </div>
  );
}
