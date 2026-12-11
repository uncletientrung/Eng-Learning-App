import ListeningExamContent from "./ListeningExamContent.jsx";
import { getCurrentUser } from "../../services/authApi";

const ListeningExam = ({ ListeningTest, mode, part }) => {
    if (ListeningTest?.id == null || !Array.isArray(ListeningTest.listeningExercises))
    {
        return <div>Đang tải đề...</div>;
    }
    const user = getCurrentUser();
    const userId = user?.userId ?? user?.id;
    if (userId == null) {
        return <div>Vui lòng đăng nhập để làm bài.</div>;
    }
    const practice = mode !== "full_test" && part != null && part !== "";
    const firstPart = practice ? part : [...ListeningTest.listeningExercises].sort((a, b) => Number(a.part) - Number(b.part))[0]?.part;
    if (!ListeningTest.listeningExercises.some(
        e => String(e.part) === String(firstPart)
    )) {
        return <div>Không tìm thấy Part.</div>;
    }
    const storageKey = `listening-draft-${userId}-${ListeningTest.id}-${practice ? `practice-${part}` : "full"}`;
    return (
        <ListeningExamContent
            key={storageKey}
            ListeningTest={ListeningTest}
            practice={practice}
            part={part}
            userId={userId}
            storageKey={storageKey}
            firstPart={firstPart}
        />
    );
};

export default ListeningExam;