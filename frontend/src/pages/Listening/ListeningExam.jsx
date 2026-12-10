import { useState, useEffect, useMemo } from "react";
import ListeningHeader from "../../components/sections/listening/ListeningHeader.jsx";
import NoteCompletionTable from "../../components/sections/listening/NoteCompletionTable";
import MultipleChoiceGroup from "../../components/sections/listening/MultipleChoiceGroup";
import NoteCompletionPart4 from "../../components/sections/listening/NoteCompletionPart4.jsx";
import SubmitDialog from "../../components/sections/listening/SubmitDialog.jsx";
import { useNavigate } from "react-router-dom";
import { gradeListening } from "../../utils/listeningGrader.js";
const BASE = (import.meta.env.VITE_BACKEND_ENDPOINT || "http://localhost:5167").replace(/\/+$/, "");
const LISTENING_DURATION = 45 * 60;
const getType = q => {
    const type = String(q.questionType ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "-");
    if (type === "fill-in-blank") return "note-completion";
    if (type === "note-completion-part4") return "note-completion-part-4";
    return type;
};
const isNote = q => ["note-completion", "note-completion-part-4"].includes(getType(q));
const getBlanks = q => q.listeningFillBlankAnswers ?? q.noteCompletionAnswers ?? q.listeningNoteCompletionAnswers ?? [];
const getNumbers = q => {
    const start = Number(q.questionNumber);
    if (!Number.isSafeInteger(start) || start < 1) return [];
    const count = isNote(q) ? Math.max(1, getBlanks(q).length, [...String(q.questionText ?? "").matchAll(/\[(\d+)\]/g)].length) : 1;
    return Array.from({ length: count }, (_, i) => start + i);
};
const rangeLabel = numbers => {
    if (!numbers.length) return "Questions";
    if (numbers.length === 1) return `Question ${numbers[0]}`;
    const contiguous = numbers.every((n, i) => n === numbers[0] + i);
    return `Questions ${contiguous ? `${numbers[0]} – ${numbers.at(-1)}` : numbers.join(", ")}`;
};
const hasAnswer = value => Array.isArray(value) ? value.some(hasAnswer) : value != null && String(value).trim() !== "";

const ListeningExam = ({ ListeningTest, mode, part }) => {
    // Lưu đáp án riêng theo Exercise để các Part có thể dùng lại số câu.
    const [answersByExercise, setAnswersByExercise] = useState({});
    const [fontSize, setFontSize] = useState(19);
    const [timeSeconds, setTimeSeconds] = useState(LISTENING_DURATION);
    const [currentPart, setCurrentPart] = useState(part ?? 1);
    const [showSubmitDialog, setShowSubmitDialog] = useState(false);
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const practice = mode !== "full_test" && part != null && part !== "";
    const exercises = useMemo(() => {
        const list = [...(ListeningTest?.listeningExercises ?? [])].sort((a, b) => Number(a.part) - Number(b.part));
        return practice ? list.filter(e => String(e.part) === String(part)) : list;
    }, [ListeningTest, practice, part]);
    const activeExercise = exercises.find(e => String(e.part) === String(currentPart)) ?? exercises[0];
    const activePart = Number(activeExercise?.part ?? currentPart);
    const answers = answersByExercise[activeExercise?.id] ?? {};

    useEffect(() => {
        if (loading || error) return;

        const t = setInterval(() => {
            setTimeSeconds(prev => Math.max(0, prev - 1));
        }, 1000);

        return () => clearInterval(t);
    }, [loading, error]);
    useEffect(() => {
        let active = true;
        const controller = new AbortController();
        setLoading(true);
        setError("");
        setQuestions([]);
        setAnswersByExercise({});
        setTimeSeconds(LISTENING_DURATION);
        setCurrentPart(part ?? exercises[0]?.part ?? 1);
        const load = async () => {
            if (!ListeningTest) return;
            try {
                const results = await Promise.all(exercises.map(async exercise => {
                    const response = await fetch(`${BASE}/api/listening-exercises/${exercise.id}/listening-questions`, { signal: controller.signal });
                    if (!response.ok) throw new Error("Không lấy được câu hỏi Listening.");
                    const data = await response.json();
                    const items = Array.isArray(data) ? data : data?.items;
                    if (!Array.isArray(items)) throw new Error("Dữ liệu câu hỏi không hợp lệ.");
                    return items.map(q => ({ ...q, exerciseId: exercise.id }));
                }));
                if (active) setQuestions(results.flat());
            } catch (err) {
                if (active && err.name !== "AbortError") setError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => { active = false; controller.abort(); };
    }, [ListeningTest, exercises, part]);

    const currentQuestions = questions.filter(q => String(q.exerciseId) === String(activeExercise?.id)).sort((a, b) => Number(a.questionNumber) - Number(b.questionNumber));
    // Nhóm các câu liên tiếp cùng loại để không đảo thứ tự câu hỏi.
    const groups = currentQuestions.reduce((acc, q) => {
        const type = getType(q);
        const last = acc[acc.length - 1];
        if (last?.type === type && (type !== "multiple-choice" || last.maxSelect === Math.max(1, (q.listeningQuestionOptions ?? []).filter(o => o.isCorrect).length))) {
            last.questions.push(q);
        } else {
            acc.push({ type, questions: [q], maxSelect: Math.max(1, (q.listeningQuestionOptions ?? []).filter(o => o.isCorrect).length) });
        }
        return acc;
    }, []);

    const parts = exercises.map(exercise => {
        const questionNumbers = [...new Set(questions.filter(q => String(q.exerciseId) === String(exercise.id)).flatMap(getNumbers))].sort((a,b) => a-b);
        return { id: Number(exercise.part), questionCount: questionNumbers.length, startQ: questionNumbers[0] ?? 1, questionNumbers };
    });
    const currentNumbers = parts.find(p => p.id === activePart)?.questionNumbers ?? [];
    const totalQuestions = parts.reduce((sum, p) => sum + p.questionCount, 0);
    const answeredCount = exercises.reduce((sum, exercise) => {
        const numbers = new Set(questions.filter(q => String(q.exerciseId) === String(exercise.id)).flatMap(getNumbers));
        return sum + [...numbers].filter(n => hasAnswer(answersByExercise[exercise.id]?.[n])).length;
    }, 0);

    const handleAnswerChange = (qid, value) => {
        if (!activeExercise) return;
        setAnswersByExercise(prev => ({ ...prev, [activeExercise.id]: { ...prev[activeExercise.id], [qid]: value } }));
    };
    const handleOpenSubmit = () => { if (!loading && !error && totalQuestions > 0) setShowSubmitDialog(true); };
    const handleCloseSubmit = () => setShowSubmitDialog(false);
    const handleConfirmSubmit = async () => {
        const result = gradeListening(questions, answers);
        const listeningAnswer = result.details.map(detail => ({
            questionId: detail.questionId,
            userAnswer: Array.isArray(detail.userAnswer)
                ? JSON.stringify(detail.userAnswer)
                : String(detail.userAnswer ?? ""),
            isCorrect: detail.isCorrect
        }));
        const completedAt = new Date();

        const durationSeconds = LISTENING_DURATION - timeSeconds;

        const startedAt = new Date(
            completedAt.getTime() - durationSeconds * 1000
        );
        const accessToken = sessionStorage.getItem('accessToken');
        const user= JSON.parse(sessionStorage.getItem("authUser") || null);
        const userid = user?.userId
        console.log(user)
        const Payload = {
            testId: ListeningTest.id,
            score: result.correctCount,
            totalQuestions: result.totalQuestions,
            correctAnswersNum: result.correctCount,
            startedAt: startedAt.toISOString(),
            completedAt: completedAt.toISOString(),
            userListeningAnswers: listeningAnswer
        }
        try {
            const response = await fetch(`http://localhost:5167/api/users/${userid}/listening-attempts`,
                {
                method: 'POST',
                headers: {
                   "Content-Type": "application/json",
                    Authorization: `Bearer ${accessToken}`
                }    ,
                body: JSON.stringify(Payload)
                }
                )

            if (!response.ok) {
                throw new Error("Không thể lưu kết quả Reading");
            }

            const savedResult = await response.json();

            console.log("Đã lưu kết quả:", savedResult);
            navigate(`/listening/result/${savedResult.id}`);
            setShowSubmitDialog(false);
        }
     catch (error) {
        console.error("Lỗi submit Reading:", error);
        console.log(JSON.stringify(Payload))
    }

    };

    const renderQuestionGroup = ({ type, questions: groupQuestions, maxSelect }) => {
        const numbers = groupQuestions.flatMap(getNumbers);
        const title = rangeLabel(numbers);
        // Hai component Note Completion cần đọc prop questions (DTO từ API)
        // và lưu đáp án bằng số câu thực tế = questionNumber + blankNumber - 1.
        switch (type) {
            case "note-completion":
                return (
                    <section className="space-y-3">
                        <div style={{ fontSize: `${fontSize}px` }}>
                            <p className="text-[rgba(26,26,18,0.7)] mb-4 whitespace-pre-wrap">Complete the notes below.</p>
                            <NoteCompletionTable questions={groupQuestions} answers={answers} onChange={handleAnswerChange} />
                        </div>
                    </section>
                );
            case "multiple-choice":
                return (
                    <MultipleChoiceGroup
                        title={title}
                        instructions={maxSelect > 1 ? `Choose ${maxSelect} letters.` : "Choose the correct letter."}
                        maxSelect={maxSelect}
                        questions={groupQuestions.map(q => ({
                            id: Number(q.questionNumber),
                            text: q.questionText,
                            options: (q.listeningQuestionOptions ?? []).map(o => ({ label: o.optionKey, text: o.optionText }))
                        }))}
                        answers={answers}
                        onChange={handleAnswerChange}
                    />
                );
            case "note-completion-part-4":
                return <NoteCompletionPart4 questions={groupQuestions} answers={answers} onChange={handleAnswerChange} />;
            default:
                return <p className="text-sm text-slate-500">Dạng câu hỏi chưa hỗ trợ: {type}</p>;
        }
    };

    return (
        <div
            className="fixed inset-0 flex flex-col overflow-hidden text-[#1a1a12] leading-[1.5em] p-3 md:p-5 gap-3 md:gap-3.5 box-border font-['Space_Grotesk',ui-sans-serif,system-ui,sans-serif]"
            style={{
                backgroundColor: "rgb(111,149,82)",
                backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
            }}
        >
            <ListeningHeader
                answers={answers}
                fontSize={fontSize}
                setFontSize={setFontSize}
                timeSeconds={timeSeconds}
                audioSrc={activeExercise?.audioUrl ?? ""}
                currentPart={activePart}
                onPartChange={setCurrentPart}
                parts={parts}
                onSubmit={handleOpenSubmit}

            />

            <main className="flex-1 flex flex-col overflow-hidden min-h-0 relative bg-[#faf7ee] border-[3px] border-[#1a1a12] rounded-[18px] shadow-[0_4px_0_rgba(0,0,0,0.15)]">
                <div className="shrink-0 flex items-center justify-between gap-3 px-4 md:px-5 py-2.5 border-b-2 border-[rgba(26,26,18,0.12)]">
                    <div className="min-w-0">
                        <div className="font-bold text-[15px]">
                            Part {activePart}
                        </div>
                        <div className="text-[12px] text-[rgba(26,26,18,0.6)] truncate">
                            {activeExercise?.title ?? "Listening"}
                        </div>
                    </div>
                    <div className="hidden md:block truncate max-w-[16rem] text-[11px] font-semibold uppercase tracking-wide text-[rgba(26,26,18,0.45)]">
                        {ListeningTest?.title ?? "Listening Test"}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto min-h-0 relative w-full h-full px-6 pr-3">
                    <div className="max-w-6xl mx-auto space-y-6 py-8" style={{ zoom: 1.05 }}>

                        {loading ? (
                            <p className="py-12 text-center text-slate-500">Đang tải câu hỏi...</p>
                        ) : error ? (
                            <p role="alert" className="py-12 text-center text-red-600">{error}</p>
                        ) : !currentQuestions.length ? (
                            <p className="py-12 text-center text-slate-500">Part này chưa có câu hỏi.</p>
                        ) : (
                            <>
                                <div>
                                    <h3 className="text-[22px] font-bold leading-tight text-[#1a1a12]">
                                        {rangeLabel(currentNumbers)}
                                    </h3>
                                </div>
                                <div className="space-y-12">
                                    {groups.map((group, index) => (
                                        <div key={`${activeExercise.id}-${index}`}>
                                            {renderQuestionGroup(group)}
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </main>
            <SubmitDialog
                isOpen={showSubmitDialog}
                answered={answeredCount}
                total={totalQuestions}
                onBack={handleCloseSubmit}
                onSubmit={handleConfirmSubmit}
            />
        </div>
    );
};

export default ListeningExam;