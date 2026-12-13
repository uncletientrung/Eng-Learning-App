export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_ENDPOINT ||
  "http://localhost:5167"
).replace(/\/+$/, "");

const API_URL = `${API_BASE_URL}/api`;

export default API_URL;