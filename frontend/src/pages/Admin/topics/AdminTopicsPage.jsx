import Toast from "../../../components/ui/Toast";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import AdminSortHeader from "../../../components/admin/AdminSortHeader";
import useAdminTableSort from "../../../components/admin/useAdminTableSort";
import AdminPagination from "../../../components/admin/AdminPagination";
import AdminRowActions from "../../../components/admin/AdminRowActions";
import { useEffect, useState } from "react";
import { ArrowUpRight, Eye, EyeOff, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { deleteAdminTopic, getAdminTopics, updateAdminTopicStatus } from "../../../services/adminApi";
import { getAdminImageSrc } from "../../../components/admin/adminUtils";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import TopicStatusBadge from "./TopicStatusBadge";
import { TOPIC_MODULES, getUsageTotal, moduleLabel, topicButtonClass } from "./adminTopicUtils";


export default function AdminTopicsPage() {
  const ask = useAdminConfirm();
  const location = useLocation();
  const [pageData, setPageData] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [moduleType, setModuleType] = useState("");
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
    getAdminTopics({ sortBy, sortDirection,
      page,
      pageSize,
      search: searchTerm,
      moduleType,
      isActive: status === "" ? "" : status === "ACTIVE",
    })
      .then((data) => { if (active) setPageData(data); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, pageSize, sortBy, sortDirection, searchTerm, moduleType, status, refreshVersion]);

  async function changeStatus(topic) {
    const nextActive = !topic.isActive;
    setBusyId(topic.id);
    setError("");
    setNotice("");
    try {
      await updateAdminTopicStatus(topic.id, nextActive);
      setNotice(nextActive ? `Đã hiển thị lại topic "${topic.name}".` : `Đã ẩn topic "${topic.name}".`);
      setRefreshVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.message);
      setLoading(false);
    } finally {
      setBusyId(null);
    }
  }

  async function removeTopic(topic) {
    if (!await ask({
      title: "Xóa topic?",
      message: <>Bạn có chắc muốn xóa <strong>{topic.name}</strong> (#{topic.id})?</>,
      note: "Topic sẽ không còn hiển thị với quản trị viên và học viên. Thao tác này không thể hoàn tác.",
    })) return;
    setBusyId(topic.id);
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await deleteAdminTopic(topic.id);
      setNotice("Đã xóa topic.");
      if (page > 1 && pageData?.items.length === 1) {
        setPage((current) => current - 1);
      } else {
        setRefreshVersion((version) => version + 1);
      }
    } catch (requestError) {
      setError(requestError.message);
      setLoading(false);
    } finally {
      setBusyId(null);
    }
  }
  const moduleOptions = pageData?.moduleTypes?.length
    ? pageData.moduleTypes.map((value) => ({ value, label: moduleLabel(value) }))
    : TOPIC_MODULES;
  const changeFilter = (setter, value) => {
    setLoading(true);
    setError("");
    setter(value);
    setPage(1);
  };
  const changePage = (value) => {
    setLoading(true);
    setError("");
    setPage(value);
  };
  const refresh = () => {
    setLoading(true);
    setError("");
    setRefreshVersion((version) => version + 1);
  };

  return (
    <div>
      <div
        className="
          mb-5.5 flex items-start justify-between gap-4
          max-[760px]:mb-4 max-[760px]:items-stretch
          max-[760px]:flex-col
        "
      >
        <AdminPageTitle title="Quản lý Topics" />
        <Link className="admin-list-create" to="/admin/topics/create">
          <Plus size={20} />
          Thêm topic
        </Link>
      </div>

      <Toast message={notice} onClose={() => setNotice("")} />

      {error && (
        <div
          className="
            mb-3.25 rounded-xl border border-[#f1c1c5]
            bg-[#fff4f5] px-3.75 py-3.25 text-[15px] text-[#a63240]
            [&_p]:mb-2 [&_p]:mt-0
          "
          role="alert"
        ><Toast message={error} type="error" />
          <p>{error}</p>
          <button type="button" className={topicButtonClass.outline} onClick={refresh}>
            <RefreshCw size={14} />
            Thử lại
          </button>
        </div>
      )}

      <div
        className="
          admin-list-filters
          [&>select]:max-[760px]:min-w-[calc(50%-5px)]
          [&>select]:max-[760px]:flex-[1_1_130px]
        "
      >
        <label>
          <Search size={20} />
          <input
            value={search}
            maxLength={255}
            onChange={(event) => changeFilter(setSearch, event.target.value)}
            placeholder="Tìm tên hoặc mô tả topic..."
            aria-label="Tìm kiếm topic"
          />
        </label>

        <select
         
          value={moduleType}
          onChange={(event) => changeFilter(setModuleType, event.target.value)}
          aria-label="Lọc theo module"
        >
          <option value="">Tất cả module</option>
          {moduleOptions.map((module) => (
            <option value={module.value} key={module.value}>{module.label}</option>
          ))}
        </select>

        <select
         
          value={status}
          onChange={(event) => changeFilter(setStatus, event.target.value)}
          aria-label="Lọc theo trạng thái"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang dùng</option>
          <option value="INACTIVE">Đã ẩn</option>
        </select>
      </div>

      <section className="admin-list-table-wrap">
        {loading ? (
          <div className="admin-list-empty" role="status">
            Đang tải topic...
          </div>
        ) : pageData?.items?.length ? (
          <>
            <div className="w-full overflow-x-auto">
              <table className="admin-data-table">
                <colgroup>
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "28%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "11%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "28%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <AdminSortHeader column="id" {...sorting}>ID</AdminSortHeader>
                    <AdminSortHeader column="name" {...sorting}>Topic</AdminSortHeader>
                    <th scope="col">Module</th>
                    <AdminSortHeader column="usage" {...sorting}>Nội dung</AdminSortHeader>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.items.map((topic) => {
                    const usageTotal = getUsageTotal(topic.usage);
                    const imageSrc = getAdminImageSrc(topic.imageURL);
                    return (
                      <tr key={topic.id}>
                        <td className="admin-list-id">#{topic.id}</td>
                        <td>
                          <div className="flex items-center gap-3.5">
                            {imageSrc ? (
                              <img
                                className="size-13 shrink-0 rounded-xl border border-[#e4e7ed] object-cover"
                                src={imageSrc}
                                alt=""
                                loading="lazy"
                              />
                            ) : (
                              <span
                                className="
                                  inline-flex size-13 shrink-0 items-center justify-center
                                  rounded-xl bg-[#e7edff] text-xl font-black text-[#355fc8]
                                "
                                aria-hidden="true"
                              >
                                {topic.name.trim().charAt(0).toUpperCase() || "T"}
                              </span>
                            )}
                            <Link
                              className="admin-list-name min-w-0"
                              to={`/admin/topics/${topic.id}`}
                            >
                              {topic.name}
                            </Link>
                          </div>
                        </td>
                        <td><span className="admin-badge">{moduleLabel(topic.moduleType)}</span></td>
                        <td><span className="admin-badge">{usageTotal} mục</span></td>
                        <td><TopicStatusBadge isActive={topic.isActive} /></td>
                        <td>
                          <AdminRowActions>
                            <Link
                              to={`/admin/topics/${topic.id}`}
                            >
                              Xem chi tiết
                              <ArrowUpRight size={14} />
                            </Link>
                            <Link
                              to={`/admin/topics/${topic.id}/edit`}
                            >
                              <Pencil size={13} />
                              Sửa
                            </Link>
                            <button
                              type="button"
                              disabled={busyId === topic.id}
                              onClick={() => changeStatus(topic)}
                            >
                              {topic.isActive ? <EyeOff size={13} /> : <Eye size={13} />}
                              {topic.isActive ? "Ẩn" : "Hiện"}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === topic.id || usageTotal > 0}
                              title={usageTotal > 0
                                ? "Topic đang có nội dung, hãy ẩn thay vì xóa"
                                : undefined}
                              onClick={() => removeTopic(topic)}
                            >
                              <Trash2 size={13} />
                              Xóa
                            </button>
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
            <strong className="mb-1 block text-[#1b1d22]">Không tìm thấy topic</strong>
            Thử đổi bộ lọc hoặc tạo topic mới.
          </div>
        )}
      </section>
    </div>
  );
}
