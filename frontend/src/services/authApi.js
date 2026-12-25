import API_URL from "../constant/apiConfig";

const ACCESS_TOKEN_KEY = "accessToken";
const USER_KEY = "authUser";
const AUTH_STORAGE_MIGRATED_KEY = "authStorageMigrated";

function migrateLegacyAuthStorage() {
  if (localStorage.getItem(AUTH_STORAGE_MIGRATED_KEY) === "true") {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    return;
  }

  const legacyToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  const legacyUser = sessionStorage.getItem(USER_KEY);

  if (!localStorage.getItem(ACCESS_TOKEN_KEY) && legacyToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, legacyToken);
  }
  if (!localStorage.getItem(USER_KEY) && legacyUser) {
    localStorage.setItem(USER_KEY, legacyUser);
  }

  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.setItem(AUTH_STORAGE_MIGRATED_KEY, "true");
}

migrateLegacyAuthStorage();

export async function Register(fullname,email,password) {

  const response = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({fullname, email, password }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || Object.values(data?.errors || {}).flat()[0] || `Lỗi HTTP: ${response.status}`);
  }
  return data

}


export async function forgotPassword(email) {
  const response = await fetch(`${API_URL}/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });
  const text = await response.text();

  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  }
  catch {
    data = {};
  }
  if (!response.ok) {
    throw new Error(data.message || "Gửi yêu cầu thất bại");
  }
  return data;
}


export async function resetPassword(email, token, newPassword) {
  const response = await fetch(`${API_URL}/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      token,
      newPassword
    }),
  });
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  }
  catch {
    data = {};
  }
  if (!response.ok) {
    throw new Error(data.message || "Gửi yêu cầu thất bại");
  }
  return data;
}
export async function GoogleLogin(){
  const response = await fetch(`${API_URL}/auth/oauth2/google/callback`,
      {
        method: "GET",
        credentials: "include"
      }
      )
  const data = await response.json();
  localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  window.dispatchEvent(new Event("auth-changed"));
  return data;
}
export async function login(email, password) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || `Lỗi HTTP: ${response.status}`);
  }

  if (!data?.accessToken) {
    throw new Error("Phản hồi đăng nhập không có access token.");
  }

  localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  window.dispatchEvent(new Event("auth-changed"));
  return data;
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function logout() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event("auth-changed"));
}

export function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); }
  catch { return null; }
}

async function profileRequest(method, body, signal) {
  const token = getAccessToken();
  const response = await fetch(`${API_URL}/me/profile`, {
    method, signal,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && getAccessToken() === token) logout();
    throw new Error(data?.message || Object.values(data?.errors || {}).flat()[0] || "Không thể cập nhật thông tin tài khoản. Vui lòng thử lại.");
  }
  if (getAccessToken() !== token) throw new Error("Phiên đăng nhập đã thay đổi. Vui lòng mở lại trang.");
  if (!signal?.aborted) {
    localStorage.setItem(USER_KEY, JSON.stringify({ ...getCurrentUser(), ...data }));
    window.dispatchEvent(new Event("auth-changed"));
  }
  return data;
}

export const getMyProfile = (signal) => profileRequest("GET", undefined, signal);
export const updateMyProfile = (profile) => profileRequest("PUT", profile);

export function getTokenExpiresAt(token = getAccessToken()) {
  try {
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=")));
    return typeof exp === "number" ? exp * 1000 : 0;
  } catch { return 0; }
}

export function getAuthenticatedToken() {
  const token = getAccessToken();
  return getTokenExpiresAt(token) > Date.now() ? token : null;
}

export function subscribeAuth(callback) {
  window.addEventListener("auth-changed", callback);
  const handleStorage = (event) => {
    if (event.storageArea !== localStorage) return;
    if (event.key === null || (event.key === ACCESS_TOKEN_KEY && event.newValue === null)) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    }
    if (event.key === null || event.key === ACCESS_TOKEN_KEY || event.key === USER_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener("auth-changed", callback);
    window.removeEventListener("storage", handleStorage);
  };
}

// Token hết hạn thì đăng xuất hẳn (xoá cả authUser) để giao diện không còn hiện
// "đang đăng nhập" trong khi API đã từ chối token.
const MAX_TIMER_DELAY = 2_147_483_647;
let expiryTimer = null;

function logoutIfExpired() {
  const token = getAccessToken();
  if (token && getTokenExpiresAt(token) <= Date.now()) {
    logout();
    return true;
  }
  return false;
}

function scheduleExpiryLogout() {
  clearTimeout(expiryTimer);
  expiryTimer = null;
  if (logoutIfExpired()) return;
  const token = getAccessToken();
  if (!token) return;
  const delay = Math.min(getTokenExpiresAt(token) - Date.now() + 1000, MAX_TIMER_DELAY);
  expiryTimer = setTimeout(scheduleExpiryLogout, delay);
}

scheduleExpiryLogout();
window.addEventListener("auth-changed", scheduleExpiryLogout);
window.addEventListener("storage", (event) => {
  if (event.storageArea === localStorage && (event.key === null || event.key === ACCESS_TOKEN_KEY)) scheduleExpiryLogout();
});
// Máy ngủ hoặc tab bị treo có thể làm hẹn giờ chạy trễ: kiểm tra lại khi quay lại trang.
window.addEventListener("focus", logoutIfExpired);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") logoutIfExpired();
});
