import { useEffect, useState } from "react";
import { getAdminGrammar } from "../../../services/adminApi";

// API trả toàn bộ nhóm, chủ đề và bài học một lần. Giữ lại để chuyển trang không bị nháy; mỗi trang vẫn tải lại khi mở.
let cache = null;

// Gọi sau khi lưu ở trang con, để trang danh sách mở ra đã có dữ liệu mới.
export async function refreshGrammarCache() {
  try {
    cache = await getAdminGrammar();
  } catch {
    cache = null;
  }
}

// fresh: trang form phải chờ dữ liệu mới nhất rồi mới cho sửa.
export function useGrammarData({ fresh = false } = {}) {
  const [data, setData] = useState(fresh ? null : cache);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminGrammar()
      .then((result) => {
        cache = result;
        if (active) { setData(result); setError(""); }
      })
      .catch((requestError) => { if (active) setError(requestError.message || "Không thể tải nội dung Grammar."); });
    return () => { active = false; };
  }, [version]);

  return { data, error, setError, reload: () => { setError(""); setVersion((current) => current + 1); } };
}

export const findCategory = (data, id) => data?.categories.find((category) => category.id === Number(id)) ?? null;
export const getTopics = (data, groupId) => data.categories.filter((category) => category.parentId === groupId);
export const getLessons = (data, topicId) => data.lessons.filter((lesson) => lesson.categoryId === topicId);
export const nextOrder = (items) => items.length ? Math.max(...items.map((item) => item.displayOrder)) + 1 : 1;

// Đường dẫn từ nhóm đến chủ đề.
export function categoryTrail(data, id) {
  const category = findCategory(data, id);
  if (!category) return [];
  return [
    ...(category.parentId != null ? categoryTrail(data, category.parentId) : []),
    { label: category.name, to: `/admin/grammar/${category.id}` },
  ];
}

// Đếm mọi chủ đề và bài học sẽ bị xóa theo.
export function countContents(data, category) {
  const topics = getTopics(data, category.id);
  return topics.reduce((total, topic) => {
    const nested = countContents(data, topic);
    return { topics: total.topics + 1 + nested.topics, lessons: total.lessons + nested.lessons };
  }, { topics: 0, lessons: getLessons(data, category.id).length });
}
