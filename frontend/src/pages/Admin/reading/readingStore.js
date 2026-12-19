import { useEffect, useSyncExternalStore } from "react";
import { getReadingTest } from "../../../services/readingAdminApi.js";

// Giữ dữ liệu đã tải khi chuyển giữa các trang quản lý Reading, để trang sau có nội dung ngay và không bị nháy.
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

export const getReadingState = () => state;
export const findTest = (testId) => state.tests.find((test) => sameId(test.id, testId)) ?? null;
export const findPassage = (testId, passageId) =>
  findTest(testId)?.readingExercises?.find((passage) => sameId(passage.id, passageId)) ?? null;

export const rememberTests = (tests) => update({ tests, complete: true });
export const rememberTopics = (topics) => update({ topics });
export const rememberTest = (test) => update({
  tests: findTest(test.id)
    ? state.tests.map((item) => sameId(item.id, test.id) ? test : item)
    : [...state.tests, test],
});
export const rememberPassage = (testId, passage) => {
  const test = findTest(testId);
  if (!test) return;
  rememberTest({
    ...test,
    readingExercises: (test.readingExercises ?? []).map((item) => sameId(item.id, passage.id) ? { ...item, ...passage } : item),
  });
};

export function useReadingTest(testId) {
  useSyncExternalStore(subscribe, getReadingState);
  return findTest(testId);
}

// Dùng ở trang không tự tải đề, để đường dẫn có tên đề khi mở thẳng bằng link hoặc tải lại trang.
export function useEnsureReadingTest(testId) {
  useEffect(() => {
    if (findTest(testId)) return;
    getReadingTest(testId)
      .then((test) => { if (test && !findTest(testId)) rememberTest(test); })
      .catch(() => { /* Trang tự báo lỗi khi tải nội dung chính. */ });
  }, [testId]);
}
