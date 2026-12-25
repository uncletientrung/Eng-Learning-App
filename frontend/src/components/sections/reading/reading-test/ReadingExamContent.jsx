import { EXAM_SPACING, EXAM_ZOOM } from '../../../../utils/examTests.js';
import Toast from "../../../ui/Toast";
import { useCallback, useEffect, useRef, useState} from 'react';
import ReadingPanel from "./ReadingPanel.jsx";
import TrueFalseNGQuestions from "./TrueFalseNGQuestions.jsx";
import FillBlankNotes from "./FillBlankNotes.jsx";
import MultipleChoiceQuestions from "./MultipleChoiceQuestions.jsx";
import YesNoNGQuestions from "./YesNoNGQuestions.jsx";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import EmptyAnswerDialog from "../../shared/exam/EmptyAnswerDialog.jsx";
import TimeUpDialog from "../../shared/exam/TimeUpDialog.jsx";
import ResetDraftDialog from "../../shared/exam/ResetDraftDialog.jsx";
import ExamHeader from "../../shared/exam/ExamHeader.jsx";
import { getAccessToken } from "../../../../services/authApi";
import {
    getReadingDraft,
    restartReadingDraft,
    saveReadingDraft,
    saveReadingDraftOnExit,
    waitForReadingDraft
} from "../../../../services/readingDraftApi.js";
import { API_BASE_URL } from "../../../../constant/apiConfig";
const EXAM_DURATION = 60 * 60;
const BASE = API_BASE_URL;
const AUTO_SAVE_DELAY = 800;
// Thời gian làm bài chạy liên tục nên lưu định kỳ.
const PROGRESS_SAVE_INTERVAL = 15000;
const parseJson = (value, fallback) => {
    try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
};
// Câu chọn nhiều đáp án được lưu thành mảng, còn lại giữ nguyên chữ đã nhập.
const toSavedAnswer = answer => Array.isArray(answer) ? JSON.stringify(answer) : String(answer ?? "");
const parseDraftAnswer = value => value.startsWith("[") ? parseJson(value, value) : value;

const ReadingExamContent = ({ ReadingTest, part, userId, attemptMode, firstPart, reviewMode, isExam, attemptId }) => {
    const [dialogbox, setDialogbox] = useState(false);
    const [dataquestion,SetDataquestion] = useState(null);
    const [isRestored, setRestored] = useState(false);
    const [pendingDraft, setPendingDraft] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [draftError, setDraftError] = useState("");
    const submissionLock = useRef(false);
    const submittedRef = useRef(false);
    // Bản nháp mới nhất để lưu khi thoát trang; null khi không được phép lưu.
    const latestDraft = useRef(null);
    const hasSavedDraft = useRef(false);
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

    const handleResume = () => {
        if (!pendingDraft) return;
        const progress = parseJson(pendingDraft.progress, {});
        setAnswers(Object.fromEntries(
            pendingDraft.answers.map(({ questionId, userAnswer }) => [questionId, parseDraftAnswer(userAnswer)])
        ));
        setElapsed(progress.elapsed ?? 0);
        const validPart = ReadingTest.readingExercises.some(e =>
            String(e.passage) === String(progress.activePart));
        setActivePart(part ?? (validPart ? progress.activePart : firstPart));
        setPendingDraft(null);
        setRestored(true);
    };

    const handleReset = async () => {
        try {
            await restartReadingDraft(ReadingTest.id, attemptMode);
            hasSavedDraft.current = false;
            setDraftError("");
        } catch (error) {
            console.error("Lỗi xóa bài Reading đang làm dở:", error);
            setDraftError(error.message);
            return;
        }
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
            const questionsToSubmit =
                part == null
                    ? dataquestion
                    : dataquestion.filter(
                        q => String(q.exerciseId) === String(activeExercise?.id)
                    );

            // Server chấm điểm, trình duyệt chỉ gửi câu trả lời.
            const readingAnswers = questionsToSubmit.map(q => ({
                questionId: q.id,
                userAnswer: toSavedAnswer(answers[q.id])
            }));
            const completedAt = new Date();
            const durationSeconds = isExam ? Math.min(elapsed, EXAM_DURATION) : elapsed;

            const startedAt = new Date(
                completedAt.getTime() - durationSeconds * 1000
            );

            const payload = {
                testId: ReadingTest.id,
                // Server chuyển bài đang làm dở cùng cách làm này thành đã nộp.
                mode: attemptMode,
                startedAt: startedAt.toISOString(),
                completedAt: completedAt.toISOString(),
                userid: userId,
                userReadingAnswers: readingAnswers
            };

            await waitForReadingDraft();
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

            // Ngăn tự lưu tạo lại bài đang làm dở sau khi nộp thành công.
            submittedRef.current = true;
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
    }, [ReadingTest.id, attemptMode]);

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

    // Tìm bài đang làm dở sau khi tải câu hỏi, trước khi cho phép tự lưu.
    useEffect(() => {
        if (reviewMode || dataquestion == null) return;
        let active = true;
        getReadingDraft(ReadingTest.id, attemptMode)
            .then(draft => {
                if (!active) return;
                hasSavedDraft.current = draft != null;
                if (draft) setPendingDraft(draft);
                else setRestored(true);
            })
            // Không cho làm tiếp khi chưa biết có bài dở hay không, tránh lưu đè lên bài cũ.
            .catch(error => { if (active) setLoadError(error.message); });
        return () => { active = false; };
    }, [dataquestion, ReadingTest.id, attemptMode, reviewMode]);

    useEffect(() => {
        const canSave = !reviewMode && isRestored && !submitting && !submittedRef.current;
        latestDraft.current = !canSave ? null : {
            isEmpty: !hasAnswers(answers),
            build: () => ({
                answers: dataquestion
                    .filter(q => hasAnswers([answers[q.id]]))
                    .map(q => ({ questionId: q.id, userAnswer: toSavedAnswer(answers[q.id]) })),
                progress: JSON.stringify({ elapsed, activePart })
            })
        };
    });

    // Tạm dừng khi chưa chọn tiếp tục/làm lại, hoặc đang gửi kết quả.
    const timerRunning = !reviewMode && isRestored && !submitting && !timeUp && !submittedRef.current;
    const saveDraft = useCallback(async () => {
        const draft = latestDraft.current;
        if (!draft || (draft.isEmpty && !hasSavedDraft.current)) return;
        try {
            // Xóa hết câu trả lời thì không còn là bài làm dở.
            if (draft.isEmpty) await restartReadingDraft(ReadingTest.id, attemptMode);
            else await saveReadingDraft(ReadingTest.id, attemptMode, draft.build());
            hasSavedDraft.current = !draft.isEmpty;
            setDraftError("");
        } catch (err) {
            console.error("Lỗi lưu bài Reading đang làm dở:", err);
            setDraftError(err.message);
        }
    }, [ReadingTest.id, attemptMode]);

    // Tự lưu sau khi đổi đáp án hoặc Passage.
    useEffect(() => {
        if (reviewMode || !isRestored || submitting || submittedRef.current) return;
        const timer = setTimeout(saveDraft, AUTO_SAVE_DELAY);
        return () => clearTimeout(timer);
    }, [answers, activePart, reviewMode, isRestored, submitting, saveDraft]);

    useEffect(() => {
        if (!timerRunning) return;
        const timer = setInterval(saveDraft, PROGRESS_SAVE_INTERVAL);
        return () => clearInterval(timer);
    }, [timerRunning, saveDraft]);

    // Lưu lần cuối khi đóng tab hoặc chuyển sang trang khác trong web.
    useEffect(() => {
        const handlePageHide = () => {
            const draft = latestDraft.current;
            if (draft && !draft.isEmpty) saveReadingDraftOnExit(ReadingTest.id, attemptMode, draft.build());
        };
        window.addEventListener("pagehide", handlePageHide);
        return () => {
            window.removeEventListener("pagehide", handlePageHide);
            saveDraft();
        };
    }, [ReadingTest.id, attemptMode, saveDraft]);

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



    // Mỗi nhóm là các câu liền nhau cùng dạng, để tiêu đề "Questions x–y" không gộp nhầm câu ở giữa.
    const groupedQuestions = [...currentquestion]
        .sort((a, b) => a.questionNumber - b.questionNumber)
        .reduce((groups, question) => {
            const last = groups.at(-1);
            if (last?.type === question.questionType) last.questions.push(question);
            else groups.push({ type: question.questionType, questions: [question] });
            return groups;
        }, []);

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
                    className={`flex flex-col h-screen overflow-hidden text-[#1a1a12] leading-[1.5em] select-none box-border font-['Space_Grotesk'] ${reviewMode ? "p-3 md:p-6 gap-3 md:gap-4" : EXAM_SPACING}`}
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

                        <ReadingPanel exercise={activeExercise} fontFamily={fontFamily} fontSize={fontSize} zoom={reviewMode ? 1 : EXAM_ZOOM} />

                        <div className="hidden md:flex w-[14px] shrink-0 items-center justify-center cursor-col-resize">
                            <div className="w-[6px] rounded-[6px] transition-[height,background] duration-150 bg-[#a8c05f]" style={{ height: '64px' }}>
                            </div>
                        </div>

                        <div className="flex flex-col overflow-hidden min-w-0 relative flex-[50_1_0px]">
                            <div className="flex-1 w-full relative overflow-hidden bg-white border-[3px] border-[#1a1a12] rounded-[18px] shadow-[rgba(0,0,0,0.15)_0px_4px_0px]">
                                <div className="overflow-y-auto min-h-0 absolute top-0 left-0 w-full h-full px-5 md:px-9 py-7" style={{ scrollbarGutter: 'stable', fontFamily: `"${fontFamily}", serif`,
                                    fontSize: `${fontSize}px`}}>
                                    <div className="relative cursor-note select-text" style={{ zoom: reviewMode ? 1 : EXAM_ZOOM }}>
                                        <div className="flex flex-col gap-10 ml-0.5">
                                            {groupedQuestions.map(({ type, questions }) => (
                                                <div key={questions[0].id}>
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
