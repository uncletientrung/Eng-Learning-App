import OrderCalendar from "../../components/admin/dashboard/OrderCalendar";
import RecentOrdersCard from "../../components/admin/dashboard/RecentOrdersCard";
import RevenueHero from "../../components/admin/dashboard/RevenueHero";
import SkillsCard from "../../components/admin/dashboard/SkillsCard";
import TopLearnersCard from "../../components/admin/dashboard/TopLearnersCard";
import TopPackagesCard from "../../components/admin/dashboard/TopPackagesCard";
import UsersCard from "../../components/admin/dashboard/UsersCard";
import { loadStatistics, useRequest, vietnamToday } from "../../components/admin/dashboard/dashboardData";
import { getAdminDashboard } from "../../services/adminApi";
import { getCurrentUser } from "../../services/authApi";
import { getAdminPaymentOrders } from "../../services/paymentApi";

const loadDashboard = () => getAdminDashboard();
const loadPaidOrders = () => getAdminPaymentOrders("PAID");

export default function AdminDashboardPage() {
  const today = vietnamToday();
  const month = Number(today.slice(5, 7));
  const dashboard = useRequest(loadDashboard);
  const orders = useRequest(loadPaidOrders);
  const todayStatistics = useRequest(loadStatistics, "TODAY");
  const weekStatistics = useRequest(loadStatistics, "LAST_7_DAYS");
  const monthStatistics = useRequest(loadStatistics, "MONTH");

  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-5 @2xl:grid-cols-2 @min-[60rem]:grid-cols-3">
        <RevenueHero userName={getCurrentUser()?.name || "admin"} today={today} requests={{ TODAY: todayStatistics, LAST_7_DAYS: weekStatistics, MONTH: monthStatistics }} />
        <UsersCard request={dashboard} />
        <OrderCalendar today={today} />
        <TopPackagesCard request={monthStatistics} month={month} />
        <TopLearnersCard request={dashboard} />
        <RecentOrdersCard request={orders} monthRequest={monthStatistics} month={month} />
        <SkillsCard request={dashboard} />
      </div>
    </div>
  );
}
