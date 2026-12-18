import Toast from "../../../ui/Toast";
import { useEffect, useRef, useState} from 'react';
import ReadingPanel from "./ReadingPanel.jsx";
import TrueFalseNGQuestions from "./TrueFalseNGQuestions.jsx";
import FillBlankNotes from "./FillBlankNotes.jsx";
import MultipleChoiceQuestions from "./MultipleChoiceQuestions.jsx";
import YesNoNGQuestions from "./YesNoNGQuestions.jsx";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import EmptyAnswerDialog from "./EmptyAnswerDialog.jsx";
import TimeUpDialog from "./TimeUpDialog.jsx";
import ResetDraftDialog from "../ResetDraftDialog.jsx";
import {calculateReadingBand, gradeReading} from "../../../../utils/readingGrader.js";
import ExamHeader from "./ExamHeader.jsx";
import { getAccessToken } from "../../../../services/authApi";
import { API_BASE_URL } from "../../../../constant/apiConfig";
const EXAM_DURATION = 60 * 60;
const BASE = API_BASE_URL;

const ReadingExamContent = ({ ReadingTest, part, userId, storageKey, firstPart, reviewMode, isExam, attemptId }) => {
    const [dialogbox, setDialogbox] = useState(false);
    const [dataquestion,SetDataquestion] = useState(null);
    const [isRestored, setRestored] = useState(false);
    const [pendingDraft, setPendingDraft] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [draftError, setDraftError] = useState("");
    const submissionLock = useRef(false);
    const submittedRef = useRef(false);
    const [answers, setAnswers] = useState({});
    // Chỉ đi thi mới giới hạn giờ. Luyện tập không hiện đồng hồ, chỉ đếm ngầm để ghi thời gian làm bài.
    const [elapsed, setElapsed] = useState(0);
    const timeLeft = Math.max(0, EXAM_DURATION - elapsed);
    const timeUp = isExam && timeLeft === 0;
    const autoSubmitted = useRef(false);
    const [activePart, setActivePart] = useState(firstPart);
    const [submitting, setSubmitting] = useState(false);
    const [fontFamily, setFontFamily] = useState("Source Serif 4");
    const [fontSize, setFontSize] = useState(16);
    const [reviewData, setReviewData] = useState({});
    const hasAnswers = (answers) => {
        return Object.values(answers).some(answer => Array.isArray(answer) ? answer.some(value => String(value ?? "").trim() !== "") : String(answer ?? "").trim() !== ""
        );
    };
    const allParts = (ReadingTest?.readingExercises ?? [])
        .filter(e => part == null || String(e.passage) === String(part))
        .map(e => ({id: e.passage, questions: (dataquestion ?? []).filter(q => String(q.exerciseId) === String(e.id)).sort((a, b) => a.questionNumber - b.questionNumber)}));
    // Khi xem lại, chỉ hiện những Passage thực sự có trong lượt làm (có thể chỉ luyện 1 Passage).
    const reviewedParts = reviewMode ? allParts.filter(p => p.questions.some(q => reviewData[q.id])) : [];
    const parts = reviewedParts.length > 0 ? reviewedParts : allParts;
    const shownPart = parts.some(p => String(p.id) === String(activePart)) ? activePart : parts[0]?.id;
    const activeExercise = ReadingTest?.readingExercises?.find((e) => String(e.passage) === String(shownPart));
    const currentquestion = (dataquestion ?? []).filter(q => String(q.exerciseId) === String(activeExercise?.id))
    const navigate = useNavigate();
    const returnTo = useLocation().state?.returnTo;
    const [searchParams] = useSearchParams();
    const focusQuestionId = searchParams.get("question");
    const resultPath = `/reading/result/${attemptId}/review${part != null ? `?part=${encodeURIComponent(part)}` : ""}`;
    const handleAnswerChange = (questionId, value) => {
        if (reviewMode) return;
        if (!isRestored || timeUp || submissionLock.current || submittedRef.current) return;
        setAnswers(prev => ({ ...prev, [questionId]: value }));
    };

    // Bản nháp cũ chỉ lưu timeLeft.
    const getDraftElapsed = (draft) => draft.elapsed ?? EXAM_DURATION - draft.timeLeft;

    const clearDraft = () => {
        try {
            localStorage.removeItem(storageKey);
        } catch (error) {
            setDraftError("Không thể xóa bản nháp trên trình duyệt.");
            console.error(error);
        }
    };

    const handleResume = () => {
        if (!pendingDraft) return;
        setAnswers(pendingDraft.answers);
        setElapsed(getDraftElapsed(pendingDraft));
        const validPart = ReadingTest.readingExercises.some(e =>
            String(e.passage) === String(pendingDraft.activePart));
        setActivePart(part ?? (validPart ? pendingDraft.activePart : firstPart));
        setPendingDraft(null);
        setRestored(true);
    };

    const handleReset = () => {
        clearDraft();
        setAnswers({});
        setElapsed(0);
        autoSubmitted.current = false;
        setActivePart(firstPart);
        setPendingDraft(null);
        setSubmitError("");
        setDialogbox(false);
        setRestored(true);
    };

    // Câu có thể nằm ở Part khác: mở Part đó trước, đợi hiện ra rồi mới cuộn tới.
    const goToQuestion = (question) => {
        const exercise = ReadingTest.readingExercises.find(e => String(e.id) === String(question.exerciseId));
        if (exercise) setActivePart(exercise.passage);
        requestAnimationFrame(() => requestAnimationFrame(() => {
            document.getElementById(`question-${question.questionNumber}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        }));
    };

    const openSubmit = () => {
        if (isRestored && dataquestion?.length && !submissionLock.current && !submittedRef.current) {
            setSubmitError("");
            setDialogbox(true);
        }
    };
    const HandleSubmit = async () => {
        if (!dataquestion?.length || !isRestored || submissionLock.current || submittedRef.current) return;
        submissionLock.current = true;
        setSubmitting(true);
        setSubmitError("");
        try {
            const questionsToGrade =
                part == null
                    ? dataquestion
                    : dataquestion.filter(
                        q => String(q.exerciseId) === String(activeExercise?.id)
                    );

            const result = gradeReading(questionsToGrade, answers);
            const readingAnswers = result.details.map(detail => ({
                questionId: detail.questionId,
                userAnswer: Array.isArray(detail.userAnswer)
                    ? JSON.stringify(detail.userAnswer)
                    : String(detail.userAnswer ?? ""),
                isCorrect: detail.isCorrect
            }));
            const completedAt = new Date();
            const durationSeconds = isExam ? Math.min(elapsed, EXAM_DURATION) : elapsed;

            const startedAt = new Date(
                completedAt.getTime() - durationSeconds * 1000
            );

            const payload = {
                testId: ReadingTest.id,
                score: calculateReadingBand(result.correctCount,result.totalQuestions),
                totalQuestions: result.totalQuestions,
                correctAnswersNum: result.correctCount,
                startedAt: startedAt.toISOString(),
                completedAt: completedAt.toISOString(),
                userid: userId,
                userReadingAnswers: readingAnswers
            };

            const token = getAccessToken();
            const response = await fetch(
                `${BASE}/api/users/${userId}/reading-attempts`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { Authorization: `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify(payload)
                }
            );

            if (!response.ok) {
                const errData = await response.json().catch(() => null);
                console.error("Backend 400:", errData);
                throw new Error(errData?.message || `Không thể lưu kết quả Reading (HTTP ${response.status})`);            }

            const savedResult = await response.json();

            if (savedResult?.id == null) throw new Error("API chưa trả về ID kết quả.");

            // Ngăn auto-save tạo lại bản nháp sau khi nộp thành công.
            submittedRef.current = true;
            clearDraft();
            setRestored(false);
            setDialogbox(false);
            navigate(`/reading/result/${savedResult.id}/review${part != null ? `?part=${part}` : ""}`, { state: { timeUp } });
        } catch (error) {
            console.error("Lỗi submit Reading:", error);
            setSubmitError(error.message || "Không thể nộp bài. Tiến độ vẫn được giữ lại.");
            setDialogbox(false);
        } finally {
            submissionLock.current = false;
            setSubmitting(false);
        }
    };

    // Tải câu hỏi một lần cho mỗi đề/chế độ, không tải lại khi đổi Passage.
    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        const fetchData = async () => {
            try {
                const token = getAccessToken();
                const exercises = part == null
                    ? ReadingTest.readingExercises
                    : ReadingTest.readingExercises.filter(e => String(e.passage) === String(part));
                const results = await Promise.all(exercises.map(async exercise => {
                    const response = await fetch(
                        `${BASE}/api/reading-exercises/${exercise.id}/reading-questions`,
                        {
                            signal: controller.signal,
                            headers: token ? { Authorization: `Bearer ${token}` } : {}
                        }
                    );
                    if (!response.ok) throw new Error(`Không lấy được câu hỏi (HTTP ${response.status})`);
                    const data = await response.json();
                    const items = Array.isArray(data) ? data : data?.items;
                    if (!Array.isArray(items)) throw new Error("Dữ liệu câu hỏi không hợp lệ.");
                    return items.map(q => ({ ...q, exerciseId: q.exerciseId ?? exercise.id }));
                }));
                if (active) SetDataquestion(results.flat());
            } catch (error) {
                if (active && error.name !== "AbortError") setLoadError(error.message);
            }
        };
        fetchData();
        return () => { active = false; controller.abort(); };
    }, [storageKey]);

    useEffect(() => {
        if (!reviewMode || !attemptId) return;

        const fetchReview = async () => {
            const token = getAccessToken();

            const response = await fetch(
                `${BASE}/api/users/${userId}/reading-attempts/${attemptId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                setLoadError("Không thể tải bài làm");
                return;
            }

            const data = await response.json();

            const reviews = {};
            const userAnswers = {};

            data.userReadingAnswers.forEach(q => {
                reviews[q.questionId] = q;

                let answer = q.userAnswer;

                try {
                    answer = JSON.parse(answer);
                } catch {
                    // Giữ nguyên đáp án dạng string
                }

                userAnswers[q.questionId] = answer;
            });

            setReviewData(reviews);
            setAnswers(userAnswers);
            setRestored(true);
        };

        fetchReview();
    }, [reviewMode, attemptId, userId]);

    // Mở đúng Passage và cuộn tới câu được chọn từ trang lịch sử.
    useEffect(() => {
        if (!reviewMode || !isRestored || !dataquestion || !focusQuestionId) return;
        const question = dataquestion.find(q => String(q.id) === focusQuestionId);
        const exercise = ReadingTest.readingExercises.find(e => String(e.id) === String(question?.exerciseId));
        if (!exercise) return;
        let frame = requestAnimationFrame(() => {
            setActivePart(exercise.passage);
            frame = requestAnimationFrame(() => {
                document.getElementById(`question-${question.questionNumber}`)?.scrollIntoView({ block: "center" });
            });
        });
        return () => cancelAnimationFrame(frame);
    }, [reviewMode, isRestored, dataquestion, focusQuestionId, ReadingTest]);

    // Kiểm tra bản nháp sau khi tải câu hỏi, trước khi cho phép auto-save.
    useEffect(() => {
        if (reviewMode) return;
        if (dataquestion == null) return;
        try {
            const draft = JSON.parse(localStorage.getItem(storageKey) || "null");
            const validDraft = draft && draft.answers && typeof draft.answers === "object" &&
                !Array.isArray(draft.answers) && Number.isInteger(getDraftElapsed(draft)) &&
                getDraftElapsed(draft) >= 0;
            if (validDraft && hasAnswers(draft.answers)) {
                setPendingDraft(draft);
                return;
            }
        } catch (error) {
            console.error("Không thể đọc bản nháp Reading:", error);
            setDraftError("Không thể đọc bản nháp cũ. Có thể tiếp tục làm bài mới.");
        }
        setRestored(true);
    }, [dataquestion, storageKey]);

    // Tự lưu tiến độ khi đáp án, thời gian hoặc Passage thay đổi.
    useEffect(() => {
        if (reviewMode) return;
        if (!isRestored || submittedRef.current) return;
        try {
            if (!hasAnswers(answers)) {
                localStorage.removeItem(storageKey);
                return;
            }
            localStorage.setItem(storageKey, JSON.stringify({
                answers,
                elapsed,
                activePart,
                updatedAt: new Date().toISOString()
            }));

        } catch (error) {
            console.error("Không thể lưu bản nháp Reading:", error);
            setDraftError("Không thể tự lưu tiến độ trên trình duyệt.");
        }
    }, [answers, elapsed, activePart, isRestored, storageKey, reviewMode]);

    // Tạm dừng khi chưa chọn tiếp tục/làm lại, hoặc đang gửi kết quả.
    const timerRunning = !reviewMode && isRestored && !submitting && !timeUp && !submittedRef.current;
    useEffect(() => {
        if (!timerRunning) return;
        // Tính theo giờ thật: trình duyệt làm chậm setInterval khi tab bị ẩn.
        let last = Date.now();
        const timer = setInterval(() => {
            const seconds = Math.floor((Date.now() - last) / 1000);
            if (seconds <= 0) return;
            last += seconds * 1000;
            setElapsed(prev => prev + seconds);
        }, 1000);
        return () => clearInterval(timer);
    }, [timerRunning]);

    // Hết giờ thi: tự nộp đúng một lần. Nộp lỗi thì người dùng bấm "Nộp lại".
    useEffect(() => {
        if (!timeUp || !isRestored || !dataquestion?.length || submissionLock.current || autoSubmitted.current) return;
        const timer = setTimeout(() => {
            autoSubmitted.current = true;
            if (hasAnswers(answers)) HandleSubmit();
        });
        return () => clearTimeout(timer);
    });



    const groupedQuestions = currentquestion.reduce((acc, question) => {
        const type = question.questionType;

        if (!acc[type]) {
            acc[type] = [];
        }

        acc[type].push(question);

        return acc;
    }, {});

    const renderQuestionGroup = (type, questions) => {
        switch (type) {
            case "True-False":
                return (
                    <TrueFalseNGQuestions
                        question={questions}
                        answers={answers}
                        onAnswerChange={handleAnswerChange}
                        fontFamily={fontFamily}
                        fontSize={fontSize}
                        reviewMode={reviewMode}
                        reviewData={reviewData}
                    />
                );

            case "Fill-in-Blank":
                return (
                    <FillBlankNotes
                        question={questions}
                        answers={answers}
                        onAnswerChange={handleAnswerChange}
                        fontFamily={fontFamily}
                        fontSize={fontSize}
                        reviewMode={reviewMode}
                        reviewData={reviewData}
                    />
                );

            case "Yes-No":
                return (
                    <YesNoNGQuestions
                        question={questions}
                        answers={answers}
                        onAnswerChange={handleAnswerChange}
                        fontFamily={fontFamily}
                        fontSize={fontSize}
                        reviewMode={reviewMode}
                        reviewData={reviewData}
                    />
                );

            case "Multiple-Choice":
                return (
                    <MultipleChoiceQuestions
                        question={questions}
                        answers={answers}
                        onAnswerChange={handleAnswerChange}
                        fontFamily={fontFamily}
                        fontSize={fontSize}
                        reviewMode={reviewMode}
                        reviewData={reviewData}
                    />
                );

            default:
                return null;
        }
    };

    if (loadError) {
        return <div role="alert" className="min-h-screen flex items-center justify-center text-red-700"><Toast message={loadError} type="error" />{loadError}</div>;
    }
    if (dataquestion == null || (!isRestored && !pendingDraft && !submittedRef.current)) {
        return <div className="min-h-screen flex items-center justify-center">Đang tải đề...</div>;
    }
    return (
        <div className="min-h-screen flex flex-col font-sans">
            <main className="flex-1">
                <div
                    className="flex flex-col h-screen overflow-hidden text-[#1a1a12] leading-[1.5em] select-none p-3 md:p-6 gap-3 md:gap-4 box-border font-['Space_Grotesk']"
                    style={{ backgroundColor: 'rgb(111,149,82)', backgroundImage: 'linear-gradient(rgba(255,255,255,0.18) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.18) 1px,transparent 1px)', backgroundSize: '20px 20px' }}
                >

                    {/* HEADER */}
                    <ExamHeader
                        testId={ReadingTest.id}
                        answers={answers}
                        parts={parts}
                        currentPart={shownPart}
                        onPartChange={setActivePart}
                        fontFamily={fontFamily}
                        setFontFamily={setFontFamily}
                        fontSize={fontSize}
                        setFontSize={setFontSize}
                        timeSeconds={isExam ? timeLeft : null}
                        onSubmit={openSubmit}
                        submitting={submitting}
                        disabled={!isRestored || !dataquestion?.length}
                        reviewMode={reviewMode}
                        reviewData={reviewData}
                        backTo={reviewMode ? returnTo ?? resultPath : undefined}
                        resultTo={resultPath}
                        resultState={{ returnTo }}
                    />
                    {(draftError || submitError) && !timeUp && (
                        <div role="alert" className="shrink-0 rounded-xl border-2 border-[#1a1a12] bg-[#faf7ee] px-4 py-2 text-sm font-semibold text-red-700"><Toast message={submitError || draftError} type="error" />
                            {submitError || draftError}
                        </div>
                    )}

                    {/* BODY */}
                    <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0 gap-3 md:gap-0">

                        <ReadingPanel exercise={activeExercise}    fontFamily={fontFamily} fontSize={fontSize} />

                        <div className="hidden md:flex w-[14px] shrink-0 items-center justify-center cursor-col-resize">
                            <div className="w-[6px] rounded-[6px] transition-[height,background] duration-150 bg-[#a8c05f]" style={{ height: '64px' }}>
                            </div>
                        </div>

                        <div className="flex flex-col overflow-hidden min-w-0 relative flex-[50_1_0px]">
                            <div className="flex-1 w-full relative overflow-hidden bg-white border-[3px] border-[#1a1a12] rounded-[18px] shadow-[rgba(0,0,0,0.15)_0px_4px_0px]">
                                <div className="overflow-y-auto min-h-0 absolute top-0 left-0 w-full h-full px-5 md:px-9 py-7" style={{ scrollbarGutter: 'stable', fontFamily: `"${fontFamily}", serif`,
                                    fontSize: `${fontSize}px`}}>
                                    <div className="relative cursor-note select-text">
                                        <div className="flex flex-col gap-10 ml-0.5">
                                            {Object.entries(groupedQuestions).map(([type, questions]) => (
                                                <div key={type}>
                                                    {renderQuestionGroup(type, questions)}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </main>
            <ResetDraftDialog
                isOpen={pendingDraft !== null}
                draft={pendingDraft}
                onResume={handleResume}
                onReset={handleReset}
            />
            {timeUp && isRestored && (
                <TimeUpDialog
                    hasAnswers={hasAnswers(answers)}
                    submitting={submitting}
                    error={submitError}
                    listHref="/reading"
                    onRetry={HandleSubmit}
                    onRestart={handleReset}
                />
            )}
            {dialogbox && !timeUp && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <EmptyAnswerDialog
                        isOpen={dialogbox}
                        questions={dataquestion ?? []}
                        answers={answers}
                        part={part}
                        onClose={() => { if (!submissionLock.current) setDialogbox(false); }}
                        onConfirm={HandleSubmit}
                        onGoToQuestion={goToQuestion}
                    />
                </div>
            )}
        </div>
    );
};

export default ReadingExamContent;
