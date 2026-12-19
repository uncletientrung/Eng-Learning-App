import { getListeningReviewItems } from "../../../utils/listeningGrader";

// Phần khác nhau giữa bài nộp Listening và Reading. Mọi thứ còn lại dùng chung.
export const examModules = {
  listening: {
    name: "Listening",
    partName: "Part",
    path: "/admin/listening/submissions",
    getAnswers: (attempt) => attempt.userListeningAnswers ?? [],
    getReviewItems: getListeningReviewItems,
    getPartTitle: (attempt, part) => attempt.transcripts?.find((item) => item.part === part)?.title,
  },
  reading: {
    name: "Reading",
    partName: "Passage",
    path: "/admin/reading/submissions",
    getAnswers: (attempt) => attempt.userReadingAnswers ?? [],
    // Câu điền từ để đáp án đúng ở danh sách ô trống, không nằm ở correctAnswer.
    getReviewItems: (answers) => answers.map((answer) => {
      const blanks = [...(answer.readingFillBlankAnswerDtos ?? [])].sort((a, b) => a.blankNumber - b.blankNumber);
      return blanks.length ? { ...answer, correctAnswer: blanks.map((blank) => blank.correctAnswer).join("\n") } : answer;
    }),
    getPartTitle: (attempt, part) => attempt.userReadingAnswers?.find((item) => item.part === part)?.partTitle,
  },
};

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

export function formatDate(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? dateFormat.format(date) : "—";
}

// Bài đang làm dở chưa có điểm, số câu đúng và giờ nộp.
export const isInProgress = (attempt) => attempt.status === "IN_PROGRESS";

export const statusNames = { SUBMITTED: "Đã hoàn thành", IN_PROGRESS: "Đang làm dở" };

// Giống Writing: chưa nộp thì lấy lúc bắt đầu.
export const getSubmittedAt = (attempt) => attempt.completedAt || attempt.startedAt;

// Số giây làm bài, null khi thiếu dữ liệu.
function getDuration(attempt) {
  if (isInProgress(attempt)) return null;
  const seconds = Math.floor((Date.parse(attempt.completedAt) - Date.parse(attempt.startedAt)) / 1000);
  return seconds >= 0 ? seconds : null;
}

export function formatDuration(attempt) {
  const seconds = getDuration(attempt);
  return seconds == null ? "—" : `${Math.floor(seconds / 60)} phút ${seconds % 60} giây`;
}

export const getLearnerName = (attempt) => attempt.fullName || attempt.username || `Học viên #${attempt.userId}`;

export const getTestTitle = (attempt) => attempt.testTitle || `Đề đã xóa (#${attempt.testId})`;

// Luyện từng phần không có điểm band, chỉ có số câu đúng.
export const hasScore = (attempt) => !isInProgress(attempt) && attempt.score != null;

export const formatScore = (attempt) => (!hasScore(attempt) ? "—" : Number(attempt.score).toFixed(1));

export const formatCorrect = (attempt) => (isInProgress(attempt) ? "—" : `${attempt.correctAnswersNum}/${attempt.totalQuestions}`);

// Các Part (Passage) có trong bài nộp: học viên có thể làm cả đề hoặc chỉ một phần.
export function getPartsLabel(attempt, { partName, getAnswers }) {
  const parts = [...new Set(getAnswers(attempt).map((answer) => answer.part).filter(Boolean))]
    .sort((a, b) => Number(a) - Number(b));
  return parts.length ? `${partName} ${parts.join(", ")}` : "";
}
