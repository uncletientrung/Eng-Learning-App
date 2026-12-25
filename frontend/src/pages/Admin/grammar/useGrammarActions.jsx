import { useState } from "react";
import useAdminConfirm from "../../../components/admin/useAdminConfirm";
import { deleteAdminGrammarCategory, deleteAdminGrammarLesson, updateAdminGrammarCategory, updateAdminGrammarLesson } from "../../../services/adminApi";
import { countContents } from "./grammarData";

const categoryNoun = (category) => category.parentId == null ? "nhóm" : "chủ đề";

// Ẩn/hiện và xóa, dùng chung cho danh sách nhóm và trang chi tiết.
export default function useGrammarActions({ data, setError, reload, initialNotice = "" }) {
  const ask = useAdminConfirm();
  const [notice, setNotice] = useState(initialNotice);
  const [busyId, setBusyId] = useState(null);

  const run = async (item, action, successNotice) => {
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successNotice);
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const toggleCategory = async (category) => {
    const done = await run(category,
      () => updateAdminGrammarCategory(category.id, { displayOrder: category.displayOrder, isActive: !category.isActive }),
      `Đã ${category.isActive ? "ẩn" : "hiện"} ${categoryNoun(category)}.`);
    if (done) reload();
  };

  const toggleLesson = async (lesson) => {
    const done = await run(lesson,
      () => updateAdminGrammarLesson(lesson.id, { title: lesson.title, content: lesson.content, displayOrder: lesson.displayOrder, isActive: !lesson.isActive }),
      `Đã ${lesson.isActive ? "ẩn" : "hiện"} bài học.`);
    if (done) reload();
  };

  // Trả về true khi đã xóa; nơi gọi tự tải lại hoặc chuyển trang.
  const removeCategory = async (category) => {
    const noun = categoryNoun(category);
    const { topics, lessons } = countContents(data, category);
    const contents = [topics && `${topics} chủ đề`, lessons && `${lessons} bài học`].filter(Boolean).join(" và ");
    if (!await ask({
      title: `Xóa ${noun} Grammar?`,
      message: <>Bạn có chắc muốn xóa <strong>{category.name}</strong> (#{category.id})?</>,
      note: contents ? `${contents} bên trong cũng sẽ bị xóa. Thao tác này không thể hoàn tác.` : "Thao tác này không thể hoàn tác.",
    })) return false;
    return run(category, () => deleteAdminGrammarCategory(category.id), `Đã xóa ${noun}.`);
  };

  const removeLesson = async (lesson) => {
    if (!await ask({
      title: "Xóa bài học?",
      message: <>Bạn có chắc muốn xóa <strong>{lesson.title}</strong> (#{lesson.id})?</>,
      note: "Thao tác này không thể hoàn tác.",
    })) return false;
    return run(lesson, () => deleteAdminGrammarLesson(lesson.id), "Đã xóa bài học.");
  };

  return { notice, setNotice, busyId, toggleCategory, toggleLesson, removeCategory, removeLesson };
}
