import ReadingExamContent from "./ReadingExamContent.jsx";
import { getCurrentUser } from "../../../../services/authApi";

const ReadingExam = ({ ReadingTest, part, mode, attemptId}) => {

    if (ReadingTest?.id == null || !Array.isArray(ReadingTest.readingExercises)) {
        return <div className="min-h-screen flex items-center justify-center">Đang tải đề...</div>;
    }
    const reviewMode = mode === "review";
    let user;
    try {
        user = getCurrentUser();
    } catch {
        user = null;
    }
    const userId = user?.userId ?? user?.id;
    if (userId == null) {
        return <div className="min-h-screen flex items-center justify-center">Vui lòng đăng nhập để làm bài.</div>;
    }


    const firstPart = part ?? [...ReadingTest.readingExercises]
        .sort((a, b) => Number(a.passage) - Number(b.passage))[0]?.passage;
    if (!ReadingTest.readingExercises.some(e => String(e.passage) === String(firstPart))) {
        return <div className="min-h-screen flex items-center justify-center">Không tìm thấy Passage.</div>;
    }

    const isExam = mode === "full_test";
    const draftScope = isExam ? "full" : `practice-${part ?? "full"}`;
    const storageKey = `reading-draft-${userId}-${ReadingTest.id}-${draftScope}`;
    return <ReadingExamContent
        key={reviewMode ? `review-${attemptId}` : storageKey}
        {...{
            ReadingTest,
            part,
            userId,
            storageKey,
            firstPart,
            reviewMode,
            isExam,
            attemptId
        }}
    />;
};

export default ReadingExam;
