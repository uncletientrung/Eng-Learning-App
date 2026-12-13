import API_URL from "../constant/apiConfig";
import { getAccessToken, logout } from "./authApi";

async function request(path, options = {}) {
  const token = getAccessToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) logout();
    const error = new Error(data?.message || `Yêu cầu thất bại (HTTP ${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function queryString(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) search.set(key, value);
  });
  const serialized = search.toString();
  return serialized ? `?${serialized}` : "";
}

export const getPaymentPlans = () => request("/payments/plans");
export const getMyPaymentOverview = (options = {}) => request("/payments/me", options);
export const createPaymentOrder = (planCode) =>
  request("/payments/orders", {
    method: "POST",
    body: JSON.stringify({ planCode }),
  });
export const getPaymentSimulation = (orderId) =>
  request(`/payments/simulator/orders/${orderId}`);
export const getAdminPaymentOrders = (status) =>
  request(`/admin/payments/orders${queryString({ status })}`);
export const getAdminUserPaymentOrders = (userId) =>
  request(`/admin/payments/users/${userId}/orders`);
export const reviewAdminPaymentOrder = (orderId, status, note = "") =>
  request(`/admin/payments/orders/${orderId}/review`, {
    method: "PATCH",
    body: JSON.stringify({ status, note }),
  });
