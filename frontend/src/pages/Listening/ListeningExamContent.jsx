import Toast from "../../components/ui/Toast";
import {useLocation, useNavigate, useSearchParams} from "react-router-dom";
import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import MultipleChoiceGroup from "../../components/sections/listening/MultipleChoiceGroup.jsx";
import NoteCompletionPart4 from "../../components/sections/listening/NoteCompletionPart4.jsx";
import ListeningNotesPanel from "../../components/sections/listening/ListeningNotesPanel.jsx";
import AudioPlayer from "../../components/sections/listening/AudioPlayer.jsx";
import ExamAudioPlayer from "../../components/sections/listening/ExamAudioPlayer.jsx";
import ExamHeader from "../../components/sections/shared/exam/ExamHeader.jsx";
import EmptyAnswerDialog from "../../components/sections/shared/exam/EmptyAnswerDialog.jsx";
import TimeUpDialog from "../../components/sections/shared/exam/TimeUpDialog.jsx";
import ResetDraftDialog from "../../components/sections/shared/exam/ResetDraftDialog.jsx";
import {getAnswerSlots, getQuestionNumbers, getSubmittedAnswer, isBlankCorrect, restoreAnswers} from "../../utils/listeningGrader.js";
import {getListeningQuestionsTest, submitTest} from "../../services/listeningAdminApi.js";
import {
    getListeningDraft,
    restartListeningDraft,
    saveListeningDraft,
    saveListeningDraftOnExit,
    waitForListeningDraft
} from "../../services/listeningDraftApi.js";
import {getAccessToken} from "../../services/authApi";
import {EXAM_SPACING, EXAM_ZOOM} from "../../utils/examTests.js";
import {getCoveredNumbers} from "../../utils/questionNumbers.js";
import API_URL from "../../constant/apiConfig";
const rangeLabel = numbers => {
    if (!numbers.length) return "Questions";
    if (numbers.length === 1) return `Question ${numbers[0]}`;
    const contiguous = numbers.every((n, i) => n === numbers[0] + i);
    return `Questions ${contiguous ? `${numbers[0]} – ${numbers.at(-1)}` : numbers.join(", ")}`;
};
const EXAM_DURATION = 45 * 60;
const hasAnswer = value => Array.isArray(value) ? value.some(hasAnswer) : value != null && String(value).trim() !== "";
const hasAnswers = answersByExercise => Object.values(answersByExercise).some(answers => Object.values(answers ?? {}).some(hasAnswer));
const hasNotes = notes => Object.values(notes ?? {}).some(hasAnswer);
const AUTO_SAVE_DELAY = 800;
// Thời gian làm bài và vị trí audio chạy liên tục nên lưu định kỳ.
const PROGRESS_SAVE_INTERVAL = 15000;
const parseJson = (value, fallback) => {
    try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
};
// Câu nhiều ô trống hoặc nhiều đáp án được lưu thành mảng, còn lại giữ nguyên chữ đã nhập.
const parseDraftAnswer = value => value.startsWith("[") ? parseJson(value, value) : value;


const ListeningExamContent = ({ListeningTest, part, userId, attemptMode, firstPart, reviewMode = false, isExam = false, attemptId = null}) => {
    const [answersByExercise, setAnswersByExercise] = useState({});
    const [notesByExercise, setNotesByExercise] = useState({});
    const [fontSize, setFontSize] = useState(reviewMode ? 19 : 16);
    const [fontFamily, setFontFamily] = useState("Source Serif 4");
    // Chỉ đi thi mới giới hạn giờ. Luyện tập không hiện đồng hồ, chỉ đếm ngầm để ghi thời gian làm bài.
    const [elapsed, setElapsed] = useState(0);
    const timeLeft = Math.max(0, EXAM_DURATION - elapsed);
    const timeUp = isExam && timeLeft === 0;
    const [currentPart, setCurrentPart] = useState(firstPart);
    const [showSubmitDialog, setShowSubmitDialog] = useState(false);
    const [loadedQuestions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isRestored, setRestored] = useState(false);
    const [pendingDraft, setPendingDraft] = useState(null);
    const [draftError, setDraftError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [reviewData, setReviewData] = useState({});
    const [savedAnswers, setSavedAnswers] = useState(null);
    const [transcripts, setTranscripts] = useState({});
    // Đi thi: vị trí audio để nghe tiếp sau khi tải lại trang. Đổi session là phát lại từ đầu.
    const [audioStart, setAudioStart] = useState({ session: 0 });
    const audioProgress = useRef(null);
    const submissionLock = useRef(false);
    const autoSubmitted = useRef(false);
    const focusedRef = useRef(false);
    // Bản nháp mới nhất để lưu khi thoát trang; null khi không được phép lưu.
    const latestDraft = useRef(null);
    const hasSavedDraft = useRef(false);

    const navigate = useNavigate();
    const returnTo = useLocation().state?.returnTo;
    const [searchParams] = useSearchParams();
    const focusQuestionId = searchParams.get("question");
    const partQuery = part != null ? `?part=${encodeURIComponent(part)}` : "";
    const resultPath = `/listening/result/${attemptId}${partQuery}`;

    const exercises = useMemo(() => {
        const list = [...(ListeningTest?.listeningExercises ?? [])].sort((a, b) => Number(a.part) - Number(b.part));
        return part == null ? list : list.filter(e => String(e.part) === String(part));
    }, [ListeningTest, part]);

    // Đề không kèm đáp án. Khi xem lại thì lấy đáp án và giải thích từ lượt làm bài.
    const questions = useMemo(() => loadedQuestions.map(question => {
        const review = reviewData[question.id];
        return review ? {
            ...question,
            explanation: review.explanation,
            listeningQuestionOptions: review.listeningQuestionOptions,
            listeningFillBlankAnswers: review.listeningFillBlankAnswerDtos
        } : question;
    }), [loadedQuestions, reviewData]);
    const examTracks = exercises.filter(e => e.audioUrl).map(e => ({ part: e.part, src: e.audioUrl }));

    // Mỗi số câu là một ô: câu điền ghi chú có nhiều chỗ trống thì chiếm nhiều ô.
    const slots = useMemo(() => getAnswerSlots(questions), [questions]);
    const getSlotAnswer = slot => answersByExercise[slot.exerciseId]?.[slot.questionNumber];
    const slotAnswers = Object.fromEntries(slots.map(slot => [slot.id, getSlotAnswer(slot)]));
    const slotReviews = Object.fromEntries(slots.filter(slot => reviewData[slot.questionId]).map(slot => [slot.id, {
        isCorrect: slot.hasManyBlanks ? isBlankCorrect(getSlotAnswer(slot), slot.correctAnswer) : reviewData[slot.questionId].isCorrect
    }]));

    const allParts = exercises.map(exercise => ({
        id: Number(exercise.part),
        questions: slots.filter(slot => String(slot.exerciseId) === String(exercise.id))
    }));
    // Khi xem lại, chỉ hiện những Part thực sự có trong lượt làm (có thể chỉ luyện 1 Part).
    const reviewedParts = reviewMode ? allParts.filter(p => p.questions.some(slot => slotReviews[slot.id])) : [];
    const parts = reviewedParts.length > 0 ? reviewedParts : allParts;
    const activePart = parts.some(p => String(p.id) === String(currentPart)) ? Number(currentPart) : parts[0]?.id;
    const activeExercise = exercises.find(e => Number(e.part) === activePart);
    const answers = answersByExercise[activeExercise?.id] ?? {};
    const currentQuestions = questions.filter(q => String(q.exerciseId) === String(activeExercise?.id)).sort((a, b) => Number(a.questionNumber) - Number(b.questionNumber));
    const currentNumbers = (parts.find(p => p.id === activePart)?.questions ?? []).flatMap((slot, _, all) => getCoveredNumbers(slot, all));

    // Tạm dừng khi chưa chọn tiếp tục/làm lại, hoặc đang gửi kết quả.
    const timerRunning = !reviewMode && !loading && !error && isRestored && !submitting && !submitted && !timeUp;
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

    // Tải câu hỏi. Component được gắn key theo đề/chế độ nên không cần đặt lại state.
    useEffect(() => {
        const controller = new AbortController();
        getListeningQuestionsTest(exercises, controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;
                setQuestions(data);
                setLoading(false);
            })
            .catch(err => {
                if (controller.signal.aborted) return;
                setError(err.message);
                setLoading(false);
            });
        return () => controller.abort();
    }, [exercises]);

    useEffect(() => {
        if (!reviewMode || !attemptId) return;
        const controller = new AbortController();
        const fetchReview = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/users/${userId}/listening-attempts/${attemptId}`,
                    { signal: controller.signal, headers: { Authorization: `Bearer ${getAccessToken()}` } }
                );
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();

                const reviews = {};
                const answersByQuestion = {};
                (data.userListeningAnswers ?? []).forEach(q => {
                    reviews[q.questionId] = q;
                    let answer = q.userAnswer;
                    try { answer = JSON.parse(answer); } catch { /* giữ nguyên đáp án dạng chữ */ }
                    answersByQuestion[q.questionId] = answer;
                });
                if (controller.signal.aborted) return;
                setReviewData(reviews);
                setTranscripts(Object.fromEntries((data.transcripts ?? []).map(t => [t.exerciseId, t.transcript])));
                setSavedAnswers(answersByQuestion);
            } catch (err) {
                if (controller.signal.aborted) return;
                console.error("Lỗi tải review Listening:", err);
                setError("Không thể tải bài làm Listening: " + err.message);
            }
        };
        fetchReview();
        return () => controller.abort();
    }, [reviewMode, attemptId, userId]);

    useEffect(() => {
        if (!savedAnswers || !questions.length) return;
        setAnswersByExercise(restoreAnswers(questions, savedAnswers));
        setRestored(true);
    }, [savedAnswers, questions]);

    // Câu có thể nằm ở Part khác: mở Part đó trước, đợi hiện ra rồi mới cuộn tới.
    const goToQuestion = (slot, behavior = "smooth") => {
        const exercise = exercises.find(e => String(e.id) === String(slot.exerciseId));
        if (exercise) setCurrentPart(exercise.part);
        requestAnimationFrame(() => requestAnimationFrame(() => {
            document.getElementById(`question-${slot.questionNumber}`)?.scrollIntoView({ behavior, block: "center" });
        }));
    };

    // Mở đúng Part và cuộn tới câu được chọn từ trang lịch sử.
    useEffect(() => {
        if (!reviewMode || !isRestored || !focusQuestionId || focusedRef.current) return;
        const slot = slots.find(item => String(item.questionId) === focusQuestionId);
        if (!slot) return;
        focusedRef.current = true;
        goToQuestion(slot, "auto");
    });

    // Tìm bài đang làm dở sau khi tải câu hỏi, trước khi cho phép tự lưu.
    useEffect(() => {
        if (reviewMode || loading || error) return;
        let active = true;
        getListeningDraft(ListeningTest.id, attemptMode)
            .then(draft => {
                if (!active) return;
                hasSavedDraft.current = draft != null;
                if (draft) setPendingDraft(draft);
                else setRestored(true);
            })
            // Không cho làm tiếp khi chưa biết có bài dở hay không, tránh lưu đè lên bài cũ.
            .catch(err => { if (active) setError(err.message); });
        return () => { active = false; };
    }, [loading, error, ListeningTest.id, attemptMode, reviewMode]);

    const isDraftEmpty = !hasAnswers(answersByExercise) && !hasNotes(notesByExercise);
    useEffect(() => {
        const canSave = !reviewMode && isRestored && !submitting && !submitted;
        latestDraft.current = !canSave ? null : {
            isEmpty: isDraftEmpty,
            build: () => ({
                answers: questions
                    .map(question => ({ questionId: question.id, userAnswer: getSubmittedAnswer(question, answersByExercise) }))
                    .filter(({ userAnswer }) => hasAnswer(parseDraftAnswer(userAnswer))),
                progress: JSON.stringify({ elapsed, activePart, notes: notesByExercise, audio: audioProgress.current })
            })
        };
    });

    const saveDraft = useCallback(async () => {
        const draft = latestDraft.current;
        if (!draft || (draft.isEmpty && !hasSavedDraft.current)) return;
        try {
            // Xóa hết câu trả lời và ghi chú thì không còn là bài làm dở.
            if (draft.isEmpty) await restartListeningDraft(ListeningTest.id, attemptMode);
            else await saveListeningDraft(ListeningTest.id, attemptMode, draft.build());
            hasSavedDraft.current = !draft.isEmpty;
            setDraftError("");
        } catch (err) {
            console.error("Lỗi lưu bài Listening đang làm dở:", err);
            setDraftError(err.message);
        }
    }, [ListeningTest.id, attemptMode]);

    // Tự lưu sau khi đổi đáp án, ghi chú hoặc Part.
    useEffect(() => {
        if (reviewMode || !isRestored || submitting || submitted) return;
        const timer = setTimeout(saveDraft, AUTO_SAVE_DELAY);
        return () => clearTimeout(timer);
    }, [answersByExercise, notesByExercise, activePart, reviewMode, isRestored, submitting, submitted, saveDraft]);

    useEffect(() => {
        if (!timerRunning) return;
        const timer = setInterval(saveDraft, PROGRESS_SAVE_INTERVAL);
        return () => clearInterval(timer);
    }, [timerRunning, saveDraft]);

    // Lưu lần cuối khi đóng tab hoặc chuyển sang trang khác trong web.
    useEffect(() => {
        const handlePageHide = () => {
            const draft = latestDraft.current;
            if (draft && !draft.isEmpty) saveListeningDraftOnExit(ListeningTest.id, attemptMode, draft.build());
        };
        window.addEventListener("pagehide", handlePageHide);
        return () => {
            window.removeEventListener("pagehide", handlePageHide);
            saveDraft();
        };
    }, [ListeningTest.id, attemptMode, saveDraft]);

    const handleAnswerChange = (qid, value) => {
        if (reviewMode || !activeExercise || !isRestored || timeUp || submissionLock.current || submitted) return;
        setAnswersByExercise(prev => ({ ...prev, [activeExercise.id]: { ...prev[activeExercise.id], [qid]: value } }));
    };

    const handleResume = () => {
        if (!pendingDraft) return;
        const progress = parseJson(pendingDraft.progress, {});
        const savedByQuestion = Object.fromEntries(
            pendingDraft.answers.map(({ questionId, userAnswer }) => [questionId, parseDraftAnswer(userAnswer)])
        );
        setAnswersByExercise(restoreAnswers(questions, savedByQuestion));
        setNotesByExercise(progress.notes ?? {});
        setElapsed(progress.elapsed ?? 0);
        audioProgress.current = progress.audio ?? null;
        setAudioStart(prev => ({ ...progress.audio, session: prev.session + 1 }));
        const validPart = exercises.some(e => String(e.part) === String(progress.activePart));
        setCurrentPart(part ?? (validPart ? progress.activePart : firstPart));
        setPendingDraft(null);
        setRestored(true);
    };
    const handleReset = async () => {
        try {
            await restartListeningDraft(ListeningTest.id, attemptMode);
            hasSavedDraft.current = false;
            setDraftError("");
        } catch (err) {
            console.error("Lỗi xóa bài Listening đang làm dở:", err);
            setDraftError(err.message);
            return;
        }
        setAnswersByExercise({});
        setNotesByExercise({});
        setElapsed(0);
        audioProgress.current = null;
        setAudioStart(prev => ({ session: prev.session + 1 }));
        autoSubmitted.current = false;
        setCurrentPart(firstPart);
        setPendingDraft(null);
        setSubmitError("");
        setShowSubmitDialog(false);
        setRestored(true);
    };
    const handleOpenSubmit = () => {
        if (reviewMode || !isRestored || !questions.length || submissionLock.current || submitted) return;
        setSubmitError("");
        setShowSubmitDialog(true);
    };
    const handleConfirmSubmit = async () => {
        if (!questions.length || !isRestored || submissionLock.current || submitted) return;
        submissionLock.current = true;
        setSubmitting(true);
        setSubmitError("");
        try {
            const completedAt = new Date();
            const durationSeconds = isExam ? Math.min(elapsed, EXAM_DURATION) : elapsed;
            const payload = {
                testId: ListeningTest.id,
                // Server chuyển bài đang làm dở cùng cách làm này thành đã nộp.
                mode: attemptMode,
                startedAt: new Date(completedAt.getTime() - durationSeconds * 1000).toISOString(),
                completedAt: completedAt.toISOString(),
                // Server chấm điểm, trình duyệt chỉ gửi câu trả lời.
                userListeningAnswers: questions.map(question => ({
                    questionId: question.id,
                    userAnswer: getSubmittedAnswer(question, answersByExercise)
                }))
            };
            await waitForListeningDraft();
            const savedResult = await submitTest(userId, payload);
            if (savedResult?.id == null) throw new Error("API chưa trả về ID kết quả.");
            // Ngăn tự lưu tạo lại bài đang làm dở sau khi nộp thành công.
            setSubmitted(true);
            navigate(`/listening/result/${savedResult.id}${partQuery}`, { state: { timeUp } });
        } catch (error) {
            console.error("Lỗi submit Listening:", error);
            setSubmitError(error.message || "Không thể nộp bài. Tiến độ vẫn được giữ lại.");
        } finally {
            submissionLock.current = false;
            setSubmitting(false);
            setShowSubmitDialog(false);
        }
    };

    // Hết giờ thi: tự nộp đúng một lần. Nộp lỗi thì người dùng bấm "Nộp lại".
    useEffect(() => {
        if (!timeUp || !isRestored || !questions.length || autoSubmitted.current) return;
        const timer = setTimeout(() => {
            if (submissionLock.current) return;
            autoSubmitted.current = true;
            if (hasAnswers(answersByExercise)) handleConfirmSubmit();
        });
        return () => clearTimeout(timer);
    });

    const groupedQuestions = currentQuestions.reduce((acc, question) => {
        const type = question.questionType;
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(question);
        return acc;
    }, {});
    const renderQuestionGroup = (type, questions) => {
        // Khi làm bài, tiêu đề nằm ngay trong từng nhóm câu giống Reading.
        const heading = !reviewMode && (
            <h3 className="font-['Space_Grotesk'] text-[22px] font-bold leading-tight text-[#1a1a12]">
                {rangeLabel(type === "Multiple-Choice"
                    ? questions.flatMap(question => getCoveredNumbers(question, questions))
                    : questions.flatMap(getQuestionNumbers))}
            </h3>
        );
        const common = {heading, questions, answers, onChange: handleAnswerChange, fontSize, reviewMode, reviewData,};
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
            className={`fixed inset-0 flex flex-col overflow-hidden text-[#1a1a12] leading-[1.5em] box-border font-['Space_Grotesk',ui-sans-serif,system-ui,sans-serif] ${reviewMode ? "p-3 md:p-5 gap-3 md:gap-3.5" : EXAM_SPACING}`}
            style={{
                backgroundColor: "rgb(111,149,82)",
                backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
            }}
        >
            <ExamHeader
                answers={slotAnswers}
                parts={parts}
                currentPart={activePart}
                onPartChange={setCurrentPart}
                fontFamily={fontFamily}
                setFontFamily={setFontFamily}
                fontSize={fontSize}
                setFontSize={setFontSize}
                timeSeconds={isExam ? timeLeft : null}
                onSubmit={handleOpenSubmit}
                submitting={submitting}
                disabled={!isRestored || !questions.length}
                reviewMode={reviewMode}
                reviewData={slotReviews}
                backTo={reviewMode ? returnTo ?? resultPath : `/listening/exam/${ListeningTest.id}`}
                resultTo={resultPath}
                resultState={{ returnTo }}
            >
                {/* Đi thi: một trình phát chạy liền các Part. Còn lại: đổi Part thì trình phát được tạo lại, audio cũ dừng hẳn. */}
                {isExam ? !timeUp && isRestored && (
                    <ExamAudioPlayer
                        key={audioStart.session}
                        tracks={examTracks}
                        start={audioStart}
                        onProgress={progress => { audioProgress.current = progress; }}
                    />
                ) : <AudioPlayer key={activeExercise?.id} src={activeExercise?.audioUrl} />}
            </ExamHeader>
            {(draftError || submitError) && !timeUp && (
                <div role="alert" className="shrink-0 rounded-xl border-2 border-[#1a1a12] bg-[#faf7ee] px-4 py-2 text-sm font-semibold text-red-700">
                    <Toast message={submitError || draftError} type="error" />
                    {submitError || draftError}
                </div>
            )}

            <main className={`flex-1 flex flex-col min-h-0 relative ${reviewMode
                ? "overflow-hidden bg-[#faf7ee] border-[3px] border-[#1a1a12] rounded-[18px] shadow-[0_4px_0_rgba(0,0,0,0.15)]"
                : "gap-3 md:flex-row md:gap-[14px]"}`} style={{
                fontSize: `${fontSize}px`,
                fontFamily: `"${fontFamily}", serif`,
            }}>
                {reviewMode && (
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
                )}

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
                                    {transcripts[activeExercise?.id] || "Không có transcript."}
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
                    <>
                        <ListeningNotesPanel
                            part={activePart}
                            title={activeExercise?.title}
                            testTitle={ListeningTest?.title}
                            value={notesByExercise[activeExercise?.id] ?? ""}
                            onChange={value => setNotesByExercise(prev => ({ ...prev, [activeExercise.id]: value }))}
                            disabled={!isRestored || timeUp || submitted}
                            fontSize={fontSize * EXAM_ZOOM}
                        />
                        <section className="flex-1 min-h-0 min-w-0 overflow-hidden bg-white border-[3px] border-[#1a1a12] rounded-[18px] shadow-[0_4px_0_rgba(0,0,0,0.15)]">
                            <div className="h-full overflow-y-auto px-5 md:px-9" style={{ scrollbarGutter: "stable" }}>
                                <div className="py-7" style={{ zoom: EXAM_ZOOM }}>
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
                                        <div className="space-y-10">
                                            {Object.entries(groupedQuestions).map(([type, questions]) => (
                                                <div key={type}>{renderQuestionGroup(type, questions)}</div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>
                    </>
                )}
            </main>
            <ResetDraftDialog
                isOpen={pendingDraft !== null}
                skillName="Listening"
                onResume={handleResume}
                onReset={handleReset}
            />
            {timeUp && isRestored && (
                <TimeUpDialog
                    hasAnswers={hasAnswers(answersByExercise)}
                    submitting={submitting}
                    error={submitError}
                    listHref="/listening"
                    onRetry={handleConfirmSubmit}
                    onRestart={handleReset}
                />
            )}
            <EmptyAnswerDialog
                isOpen={showSubmitDialog && !timeUp}
                questions={slots}
                answers={slotAnswers}
                part={part}
                onClose={() => { if (!submissionLock.current) setShowSubmitDialog(false); }}
                onConfirm={handleConfirmSubmit}
                onGoToQuestion={slot => goToQuestion(slot)}
            />
        </div>
    );
};

export default ListeningExamContent;
