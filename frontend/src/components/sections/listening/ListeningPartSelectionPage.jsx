import PartSelectionHeader from "../PartSelectionHeader.jsx";
import PartCard from "../PartCard.jsx";
import FullTestButton from "../FullTestButton.jsx";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const ListeningPartSelectionPage = ({
                                        examid,
                                        ListeningTest
                                    }) => {
    const navigate = useNavigate();

    const handlePartClick = (part) => {
        navigate(
            `/listening/exam/${examid}?mode=practice&part=${part}`
        );
    };

    const handleFullTestClick = () => {
        navigate(
            `/listening/exam/${examid}?mode=full_test`
        );
    };

    // Lấy danh sách số câu hỏi thực tế của mỗi Part
    const getQuestionNumbers = (questions = []) => {
        const numbers = questions.flatMap(question => {
            const start = Number(question.questionNumber);

            if (!Number.isInteger(start) || start < 1) {
                return [];
            }

            const isNote =
                question.questionType === "Note-Completion" ||
                question.questionType === "Note-Completion-Part-4";

            if (isNote) {
                const blanks =
                    question.listeningFillBlankAnswers ??
                    question.noteCompletionAnswers ??
                    [];

                const markers = [
                    ...(question.questionText ?? "")
                        .matchAll(/\[(\d+)\]/g)
                ];

                const count = Math.max(
                    1,
                    blanks.length,
                    markers.length
                );

                return Array.from(
                    { length: count },
                    (_, i) => start + i
                );
            }

            return [start];
        });

        return [...new Set(numbers)].sort((a, b) => a - b);
    };

    // Hiển thị khoảng câu hỏi
    const getQuestionRange = (numbers) => {
        if (!numbers.length) return "";

        if (numbers.length === 1) {
            return String(numbers[0]);
        }

        const isConsecutive = numbers.every(
            (number, i) => number === numbers[0] + i
        );

        return isConsecutive
            ? `${numbers[0]}-${numbers[numbers.length - 1]}`
            : numbers.join(", ");
    };

    if (!ListeningTest) {
        return (
            <div className="p-4 text-center">
                Đang tải dữ liệu bài kiểm tra...
            </div>
        );
    }

    const exercises = [
        ...(ListeningTest.listeningExercises ?? [])
    ].sort((a, b) => Number(a.part) - Number(b.part));

    return (
        <div className="relative min-h-screen bg-[#fafaf7] flex items-center justify-center px-4 pt-28 pb-16">

            {/* BACK BUTTON */}

            <button
                type="button"
                onClick={() => navigate("/listening")}
                className="
                    absolute top-6 left-6
                    md:top-10 md:left-12
                    flex items-center gap-2.5
                    px-5 py-3
                    bg-white
                    border-2 border-[#1a1a12]
                    rounded-xl
                    shadow-[3px_4px_0px_#1a1a12]
                    text-[#1a1a12] text-sm font-bold
                    hover:bg-[#fff4d6]
                    hover:-translate-y-0.5
                    hover:shadow-[4px_6px_0px_#1a1a12]
                    active:translate-y-0.5
                    active:shadow-none
                    transition-all duration-200
                    group z-20
                "
            >
                <ArrowLeft
                    size={18}
                    strokeWidth={2.5}
                    className="transition-transform group-hover:-translate-x-1"
                />

                Quay lại danh sách đề
            </button>

            <div className="w-full max-w-2xl">

                {/* HEADER */}

                <PartSelectionHeader
                    testName={ListeningTest.title}
                />

                {/* DANH SÁCH PART */}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">

                    {exercises.map(exercise => {

                        const numbers = getQuestionNumbers(
                            exercise.listeningQuestions ?? []
                        );

                        return (
                            <PartCard
                                key={exercise.id}
                                partNumber={exercise.part}
                                title={exercise.title}
                                theme="amber"
                                questionCount={numbers.length}
                                questionRange={getQuestionRange(numbers)}
                                onClick={() =>
                                    handlePartClick(exercise.part)
                                }
                            />
                        );
                    })}

                </div>

                {/* EMPTY STATE */}

                {exercises.length === 0 && (
                    <div className="mb-4 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                        Bộ đề này chưa có Part nào.
                    </div>
                )}

                {/* FULL TEST */}

                {exercises.length > 0 && (
                    <FullTestButton
                        onClick={handleFullTestClick}
                    />
                )}

            </div>
        </div>
    );
};

export default ListeningPartSelectionPage;