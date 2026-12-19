import { useEffect, useSyncExternalStore } from "react";
import { getListeningTest } from "../../../services/listeningAdminApi.js";

// Giữ dữ liệu đã tải khi chuyển giữa các trang quản lý Listening, để trang sau có nội dung ngay và không bị nháy.
// Mỗi trang vẫn tải lại từ API khi mở.
let state = { tests: [], complete: false, topics: [] };
const listeners = new Set();

const update = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const sameId = (a, b) => String(a) === String(b);

export const getListeningState = () => state;
export const findTest = (testId) => state.tests.find((test) => sameId(test.id, testId)) ?? null;
export const findPart = (testId, partId) =>
  findTest(testId)?.listeningExercises?.find((part) => sameId(part.id, partId)) ?? null;

export const rememberTests = (tests) => update({ tests, complete: true });
export const rememberTopics = (topics) => update({ topics });
export const rememberTest = (test) => update({
  tests: findTest(test.id)
    ? state.tests.map((item) => sameId(item.id, test.id) ? test : item)
    : [...state.tests, test],
});
export const rememberPart = (testId, part) => {
  const test = findTest(testId);
  if (!test) return;
  rememberTest({
    ...test,
    listeningExercises: (test.listeningExercises ?? []).map((item) => sameId(item.id, part.id) ? { ...item, ...part } : item),
  });
};

export function useListeningTest(testId) {
  useSyncExternalStore(subscribe, getListeningState);
  return findTest(testId);
}

// Dùng ở trang không tự tải đề, để đường dẫn có tên đề khi mở thẳng bằng link hoặc tải lại trang.
export function useEnsureListeningTest(testId) {
  useEffect(() => {
    if (findTest(testId)) return;
    getListeningTest(testId)
      .then((test) => { if (test && !findTest(testId)) rememberTest(test); })
      .catch(() => { /* Trang tự báo lỗi khi tải nội dung chính. */ });
  }, [testId]);
}
