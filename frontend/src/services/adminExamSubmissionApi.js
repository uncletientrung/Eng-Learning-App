import { getAccessToken } from "./authApi";
import API_URL from "../constant/apiConfig";

// ================= EXAM SUBMISSION =================

// Lấy tất cả bài nộp
export const getAdminExamSubmissions = async (module, signal) => {
  const token = getAccessToken();

  const response = await fetch(
      `${API_URL}/${module}-attempts`,
      {
        signal,
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
  );

  if (!response.ok) {
    throw new Error("Không thể lấy danh sách bài nộp");
  }

  const data = await response.json();
  return data;
};

// Lấy chi tiết bài nộp
export const getAdminExamSubmission = async (module, id, signal) => {
  const token = getAccessToken();

  const response = await fetch(
      `${API_URL}/${module}-attempts/${id}`,
      {
        signal,
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
  );

  if (!response.ok) {
    throw new Error("Không thể lấy chi tiết bài nộp");
  }

  const data = await response.json();
  return data;
};