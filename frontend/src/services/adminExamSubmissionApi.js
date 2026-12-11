import { getAccessToken } from "./authApi";

// ================= EXAM SUBMISSION =================

// Lấy tất cả bài nộp
export const getAdminExamSubmissions = async (module, signal) => {
  const token = getAccessToken();

  const response = await fetch(
      `http://localhost:5167/api/${module}-attempts`,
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
      `http://localhost:5167/api/${module}-attempts/${id}`,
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