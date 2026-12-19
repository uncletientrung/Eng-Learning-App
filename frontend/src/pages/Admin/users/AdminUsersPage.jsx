import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader, { AdminSortButton } from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useState } from "react";
import { ArrowUpRight, Pencil, RefreshCw, Search, ShieldCheck, ShieldOff, UserPlus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { getCurrentUser } from "../../../services/authApi";
import { getAdminUsers, updateAdminUserStatus } from "../../../services/adminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";


function StatusBadge({ isActive }) {
  return (
    <span className={`admin-badge ${isActive ? "admin-badge-green" : "admin-badge-red"}`}>
      {isActive ? "Đang hoạt động" : "Đã khóa"}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "Chưa ghi nhận";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "Chưa ghi nhận"
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(date);
}

export default function AdminUsersPage() {
  const ask = useAdminConfirm();
  const location = useLocation();
  const currentUserId = Number(getCurrentUser()?.id);
  const [pageData, setPageData] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busyId, setBusyId] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const sorting = useAdminTableSort(() => { setPage(1); setError(""); });
  const { sortBy, sortDirection } = sorting;

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    getAdminUsers({ sortBy, sortDirection, page, pageSize, search: searchTerm, role, status })
      .then((data) => {
        if (active) {
          setPageData(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page, pageSize, sortBy, sortDirection, searchTerm, role, status, refreshVersion]);
  const refresh = () => {
    setLoading(true);
    setError("");
    setRefreshVersion((version) => version + 1);
  };
  const changeFilter = (setter, value) => {
    setLoading(true);
    setter(value);
    setPage(1);
  };
  const changePage = (value) => {
    setLoading(true);
    setPage(value);
  };

  async function changeStatus(user) {
    const nextIsActive = !user.isActive;
    const action = nextIsActive ? "mở khóa" : "khóa";
    if (!await ask({
      title: nextIsActive ? "Mở khóa tài khoản?" : "Khóa tài khoản?",
      message: <>Bạn có chắc muốn {action} tài khoản <strong>{user.name}</strong> (#{user.id})?</>,
      note: nextIsActive ? "Người dùng sẽ đăng nhập lại được." : "Người dùng sẽ không đăng nhập được cho đến khi được mở khóa.",
      danger: !nextIsActive,
      icon: nextIsActive ? ShieldCheck : ShieldOff,
      confirmLabel: nextIsActive ? "Mở khóa" : "Khóa tài khoản",
    })) return;

    setBusyId(user.id);
    setError("");
    setNotice("");
    try {
      await updateAdminUserStatus(user.id, nextIsActive);
      setNotice(`Đã ${action} tài khoản ${user.name}.`);
      setLoading(true);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="
        mb-[22px] flex items-start justify-between gap-4 [&_p]:mt-[5px] [&_p]:mb-0 [&_p]:text-[13px]
        [&_p]:text-[#6b7080] max-[760px]:mb-4 max-[760px]:items-stretch
        max-[760px]:flex-col
      ">
        <div>
          <AdminPageTitle title="Quản lý Users" />
        </div>
        <Link className="admin-list-create" to="/admin/users/create"><UserPlus size={20} /> Thêm người dùng</Link>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />
      {error && (
        <div className="
          mb-[13px] rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-[15px]
          py-[13px] text-[15px] text-[#a63240]
        " role="alert"><Toast message={error} type="error" />
          <p className="mb-2 mt-0">{error}</p>
          <button type="button" className="admin-button" onClick={refresh}><RefreshCw size={14} /> Thử lại</button>
        </div>
      )}

      <div className="
        admin-list-filters flex flex-wrap items-center
        [&>select]:max-[760px]:min-w-[calc(50%-5px)]
        [&>select]:max-[760px]:flex-[1_1_130px]
      ">
        <label>
          <Search size={20} />
          <input
            value={search}
            onChange={(event) => { setLoading(true); setSearch(event.target.value); setPage(1); }}
            placeholder="Tìm tên, username, email hoặc số điện thoại..."
            aria-label="Tìm kiếm người dùng"
          />
        </label>
        <select value={role} onChange={(event) => changeFilter(setRole, event.target.value)} aria-label="Lọc theo vai trò">
          <option value="">Tất cả vai trò</option>
          {(pageData?.roles || []).map((item) => <option value={item} key={item}>{item}</option>)}
        </select>
        <select value={status} onChange={(event) => changeFilter(setStatus, event.target.value)} aria-label="Lọc theo trạng thái">
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="INACTIVE">Đã khóa</option>
        </select>
      </div>

      <section className="admin-list-table-wrap">
        {loading ? (
          <div className="admin-list-empty" role="status">Đang tải người dùng...</div>
        ) : pageData?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "7.5%" }} />
                  <col style={{ width: "17.5%" }} />
                  <col style={{ width: "20.5%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "14.5%" }} />
                  <col style={{ width: "19%" }} />
                  <col style={{ width: "15%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                    <AdminSortHeader column="name" {...sorting}>Người dùng</AdminSortHeader>
                    <th scope="col" aria-sort={["email", "phone"].includes(sortBy) ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}>
                      <div className="admin-sort-pair">
                        <AdminSortButton column="email" {...sorting}>Email</AdminSortButton>
                        <AdminSortButton column="phone" {...sorting}>Điện thoại</AdminSortButton>
                      </div>
                    </th>
                    <th scope="col">Vai trò</th>
                    <th scope="col">Trạng thái</th>
                    <AdminSortHeader column="activity" {...sorting}>Hoạt động</AdminSortHeader>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.items.map((user) => {
                    const activity = user.activity || {};
                    const attemptCount = ["writingAttempts", "readingAttempts", "listeningAttempts", "speakingAttempts", "translationAttempts"]
                      .reduce((sum, key) => sum + (activity[key] || 0), 0);
                    const progressCount = (activity.vocabularyProgressItems || 0) + (activity.translationProgressItems || 0);
                    return (
                      <tr key={user.id}>
                        <td className="admin-list-id">#{user.id}</td>
                        <td>
                          <Link className="admin-list-name" to={`/admin/users/${user.id}`}>{user.name}</Link>
                          <span className="admin-list-sub">@{user.username}</span>
                        </td>
                        <td>{user.email}<span className="admin-list-sub">{user.phone || "Chưa có số điện thoại"}</span></td>
                        <td><span className="admin-badge">{user.role}</span></td>
                        <td><StatusBadge isActive={user.isActive} /></td>
                        <td><span className="admin-list-strong">{attemptCount} lượt làm</span><span className="admin-list-sub">{progressCount} mục tiến độ · {user.currentStreak} ngày streak</span><span className="admin-list-sub">Học gần nhất: {formatDate(user.lastStudyDate)}</span></td>
                        <td>
                          <AdminRowActions>
                            <Link to={`/admin/users/${user.id}`}>Xem chi tiết <ArrowUpRight size={14} /></Link>
                            <Link to={`/admin/users/${user.id}/edit`}><Pencil size={13} /> Sửa</Link>
                            {user.id !== currentUserId && <button type="button" disabled={busyId === user.id} onClick={() => changeStatus(user)}>{user.isActive ? <><ShieldOff size={13} /> Khóa</> : <><ShieldCheck size={13} /> Mở khóa</>}</button>}
                          </AdminRowActions>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} totalCount={(pageData?.totalCount || 0)} disabled={loading} onChange={(nextPage, nextSize) => { setPageSize(nextSize); changePage(nextPage); }} />
          </>
        ) : (
          <div className="admin-list-empty">
            <strong className="mb-1 block text-[#1b1d22]">Không tìm thấy người dùng</strong>
            Thử thay đổi từ khóa hoặc bộ lọc.
          </div>
        )}
      </section>
    </div>
  );
}
