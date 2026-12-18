import Toast from "../../components/ui/Toast";
import {useNavigate} from "react-router-dom";
import {useEffect, useMemo, useState} from "react";
import MultipleChoiceGroup from "../../components/sections/listening/MultipleChoiceGroup.jsx";
import NoteCompletionPart4 from "../../components/sections/listening/NoteCompletionPart4.jsx";
import ListeningHeader from "../../components/sections/listening/ListeningHeader.jsx";
import SubmitDialog from "../../components/sections/listening/SubmitDialog.jsx";
import {calculateListeningBand, gradeListening} from "../../utils/listeningGrader.js";
import {getListeningQuestionsTest, submitTest} from "../../services/listeningAdminApi.js";
import ResetDraftDialog from "../../components/sections/reading/ResetDraftDialog.jsx";
import {getAccessToken} from "../../services/authApi";
import API_URL from "../../constant/apiConfig";
const rangeLabel = numbers => {
    if (!numbers.length) return "Questions";
    if (numbers.length === 1) return `Question ${numbers[0]}`;
    const contiguous = numbers.every((n, i) => n === numbers[0] + i);
    return `Questions ${contiguous ? `${numbers[0]} – ${numbers.at(-1)}` : numbers.join(", ")}`;
};
const LISTENING_DURATION = 45 * 60;
const hasAnswer = value => Array.isArray(value) ? value.some(hasAnswer) : value != null && String(value).trim() !== "";


const ListeningExamContent = ({ListeningTest, part, userId, storageKey, firstPart,   reviewMode = false, attemptId = null}) => {
    const [answersByExercise, setAnswersByExercise] = useState({});
    const [fontSize, setFontSize] = useState(19);
    const [fontFamily, setFontFamily] = useState("Source Serif 4"); // <-- thêm dòng này
    const [timeSeconds, setTimeSeconds] = useState(LISTENING_DURATION);
    const [currentPart, setCurrentPart] = useState(firstPart);
    const [showSubmitDialog, setShowSubmitDialog] = useState(false);
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isRestored, setRestored] = useState(false);
    const [pendingDraft, setPendingDraft] = useState(null);
    const [draftError, setDraftError] = useState("");
    const [reviewData, setReviewData] = useState({});
    const [pendingReviewAnswers, setPendingReviewAnswers] = useState(null);

    const navigate = useNavigate();
    const exercises = useMemo(() => {
        const list = [...(ListeningTest?.listeningExercises ?? [])].sort((a, b) => Number(a.part) - Number(b.part));
        return part == null ? list : list.filter(e => String(e.part) === String(part));
    }, [ListeningTest,  part]);

    const activeExercise = exercises.find(e => String(e.part) === String(currentPart)) ?? exercises[0];
    const activePart = Number(activeExercise?.part ?? currentPart);
    const answers = answersByExercise[activeExercise?.id] ?? {};
    const timerRunning = !reviewMode && !loading && !error && isRestored && timeSeconds > 0

    const parts = exercises.map(exercise => {
        const questionNumbers = questions
            .filter(q => String(q.exerciseId) === String(exercise.id))
            .map(q => Number(q.questionNumber))
            .sort((a, b) => a - b);
        return {
            id: Number(exercise.part),
            exerciseId: exercise.id,
            questionCount: questionNumbers.length,
            startQ: questionNumbers[0] ?? 1,
            questionNumbers
        };
    });
    const currentQuestions = questions.filter(q => String(q.exerciseId) === String(activeExercise?.id)).sort((a, b) => Number(a.questionNumber) - Number(b.questionNumber));
    const currentNumbers = currentQuestions.map(q => Number(q.questionNumber));
    const totalQuestions = questions.length;
    const answeredCount = questions.filter(q => hasAnswer(answersByExercise[q.exerciseId]?.[q.questionNumber])).length;
    // đồng hồ đếm ngược
    useEffect(() => {
        if (!timerRunning) return;
        const timer = setInterval(() => {
            setTimeSeconds(prev => Math.max(0, prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [timerRunning]);

//tải câu hỏi
    useEffect(() => {
        let active = true;
        const controller = new AbortController();
        setLoading(true);
        setError("");
        setQuestions([]);
        setAnswersByExercise({});
        setTimeSeconds(LISTENING_DURATION);
        setCurrentPart(firstPart);
        const load = async () => {
            try {
                const data = await getListeningQuestionsTest(exercises, controller.signal);
                if (active) setQuestions(data);
            }
            catch (err) {
                if (active && err.name !== "AbortError") {
                    setError(err.message);
                }
            }
            finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => { active = false; controller.abort(); };
    }, [storageKey]);

    useEffect(() => {
        if (!reviewMode || !attemptId) return;
        const fetchReview = async () => {
            try {
                const token = getAccessToken();
                const response = await fetch(
                    `${API_URL}/users/${userId}/listening-attempts/${attemptId}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();

                const reviews = {};
                const flatAnswers = {};
                (data.userListeningAnswers ?? []).forEach(q => {
                    reviews[q.questionId] = q;
                    let answer = q.userAnswer;
                    try { answer = JSON.parse(answer); } catch { /* keep string */ }
                    flatAnswers[q.questionId] = answer;
                });

                setReviewData(reviews);
                setPendingReviewAnswers(flatAnswers);
                setRestored(true);
            } catch (err) {
                console.error("Lỗi tải review Listening:", err);
                setError("Không thể tải bài làm Listening: " + err.message);
            }
        };
        fetchReview();
    }, [reviewMode, attemptId, userId]);

    useEffect(() => {
        if (!pendingReviewAnswers || !questions.length) return;
        const byExercise = {};
        questions.forEach(q => {
            const answer = pendingReviewAnswers[q.id];
            if (answer !== undefined && answer !== null && answer !== "") {
                if (!byExercise[q.exerciseId]) byExercise[q.exerciseId] = {};
                byExercise[q.exerciseId][q.questionNumber] = answer;
            }
        });
        setAnswersByExercise(byExercise);
        setPendingReviewAnswers(null);
    }, [pendingReviewAnswers, questions]);
    useEffect(() => {
        if (reviewMode) return;
        if (loading || error) return;
        try {
            const draft = JSON.parse(localStorage.getItem(storageKey) || "null");
            const validDraft =
                draft &&
                draft.answersByExercise &&
                typeof draft.answersByExercise === "object" &&
                !Array.isArray(draft.answersByExercise) &&
                Number.isInteger(draft.timeLeft) &&
                draft.timeLeft >= 0 &&
                draft.timeLeft <= LISTENING_DURATION;
            if (validDraft &&questions.some(q => hasAnswer(draft.answersByExercise[q.exerciseId]?.[q.questionNumber]))) {
                setPendingDraft(draft);
                return;
            }
        } catch (error) {
            console.error(error);
            setDraftError("Không thể đọc bản nháp cũ.");
        }
        setRestored(true);
    }, [loading, error, storageKey]);
    useEffect(() => {
        if (reviewMode) return;
        if (loading || error || !isRestored) return;
        try {
            if (answeredCount === 0) {
                localStorage.removeItem(storageKey);
                return;
            }
            localStorage.setItem(storageKey, JSON.stringify({
                answersByExercise,
                timeLeft: timeSeconds,
                activePart,
                updatedAt: new Date().toISOString()
            }));
        } catch (error) {
            console.error(error);
            setDraftError("Không thể tự lưu tiến độ.");
        }
    }, [answersByExercise, timeSeconds, activePart, answeredCount, isRestored, storageKey, loading, error]);

    const handleAnswerChange = (qid, value) => {
        if (reviewMode) return;
        if (!activeExercise || !isRestored) return;
        setAnswersByExercise(prev => ({ ...prev, [activeExercise.id]: { ...prev[activeExercise.id], [qid]: value } }));
    };

    const clearDraft = () => {
        try {
            localStorage.removeItem(storageKey);
        } catch (error) {
            setDraftError("Không thể xóa bản nháp.");
            console.error(error);
        }
    };
    const handleResume = () => {
        if (!pendingDraft) return;
        setAnswersByExercise(pendingDraft.answersByExercise);
        setTimeSeconds(pendingDraft.timeLeft);
        const validPart = exercises.some(e => String(e.part) === String(pendingDraft.activePart));
        setCurrentPart(part ?? (validPart ? pendingDraft.activePart : firstPart));
        setPendingDraft(null);
        setRestored(true);
    };
    const handleReset = () => {
        clearDraft();
        setAnswersByExercise({});
        setTimeSeconds(LISTENING_DURATION);
        setCurrentPart(firstPart);
        setPendingDraft(null);
        setRestored(true);
    };
    const handleOpenSubmit = () => { if (!reviewMode &&!loading && !error && totalQuestions > 0) setShowSubmitDialog(true); };
    const handleCloseSubmit = () => setShowSubmitDialog(false);
    const handleConfirmSubmit = async () => {
        if (!questions.length || !isRestored) return;
        try{
        const result = gradeListening(questions, answersByExercise);
        const listeningAnswer = result.details.map(detail => ({
            questionId: detail.questionId,
            userAnswer: Array.isArray(detail.userAnswer) ? JSON.stringify(detail.userAnswer) : String(detail.userAnswer ?? ""),
            isCorrect: detail.isCorrect
        }));
        const completedAt = new Date();
        const durationSeconds = LISTENING_DURATION - timeSeconds;
        const startedAt = new Date(completedAt.getTime() - durationSeconds * 1000);
        const Payload = {
            testId: ListeningTest.id,
            score: calculateListeningBand(result.correctCount,result.totalQuestions),
            totalQuestions: result.totalQuestions,
            correctAnswersNum: result.correctCount,
            startedAt: startedAt.toISOString(),
            completedAt: completedAt.toISOString(),
            userListeningAnswers: listeningAnswer
        }
            const savedResult = await submitTest(userId,Payload)
            console.log("Đã lưu kết quả:", savedResult);
            clearDraft();
            setRestored(false);
            setShowSubmitDialog(false);
            navigate(`/listening/result/${savedResult.id}${part != null ? `?part=${part}` : ""}`);
            setShowSubmitDialog(false);
        }
        catch (error) {
            console.error("Lỗi submit Reading:", error);
            setShowSubmitDialog(false);
        }

    };
    const groupedQuestions = currentQuestions.reduce((acc, question) => {
        const type = question.questionType;
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(question);
        return acc;
    }, {});
    const renderQuestionGroup = (type, questions) => {
        const common = {questions, answers, onChange: handleAnswerChange, fontSize, reviewMode, reviewData,};
        switch (type) {
            case "Note-Completion":
            case "Note-Completion-Part-4":
                return (
                    <NoteCompletionPart4
                        questions={questions}
                        answers={answers}
                        onChange={handleAnswerChange}
                        fontSize={fontSize}
                        {...common}
                        title={activeExercise.title}
                    />
                );

            case "Multiple-Choice":
                return (
                    <MultipleChoiceGroup
                        questions={questions}
                        answers={answers}
                        onChange={handleAnswerChange}
                        {...common}
                        fontSize={fontSize}
                    />
                );

            default:
                return null;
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
            <Toast message={draftError} type="error" />
            <ListeningHeader
                answersByExercise={answersByExercise}
                testid={ListeningTest?.id}
                fontSize={fontSize}
                setFontSize={setFontSize}
                fontFamily={fontFamily}
                setFontFamily={setFontFamily}
                timeSeconds={timeSeconds}
                audioSrc={activeExercise?.audioUrl ?? ""}
                currentPart={activePart}
                onPartChange={setCurrentPart}
                parts={parts}
                onSubmit={reviewMode ? undefined : handleOpenSubmit}
                 reviewMode={reviewMode}
            />

            <main className="flex-1 flex flex-col overflow-hidden min-h-0 relative bg-[#faf7ee] border-[3px] border-[#1a1a12] rounded-[18px] shadow-[0_4px_0_rgba(0,0,0,0.15)]" style={{
                fontSize: `${fontSize}px`,
                fontFamily: `"${fontFamily}", serif`,
            }}>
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

                {reviewMode ? (
                    <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
                        {/* Trái: Script */}
                        <div className="md:w-1/2 overflow-y-auto border-b-2 md:border-b-0 md:border-r-2 border-[rgba(26,26,18,0.12)] px-4 md:px-6">
                            <div className="max-w-2xl mx-auto py-8">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-[20px] font-bold text-[#1a1a12]">
                                        Script · Part {activePart}
                                    </h3>
                                    <span className="text-[12px] font-semibold uppercase tracking-wide text-[rgba(26,26,18,0.5)]">
                        {activeExercise?.title ?? ""}
                    </span>
                                </div>
                                <div
                                    className="whitespace-pre-wrap text-[15px] leading-[1.75] text-[#1a1a12] bg-white border-2 border-[rgba(26,26,18,0.12)] rounded-2xl p-5"
                                >
                                    {activeExercise?.transcript || "Không có transcript."}
                                </div>
                            </div>
                        </div>

                        {/* Phải: câu hỏi + đáp án + explanation */}
                        <div className="md:w-1/2 overflow-y-auto px-6 pr-3">
                            <div className="max-w-6xl mx-auto space-y-6 py-8" style={{ zoom: 1.05 }}>
                                {/* ---- GIỮ NGUYÊN toàn bộ block loading / error / questions ---- */}
                                {loading ? (
                                    <p className="py-12 text-center text-slate-500">Đang tải câu hỏi...</p>
                                ) : error ? (
                                    <p role="alert" className="py-12 text-center text-red-600">
                                        <Toast message={error} type="error" />{error}
                                    </p>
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
                                            {Object.entries(groupedQuestions).map(([type, questions]) => (
                                                <div key={type}>{renderQuestionGroup(type, questions)}</div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 overflow-y-auto min-h-0 relative w-full h-full px-6 pr-3">
                        <div className="max-w-6xl mx-auto space-y-6 py-8" style={{ zoom: 1.05 }}>
                            {/* ---- GIỮ NGUYÊN block loading / error / questions như cũ ---- */}
                            {loading ? (
                                <p className="py-12 text-center text-slate-500">Đang tải câu hỏi...</p>
                            ) : error ? (
                                <p role="alert" className="py-12 text-center text-red-600">
                                    <Toast message={error} type="error" />{error}
                                </p>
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
                                        {Object.entries(groupedQuestions).map(([type, questions]) => (
                                            <div key={type}>{renderQuestionGroup(type, questions)}</div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </main>
            {!reviewMode && (
                <>
            <ResetDraftDialog isOpen={pendingDraft !== null} draft={pendingDraft ? {...pendingDraft, answers: Object.fromEntries(questions.filter(q => hasAnswer(pendingDraft.answersByExercise[q.exerciseId]?.[q.questionNumber])).map(q => [q.id, pendingDraft.answersByExercise[q.exerciseId][q.questionNumber]]))} : null} onResume={handleResume} onReset={handleReset}/>
            <SubmitDialog
                isOpen={showSubmitDialog}
                answered={answeredCount}
                total={totalQuestions}
                onBack={handleCloseSubmit}
                onSubmit={handleConfirmSubmit}/>
                </>
                )}
        </div>
    );
};

export default ListeningExamContent;
