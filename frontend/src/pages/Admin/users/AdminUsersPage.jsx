import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader, { AdminSortButton } from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useState } from "react";
import { ArrowUpRight, Pencil, ShieldCheck, ShieldOff, UserPlus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { getCurrentUser } from "../../../services/authApi";
import { getAdminUsers, updateAdminUserStatus } from "../../../services/adminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import useUrlState from "../../../components/admin/useUrlState";
import useAdminQuery from "../../../components/admin/useAdminQuery";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { SearchFilter } from "../../../components/admin/AdminSubmissionFilters";
import { pageHeaderClass } from "../../../components/admin/adminUtils";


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
  const [page, setPage] = useUrlState("page", 1);
  const [pageSize, setPageSize] = useUrlState("pageSize", 10);
  const [search, setSearch] = useUrlState("search", "");
  const [role, setRole] = useUrlState("role", "");
  const [status, setStatus] = useUrlState("status", "");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busyId, setBusyId] = useState(null);

  const sorting = useAdminTableSort(() => { setPage(1); setActionError(""); });
  const { sortBy, sortDirection } = sorting;

  const { data: pageData, error: loadError, loading, reload } = useAdminQuery(getAdminUsers, { sortBy, sortDirection, page, pageSize, search, role, status });
  const error = actionError || loadError;

  const refresh = () => {
    setActionError("");
    reload();
  };
  const changeFilter = (setter, value) => {
    setActionError("");
    setter(value);
    setPage(1);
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
    setActionError("");
    setNotice("");
    try {
      await updateAdminUserStatus(user.id, nextIsActive);
      setNotice(`Đã ${action} tài khoản ${user.name}.`);
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Users" }]} />
      <div className={pageHeaderClass}>
        <div>
          <AdminPageTitle title="Quản lý Users" />
        </div>
        <Link className="admin-list-create" to="/admin/users/create"><UserPlus size={20} /> Thêm người dùng</Link>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />
      <AdminErrorBox message={error} onRetry={refresh} />

      <div className="
        admin-list-filters flex flex-wrap items-center
        [&>select]:max-[760px]:min-w-[calc(50%-5px)]
        [&>select]:max-[760px]:flex-[1_1_130px]
      ">
        <SearchFilter label="Tìm kiếm người dùng" placeholder="Tìm tên, username, email hoặc số điện thoại..." value={search} onSearch={(value) => changeFilter(setSearch, value)} />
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

      {(loading || pageData) && <section className="admin-list-table-wrap">
        {loading && !pageData ? (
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
            <AdminPagination page={page} pageSize={pageSize} totalCount={(pageData?.totalCount || 0)} disabled={loading} onChange={(nextPage, nextSize) => { setPageSize(nextSize); setPage(nextPage); }} />
          </>
        ) : (
          <div className="admin-list-empty">
            <strong className="mb-1 block text-[#1b1d22]">Không tìm thấy người dùng</strong>
            Thử thay đổi từ khóa hoặc bộ lọc.
          </div>
        )}
      </section>}
    </div>
  );
}
