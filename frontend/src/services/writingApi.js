import API_URL from '../constant/apiConfig';
import { getAccessToken, logout } from './authApi';

async function getAuthorizedWritingData(path) {
  const token = getAccessToken();
  if (!token) {
    throw new Error('Vui lòng đăng nhập để xem bài Writing.');
  }

  const response = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) {
      logout();
      throw new Error('Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.');
    }
    throw new Error(data?.message || `Lỗi HTTP: ${response.status}`);
  }

  return data;
}

export function getWritingExercises() {
  return getAuthorizedWritingData('/writing-exercises');
}

export function getWritingExerciseById(id) {
  return getAuthorizedWritingData(`/writing-exercises/${id}`);
}

