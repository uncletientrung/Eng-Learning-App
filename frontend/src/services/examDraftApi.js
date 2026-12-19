import { getAccessToken } from "./authApi";
import API_URL from "../constant/apiConfig";

/** Lưu bài đang làm dở của một kỹ năng ("listening" hoặc "reading"). */
export default function createExamDraftApi(skill, name) {
  // Các yêu cầu chạy lần lượt để lần lưu cũ không ghi đè lần mới, kể cả khi vừa thoát ra đã vào lại.
  let queue = Promise.resolve();
  const enqueue = (task) => {
    const result = queue.then(task);
    queue = result.catch(() => {});
    return result;
  };

  const request = async (testId, mode, action, message, options = {}) => {
    const response = await fetch(
      `${API_URL}/${skill}-attempts/tests/${testId}/${action}?mode=${encodeURIComponent(mode)}`,
      {
        ...options,
        headers: {
          Authorization: `Bearer ${getAccessToken()}`,
          ...(options.body && { "Content-Type": "application/json" }),
        },
      },
    ).catch(() => { throw new Error(`${message}. Vui lòng kiểm tra kết nối mạng.`); });
    if (response.ok) return response.status === 204 ? null : response.json();
    const data = await response.json().catch(() => null);
    throw new Error(data?.message || `${message} (HTTP ${response.status})`);
  };

  const save = (testId, mode, draft, options) =>
    request(testId, mode, "in-progress", `Không thể lưu bài ${name} đang làm dở`, {
      method: "PUT",
      body: JSON.stringify(draft),
      ...options,
    });

  const get = (testId, mode) =>
    enqueue(() => request(testId, mode, "in-progress", `Không thể tải bài ${name} đang làm dở`));

  const saveInOrder = (testId, mode, draft) => enqueue(() => save(testId, mode, draft));

  // Dùng khi đóng trang: gửi ngay, trình duyệt vẫn gửi nốt sau khi trang đã đóng.
  const saveOnExit = (testId, mode, draft) => {
    save(testId, mode, draft, { keepalive: true }).catch(() => {});
  };

  const restart = (testId, mode) =>
    enqueue(() => request(testId, mode, "restart", `Không thể xóa bài ${name} đang làm dở`, { method: "POST" }));

  // Đợi các lần lưu đang chờ xong rồi mới nộp bài.
  const wait = () => queue;

  return { get, save: saveInOrder, saveOnExit, restart, wait };
}
