import Toast from "../ui/Toast";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { getAuthenticatedToken, subscribeAuth } from "../../services/authApi";
import { getMyPaymentOverview } from "../../services/paymentApi";

export default function RequireSubscription({ skill }) {
  const token = useSyncExternalStore(subscribeAuth, getAuthenticatedToken, () => null);
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const [accessState, setAccessState] = useState({ status: "loading" });

  useEffect(() => {
    if (!token) return undefined;

    const controller = new AbortController();

    getMyPaymentOverview({ signal: controller.signal })
      .then((overview) => {
        setAccessState({
          status: "ready",
          allowed: overview.isAdmin || overview.allowedSkills?.includes(skill),
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setAccessState({ status: "error", message: error.message });
        }
      });

    return () => controller.abort();
  }, [attempt, skill, token]);

  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (accessState.status === "loading") {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <p role="status" className="text-slate-700">Đang kiểm tra quyền truy cập...</p>
      </main>
    );
  }

  if (accessState.status === "error") {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <section className="max-w-lg rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Không thể kiểm tra gói học</h1>
          <p role="alert" className="mt-2 text-sm text-red-700"><Toast message={accessState.message} type="error" />{accessState.message}</p>
          <button
            type="button"
            className="mt-5 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
            onClick={() => {
              setAccessState({ status: "loading" });
              setAttempt((current) => current + 1);
            }}
          >
            Thử lại
          </button>
        </section>
      </main>
    );
  }

  if (!accessState.allowed) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <section className="max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Tính năng cần gói Premium</h1>
          <p className="mt-2 text-slate-600">
            Gói hiện tại chưa bao gồm kỹ năng này hoặc đã hết hạn. Chọn gói phù hợp để tiếp tục học.
          </p>
          <Link
            to="/premium"
            className="mt-5 inline-flex rounded-lg bg-amber-300 px-5 py-3 font-bold text-slate-900"
          >
            Xem các gói Premium
          </Link>
        </section>
      </main>
    );
  }

  return <Outlet />;
}
