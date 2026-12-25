import { useEffect, useState } from "react";
import { Receipt, ShoppingBag, Users, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import AdminPageTitle from "../../../components/admin/AdminPageTitle";
import AdminBreadcrumb from "../../../components/admin/AdminBreadcrumb";
import { getAdminStatistics } from "../../../services/paymentApi";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";

const PERIODS = [
  ["LAST_7_DAYS", "7 ngày gần nhất"],
  ["MONTH", "Tháng"],
  ["QUARTERS", "Quý"],
  ["YEAR", "Năm"],
];
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);
const TODAY = new Date();
const YEARS = Array.from({ length: 5 }, (_, index) => TODAY.getFullYear() - index);

const formatNumber = (value) => new Intl.NumberFormat("vi-VN").format(value);
const formatAmount = (value) => `${formatNumber(value)}đ`;
const formatShort = (value) =>
  new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 }).format(value);

/** Mốc trục tung tròn số: trả về giá trị lớn nhất và các vạch chia đều. */
function axisFor(max) {
  if (max <= 0) return { top: 1, ticks: [0] };
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((value) => value >= rough);
  const count = Math.ceil(max / step);
  return { top: step * count, ticks: Array.from({ length: count + 1 }, (_, index) => index * step) };
}

function RevenueChart({ buckets, labelPrefix }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const max = Math.max(0, ...buckets.map((bucket) => bucket.revenue));
  const { top, ticks } = axisFor(max);
  const maxIndex = max > 0 ? buckets.findIndex((bucket) => bucket.revenue === max) : -1;
  // Đường nối đỉnh các cột: toạ độ theo % để tự co giãn cùng biểu đồ.
  const linePoints = buckets
    .map((bucket, index) => `${((index + 0.5) / buckets.length) * 100},${100 - (bucket.revenue / top) * 100}`)
    .join(" ");

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[560px] pt-14">
        <div className="relative ml-14 h-56">
          {ticks.map((tick) => (
            <div key={tick} className="absolute inset-x-0 border-t border-[#e4e7ed]" style={{ bottom: `${(tick / top) * 100}%` }}>
              <span className="absolute right-full -translate-y-1/2 pr-2 text-[13px] tabular-nums text-[#6b7080]">{formatShort(tick)}</span>
            </div>
          ))}
          <div className="absolute inset-0 flex">
            {buckets.map((bucket, index) => {
              const height = (bucket.revenue / top) * 100;
              return (
                <div
                  key={bucket.label}
                  tabIndex={0}
                  role="img"
                  aria-label={`${labelPrefix}${bucket.label}: ${formatAmount(bucket.revenue)}, ${bucket.orderCount} đơn`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(index)}
                  onBlur={() => setActiveIndex(null)}
                  className={`relative flex flex-1 items-end justify-center px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-[#4f7cf7] ${activeIndex === index ? "bg-[#4f7cf7]/8" : ""}`}
                >
                  <div className="w-full max-w-6 rounded-t bg-[#4f7cf7]" style={{ height: `${height}%` }} />
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 z-[1] size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#eb6834] ring-2 ring-white"
                    style={{ bottom: `${height}%` }}
                  />
                  {activeIndex === null && index === maxIndex && (
                    <span className="absolute whitespace-nowrap text-[13px] font-extrabold text-[#1b1d22]" style={{ bottom: `calc(${height}% + 8px)` }}>
                      {formatShort(bucket.revenue)}
                    </span>
                  )}
                  {activeIndex === index && (
                    <div
                      className={`pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-[#e4e7ed] bg-white px-3 py-2 text-left text-[14px] shadow-lg ${index === 0 ? "left-0" : index === buckets.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2"}`}
                      style={{ bottom: `calc(${height}% + 6px)` }}
                    >
                      <span className="block text-[#6b7080]">{labelPrefix}{bucket.label}</span>
                      <strong className="block text-[15px] font-extrabold text-[#1b1d22]">{formatAmount(bucket.revenue)}</strong>
                      <span className="block text-[#6b7080]">{bucket.orderCount} đơn</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={linePoints} fill="none" stroke="#eb6834" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div className="ml-14 mt-2 flex">
          {buckets.map((bucket) => (
            <span key={bucket.label} className="flex-1 truncate text-center text-[13px] text-[#6b7080]">{bucket.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function TopTable({ title, headers, rows }) {
  return (
    <section className="admin-list-table-wrap">
      <h3 className="m-0 px-7 pb-2 pt-6 text-[22px] font-extrabold">{title}</h3>
      {rows.length === 0 ? (
        <p className="admin-list-empty">Chưa có đơn thanh toán trong kỳ này.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-data-table is-compact">
            <thead>
              <tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((cells, rank) => (
                <tr key={cells[0].key}>
                  <td>{rank + 1}</td>
                  {cells.map((cell) => <td key={cell.key}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function AdminStatisticsPage() {
  const [period, setPeriod] = useState("MONTH");
  const [month, setMonth] = useState(TODAY.getMonth() + 1);
  const [year, setYear] = useState(TODAY.getFullYear());
  const [result, setResult] = useState({ key: null, data: null, error: "" });
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [showTable, setShowTable] = useState(false);

  // Chỉ gửi những lựa chọn mà kỳ đang xem thực sự dùng.
  const needsYear = period !== "LAST_7_DAYS";
  const needsMonth = period === "MONTH";
  const requestYear = needsYear ? year : undefined;
  const requestMonth = needsMonth ? month : undefined;
  const requestKey = `${period}-${requestYear}-${requestMonth}-${refreshVersion}`;

  useEffect(() => {
    let active = true;
    const key = `${period}-${requestYear}-${requestMonth}-${refreshVersion}`;
    getAdminStatistics({ period, year: requestYear, month: requestMonth })
      .then((data) => { if (active) setResult({ key, data, error: "" }); })
      .catch((requestError) => { if (active) setResult((previous) => ({ key, data: previous.data, error: requestError.message })); });
    return () => { active = false; };
  }, [period, requestYear, requestMonth, refreshVersion]);

  const loading = result.key !== requestKey;
  const data = result.data;
  const summary = data?.summary;
  const tiles = [
    { label: "Doanh thu", value: summary && formatAmount(summary.revenue), icon: Wallet },
    { label: "Đơn đã thanh toán", value: summary && formatNumber(summary.orderCount), icon: Receipt },
    { label: "Khách đã mua", value: summary && formatNumber(summary.customerCount), icon: Users },
    { label: "Trung bình mỗi đơn", value: summary && formatAmount(summary.averageOrderValue), icon: ShoppingBag },
  ];

  const labelPrefix = data?.period === "MONTH" ? "Ngày " : "";

  return (
    <div>
      <AdminBreadcrumb items={[{ label: "Thống kê" }]} />
      <div className="mb-6">
        <div>
          <AdminPageTitle title="Thống kê" />
          <p className="mt-1 text-[15px] text-[#6b7080]">{loading ? "Đang tải số liệu..." : data?.rangeLabel}</p>
        </div>
      </div>

      <AdminErrorBox message={loading ? "" : result.error} onRetry={() => setRefreshVersion((version) => version + 1)} />

      {!data ? (
        loading && <div role="status" className="admin-detail-card admin-list-empty">Đang tải thống kê...</div>
      ) : (
        <div className={loading ? "opacity-55" : ""}>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {tiles.map(({ label, value, icon: Icon }) => (
              <div key={label} className="admin-detail-card">
                <div className="flex items-center justify-between gap-2 text-[14px] font-bold text-[#6b7080]">
                  {label}
                  <Icon size={16} className="shrink-0 text-[#4f7cf7]" aria-hidden="true" />
                </div>
                <strong className="mt-2 block text-[28px] font-black">{value}</strong>
              </div>
            ))}
          </div>

          <div className="admin-list-filters">
            <select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Chọn kỳ thống kê">
              {PERIODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            {needsMonth && (
              <select value={month} onChange={(event) => setMonth(Number(event.target.value))} aria-label="Chọn tháng">
                {MONTHS.map((value) => <option key={value} value={value}>Tháng {value}</option>)}
              </select>
            )}
            {needsYear && (
              <select value={year} onChange={(event) => setYear(Number(event.target.value))} aria-label="Chọn năm">
                {YEARS.map((value) => <option key={value} value={value}>Năm {value}</option>)}
              </select>
            )}
          </div>

          <section className="admin-detail-card mb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 text-[22px] font-extrabold">Doanh thu · {data.rangeLabel}</h3>
              <button type="button" aria-pressed={showTable} onClick={() => setShowTable((value) => !value)} className="admin-button is-small">
                {showTable ? "Xem biểu đồ" : "Xem dạng bảng"}
              </button>
            </div>
            {showTable ? (
              <div className="mt-3 overflow-x-auto">
                <table className="admin-data-table is-compact">
                  <thead><tr><th scope="col">Mốc thời gian</th><th scope="col">Doanh thu</th><th scope="col">Số đơn</th></tr></thead>
                  <tbody>
                    {data.buckets.map((bucket) => (
                      <tr key={bucket.label}>
                        <td>{labelPrefix}{bucket.label}</td>
                        <td className="tabular-nums">{formatAmount(bucket.revenue)}</td>
                        <td className="tabular-nums">{bucket.orderCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <RevenueChart key={data.rangeLabel} buckets={data.buckets} labelPrefix={labelPrefix} />
            )}
          </section>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <TopTable
              title="Top gói học bán chạy"
              headers={["#", "Gói học", "Lượt mua", "Doanh thu"]}
              rows={data.topPackages.map((item) => [
                <strong key={item.planCode} className="font-extrabold text-[#355fc8]">{item.planName}</strong>,
                <span key="count">{item.orderCount}</span>,
                <span key="revenue" className="font-extrabold">{formatAmount(item.revenue)}</span>,
              ])}
            />
            <TopTable
              title="Top khách hàng mua nhiều"
              headers={["#", "Khách hàng", "Số đơn", "Đã chi"]}
              rows={data.topCustomers.map((item) => [
                <div key={item.userId}>
                  <Link className="font-extrabold! text-[#355fc8] hover:underline" to={`/admin/users/${item.userId}`}>{item.userName}</Link>
                  <span className="mt-0.5 block text-[13px] text-slate-500">{item.email}</span>
                </div>,
                <span key="count">{item.orderCount}</span>,
                <span key="spent" className="font-extrabold">{formatAmount(item.spent)}</span>,
              ])}
            />
          </div>
        </div>
      )}
    </div>
  );
}
