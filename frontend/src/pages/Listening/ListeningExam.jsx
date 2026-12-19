import ListeningExamContent from "./ListeningExamContent.jsx";
import { getCurrentUser } from "../../services/authApi";

const ListeningExam = ({ ListeningTest, mode, part, attemptId  }) => {
    if (ListeningTest?.id == null || !Array.isArray(ListeningTest.listeningExercises))
    {
        return <div className="min-h-screen flex items-center justify-center">Đang tải đề...</div>;
    }
    const reviewMode = mode === "review";
    const user = getCurrentUser();
    const userId = user?.userId ?? user?.id;
    if (userId == null) {
        return <div className="min-h-screen flex items-center justify-center">Vui lòng đăng nhập để làm bài.</div>;
    }
    const firstPart = part ?? [...ListeningTest.listeningExercises].sort((a, b) => Number(a.part) - Number(b.part))[0]?.part;
    if (!ListeningTest.listeningExercises.some(e => String(e.part) === String(firstPart))) {
        return <div className="min-h-screen flex items-center justify-center">Không tìm thấy Part.</div>;
    }
    const isExam = mode === "full_test";
    // Mỗi cách làm của một đề giữ một bài đang làm dở riêng.
    const attemptMode = isExam ? "FULL_TEST" : part == null ? "FULL_PRACTICE" : `PART_${part}`;
    return (
        <ListeningExamContent
            key={reviewMode ? `review-${attemptId}` : `${ListeningTest.id}-${attemptMode}`}
            ListeningTest={ListeningTest}
            part={part}
            userId={userId}
            attemptMode={attemptMode}
            firstPart={firstPart}
            reviewMode={reviewMode}
            isExam={isExam}
            attemptId={attemptId}
        />
    );
};

export default ListeningExam;