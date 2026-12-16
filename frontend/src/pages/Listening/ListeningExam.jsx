import ListeningExamContent from "./ListeningExamContent.jsx";
import { getCurrentUser } from "../../services/authApi";

const ListeningExam = ({ ListeningTest, mode, part, attemptId  }) => {
    if (ListeningTest?.id == null || !Array.isArray(ListeningTest.listeningExercises))
    {
        return <div>Đang tải đề...</div>;
    }
    const reviewMode = mode === "review";
    const user = getCurrentUser();
    const userId = user?.userId ?? user?.id;
    if (userId == null) {
        return <div>Vui lòng đăng nhập để làm bài.</div>;
    }
    const firstPart = part ?? [...ListeningTest.listeningExercises].sort((a, b) => Number(a.part) - Number(b.part))[0]?.part;
    if (!ListeningTest.listeningExercises.some(e => String(e.part) === String(firstPart))) {
        return <div>Không tìm thấy Part.</div>;
    }
    const storageKey = `listening-draft-${userId}-${ListeningTest.id}-${part == null ? "full" : `practice-${part}`}`
    return (
        <ListeningExamContent
            key={reviewMode ? `review-${attemptId}` : storageKey}
            ListeningTest={ListeningTest}
            part={part}
            userId={userId}
            storageKey={storageKey}
            firstPart={firstPart}
            reviewMode={reviewMode}
            attemptId={attemptId}
        />
    );
};

export default ListeningExam;