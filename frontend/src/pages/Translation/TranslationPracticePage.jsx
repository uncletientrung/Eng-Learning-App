import Toast from "../../components/ui/Toast";
import { ArrowLeft, ArrowRight, BookOpen, Check, Eye, History, Menu } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MainLayout from "../../components/layout/MainLayout";
import useTranslationRequest from "../../hooks/useTranslationRequest";
import { getTranslationContentAttempts, getTranslationExerciseContent, setTranslationContentCompletion, submitTranslationAnswer } from "../../services/translationApi";

function TranslationPracticeLoader({ parentId, exerciseId }) {
    const loader = useCallback((signal) => getTranslationExerciseContent(exerciseId, signal), [exerciseId]);
    const { data, error, retry } = useTranslationRequest(loader);

    if (!data) return (
        <main className="mx-auto max-w-5xl px-6 py-12">
            <Link to={`/translation/${parentId}`} className="inline-flex items-center gap-2 font-bold text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                <ArrowLeft size={18} /> Danh sách bài tập
            </Link>
            {error ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700" role="alert"><Toast message={error} type="error" />
                    <p>{error}</p>
                    <button type="button" className="mt-3 font-bold underline" onClick={retry}>Thử tải lại</button>
                </div>
            ) : (
                <p className="py-10 text-center font-semibold text-white" role="status">Đang tải nội dung bài tập...</p>
            )}
        </main>
    );

    return <TranslationPractice parentId={parentId} exerciseId={exerciseId} data={data} />;
}

const isAttemptPassed = (attempt) =>
    Boolean(attempt?.passed) || (Number.isFinite(attempt?.score) && attempt.score >= 50);

function TranslationPractice({ parentId, exerciseId, data }) {
    const [index, setIndex] = useState(() => {
        const lastUnpassedIndex = data.content.findIndex(item => !item.completed);
        return Math.max(lastUnpassedIndex, 0);
    });
    const [answer, setAnswer] = useState("");
    const [revealedWords, setRevealedWords] = useState(() => new Set());
    const [submissionResult, setSubmissionResult] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [updatingCompletion, setUpdatingCompletion] = useState(false);
    const [passedContentIds, setPassedContentIds] = useState(
        () => new Set(data.content.filter((item) => item.completed).map((item) => item.id))
    );
    const [passedAttemptContentIds, setPassedAttemptContentIds] = useState(
        () => new Set(data.content.filter((item) => item.completed || item.hasPassedSubmission || item.hasPassedAttempt).map((item) => item.id))
    );
    const [historyContentIds, setHistoryContentIds] = useState(
        () => new Set(data.content.filter((item) => item.hasSubmissionHistory).map((item) => item.id))
    );
    const [openHistoryId, setOpenHistoryId] = useState(null);
    const [historyPanelContentId, setHistoryPanelContentId] = useState(null);
    const [historyPage, setHistoryPage] = useState(0);
    const [historyNavigationOpen, setHistoryNavigationOpen] = useState(false);
    const [submissionHistories, setSubmissionHistories] = useState({});
    const [historyDirection, setHistoryDirection] = useState("older");
    const [historyMaxHeight, setHistoryMaxHeight] = useState(null);
    const [errorDialogMessage, setErrorDialogMessage] = useState(null);
    const errorConfirmRef = useRef(null);
    const questionsListRef = useRef(null);
    const historyScrollRef = useRef(null);
    const navigate = useNavigate();

    useLayoutEffect(() => {
        const questionsList = questionsListRef.current;
        if (!questionsList) return undefined;

        const updateHeight = () => setHistoryMaxHeight(Math.ceil(questionsList.getBoundingClientRect().height));
        updateHeight();
        const observer = new ResizeObserver(updateHeight);
        observer.observe(questionsList);
        return () => observer.disconnect();
    }, []);

    useLayoutEffect(() => {
        if (historyScrollRef.current) historyScrollRef.current.scrollTop = 0;
    }, [historyPage, historyPanelContentId]);

    useEffect(() => {
        if (errorDialogMessage === null) return undefined;

        errorConfirmRef.current?.focus();
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setErrorDialogMessage(null);
                document.getElementById("translation-answer")?.focus();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [errorDialogMessage]);

    useEffect(() => {
        const candidates = data.content.filter((item) => item.hasSubmissionHistory && !item.completed);
        if (candidates.length === 0) return undefined;

        let cancelled = false;
        Promise.all(
            candidates.map(async (item) => {
                try {
                    const items = await getTranslationContentAttempts(exerciseId, item.id);
                    if (cancelled) return;
                    setSubmissionHistories((previous) => (
                        previous[item.id] ? previous : { ...previous, [item.id]: { items } }
                    ));
                    if (items?.some(isAttemptPassed)) {
                        setPassedAttemptContentIds((previous) => new Set(previous).add(item.id));
                    }
                } catch {
                    // Ignore preload errors; user can still open history manually.
                }
            })
        );

        return () => {
            cancelled = true;
        };
    }, [exerciseId, data.content]);

    const { exercise, content } = data;
    const current = content[index];
    const historyPanelOpen = openHistoryId !== null;
    const historyPanelQuestion = content.find((item) => item.id === historyPanelContentId);
    const historyPanelData = historyPanelContentId === null ? null : submissionHistories[historyPanelContentId];
    const changeQuestion = (nextIndex) => {
        setIndex(nextIndex);
        setAnswer("");
        setRevealedWords(new Set());
        setSubmissionResult(null);
    };
    const showErrorDialog = (message) => setErrorDialogMessage(message);
    const closeErrorDialog = () => {
        setErrorDialogMessage(null);
        document.getElementById("translation-answer")?.focus();
    };
    const hintWords = current?.answer.match(/\S+/g) ?? [];
    const allRevealed = hintWords.length > 0 && revealedWords.size >= hintWords.length;
    const revealWord = (wordIndex) => setRevealedWords((previous) => new Set(previous).add(wordIndex));
    const revealNextWord = () => {
        const nextWord = hintWords.findIndex((_, wordIndex) => !revealedWords.has(wordIndex));
        if (nextWord >= 0) revealWord(nextWord);
    };
    const submitAnswer = async () => {
        if (!current || submitting) return;
        setSubmitting(true);
        setSubmissionResult(null);
        try {
            const result = await submitTranslationAnswer(exerciseId, current.id, answer);
            setSubmissionResult({ ...result, contentId: current.id });
            if (!result?.error) {
                setHistoryContentIds((previous) => new Set(previous).add(current.id));
                if (result.passed) {
                    setPassedContentIds((previous) => new Set(previous).add(current.id));
                }
                if (isAttemptPassed(result)) {
                    setPassedAttemptContentIds((previous) => new Set(previous).add(current.id));
                }
                setHistoryPanelContentId(current.id);
                setOpenHistoryId(current.id);
                setHistoryPage(0);
                setHistoryDirection("newer");
                setHistoryNavigationOpen(false);
                loadSubmissionHistory(current.id);
            }
        } catch (submitError) {
            showErrorDialog(submitError.message || "Không thể nộp bài. Vui lòng thử lại.");
        } finally {
            setSubmitting(false);
        }
    };
    const loadSubmissionHistory = async (contentId) => {
        setSubmissionHistories((previous) => ({
            ...previous,
            [contentId]: { ...previous[contentId], loading: true, error: undefined },
        }));
        try {
            const items = await getTranslationContentAttempts(exerciseId, contentId);
            setSubmissionHistories((previous) => ({ ...previous, [contentId]: { items } }));
            if (items?.some(isAttemptPassed)) {
                setPassedAttemptContentIds((previous) => new Set(previous).add(contentId));
            }
        } catch (historyError) {
            setSubmissionHistories((previous) => ({ ...previous, [contentId]: { error: historyError.message } }));
        }
    };
    const toggleSubmissionHistory = (contentId) => {
        if (openHistoryId === contentId) {
            setOpenHistoryId(null);
            setHistoryNavigationOpen(false);
            return;
        }

        setHistoryPanelContentId(contentId);
        setOpenHistoryId(contentId);
        setHistoryPage(0);
        setHistoryNavigationOpen(false);
        if (!submissionHistories[contentId]?.items) loadSubmissionHistory(contentId);
    };
    const changeHistoryPage = (nextPage) => {
        if (nextPage === historyPage) return;
        setHistoryDirection(nextPage > historyPage ? "older" : "newer");
        setHistoryPage(nextPage);
    };
    const updateContentCompletion = async (contentId, completed) => {
        if (updatingCompletion || passedContentIds.has(contentId) === completed) return;
        setUpdatingCompletion(true);
        try {
            await setTranslationContentCompletion(exerciseId, contentId, completed);
            setPassedContentIds((previous) => {
                const next = new Set(previous);
                if (completed) next.add(contentId);
                else next.delete(contentId);
                return next;
            });
        } catch (updateError) {
            showErrorDialog(updateError.message || "Không thể cập nhật trạng thái câu này. Vui lòng thử lại.");
        } finally {
            setUpdatingCompletion(false);
        }
    };
    const handleAnswerKeyDown = (event) => {
        if (event.ctrlKey && event.code === "Space") {
            event.preventDefault();
            revealNextWord();
        } else if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            submitAnswer();
        }
    };
    const maskedWord = (word) => {
        let firstLetter = true;
        return word.replace(/[\p{L}\p{N}]/gu, (character) => {
            if (firstLetter) {
                firstLetter = false;
                return character;
            }
            return "*";
        });
    };

    return (
        <MainLayout>
            <main className="mx-auto min-h-screen max-w-[1400px] px-4 pb-10 pt-5 sm:px-6 lg:px-9">
                <header className="mb-6 flex flex-wrap items-center gap-4 text-white">
                    <div className="flex min-w-0 items-center gap-3">
                        <Link to={`/translation/${parentId}`} aria-label="Trở về danh sách bài tập" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 transition-colors hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                            <ArrowLeft size={20} />
                        </Link>
                        <div className="min-w-0">
                            <h1 className="text-xl font-black tracking-tight sm:text-2xl">DỊCH CÂU</h1>
                            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/85">IELTSUNNY</span>
                        </div>
                    </div>
                    <div className="order-last h-2 w-full overflow-hidden rounded-full bg-white/25 sm:order-none sm:mx-auto sm:w-40 lg:w-64" role="progressbar" aria-label="Vị trí câu trong bài" aria-valuemin={0} aria-valuemax={Math.max(1, content.length)} aria-valuenow={content.length ? index + 1 : 0}>
                        <div className="h-full rounded-full bg-white transition-all" style={{ width: `${content.length ? ((index + 1) / content.length) * 100 : 0}%` }} />
                    </div>
                    <div className="ml-auto flex min-w-0 items-center gap-3">
                        <span className="hidden max-w-56 truncate text-sm font-bold text-white/90 lg:block" title={exercise.title}>{exercise.title}</span>
                        <span className="shrink-0 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#3a4526]">Câu {content.length ? index + 1 : 0}/{content.length}</span>
                    </div>
                </header>

                {content.length === 0 ? (
                    <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><BookOpen /></div>
                        <h2 className="text-xl font-extrabold text-slate-800">Bài tập chưa có câu dịch</h2>
                        <p className="mx-auto mt-2 max-w-md text-slate-500">Bài này chưa có câu hỏi liên kết trong bảng nội dung.</p>
                        <Link to={`/translation/${parentId}`} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#3a4526] px-5 py-3 text-sm font-extrabold text-white transition-colors hover:bg-[#4b5b30]">
                            <ArrowLeft size={16} /> Danh sách bài tập
                        </Link>
                    </section>
                ) : (
                    <div className="grid gap-x-5 lg:grid-cols-2 lg:items-start">
                        <section className="min-w-0 rounded-[22px] border-x-4 border-t-4 bg-white p-5 shadow-[0_16px_36px_rgba(0,0,0,0.12)] sm:p-8 lg:rounded-b-none lg:pb-0 self-stretch">
                            <div className="mb-6 rounded-2xl bg-[#f5f6ef] p-4 sm:p-5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[11px] font-extrabold tracking-[0.1em] text-[#667259]">ĐỀ BÀI</span>
                                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#4a5636]">{exercise.parentTitle}</span>
                                </div>
                                <h2 className="mt-2 break-words text-base font-bold text-[#1f2a1c]">{exercise.title}</h2>
                                <p className="mt-2 text-sm leading-relaxed text-[#667259]">Dịch các câu tiếng Việt sang tiếng Anh. Nhấn vào từ để xem gợi ý.</p>
                            </div>
                            <div className="mb-3.5 flex items-center gap-2.5 text-[11px] font-extrabold tracking-[0.1em] text-[#667259]">TIẾNG VIỆT <ArrowRight size={14} /> ENGLISH</div>
                            <p className="mb-7 whitespace-pre-wrap text-2xl font-bold leading-[1.45] text-[#1f2a1c]">{current.vi}</p>

                            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
                                <span className="text-xs font-extrabold tracking-[0.08em] text-[#667259]">TỪ GỢI Ý · NHẤN TỪ ĐỂ MỞ</span>
                                <button type="button" onClick={() => setRevealedWords(allRevealed ? new Set() : new Set(hintWords.map((_, wordIndex) => wordIndex)))} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-bold text-[#a75a1e] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a75a1e]"><Eye size={14} /> {allRevealed ? "Ẩn tất cả" : "Hiện tất cả"}</button>
                            </div>
                            <div className="mb-5 flex flex-wrap gap-2.5">
                                {hintWords.map((word, wordIndex) => {
                                    const isRevealed = revealedWords.has(wordIndex);
                                    return <button key={`${wordIndex}-${word}`} type="button" onClick={() => revealWord(wordIndex)} title={isRevealed ? "Từ đã mở" : "Nhấn để mở từ này"} className={`flex min-h-11 items-center rounded-[20px] border px-4 py-2 text-base font-bold transition ${isRevealed ? "border-[#d9e5cd] bg-[#f4f8ef] text-[#3a4526]" : "border-[#dce0eb] bg-[#f5f6fa] text-[#59627a] hover:border-[#aeb7ca]"}`} style={{ letterSpacing: "0.02em" }}>{isRevealed ? word : maskedWord(word)}</button>;
                                })}
                            </div>
                            <div className="mt-6 mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"><span className="mr-1 font-extrabold">Lưu ý:</span>Từ gợi ý chỉ mang tính tham khảo. Bạn có thể tự viết bản dịch theo cách mình nghĩ phù hợp.</div>
                            <button type="button" onClick={revealNextWord} disabled={allRevealed} className="inline-flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#a75a1e] hover:underline disabled:opacity-50"><Eye size={15} /> Mở từ gợi ý tiếp theo <span className="rounded bg-[#f7f3ec] px-1.5 py-0.5 text-[10px]">Ctrl + Space</span></button>
                        </section>
                        <aside className="flex min-w-0 flex-col rounded-[22px] border-4 bg-white p-5 shadow-[0_16px_36px_rgba(0,0,0,0.12)] sm:p-8 lg:col-start-2 lg:row-start-1 self-stretch mb-5">
                            <textarea id="translation-answer" value={answer} onChange={(event) => { setAnswer(event.target.value); setSubmissionResult(null); }} onKeyDown={handleAnswerKeyDown} placeholder="Gõ bản dịch của bạn tại đây..." rows={7} maxLength={3000} className="min-h-40 w-full flex-1 resize-y rounded-2xl border-[1.5px] border-[#cfd6bd] bg-[#fbfcf8] px-5 py-4 text-[17px] leading-relaxed text-[#1f2a1c] outline-none transition-colors focus:border-[#a9b18c]" />
                            {submissionResult?.error && <Toast message={submissionResult.message} type="error" onClose={() => setSubmissionResult(null)} />}
                            {submissionResult && !submissionResult.error && submissionResult.contentId === current.id && (
                                <Toast
                                    type={submissionResult.passed ? "success" : "warning"}
                                    title={Number.isFinite(submissionResult.score) ? `Đã chấm bài · ${submissionResult.score}/100` : "Đã chấm bài"}
                                    message={submissionResult.message || (submissionResult.passed ? "Đạt yêu cầu." : "Chưa đạt yêu cầu.")}
                                    persistent
                                    onClose={() => setSubmissionResult(null)}
                                />
                            )}
                            <div className="mt-5 flex flex-wrap gap-3">
                                <button type="button" onClick={() => { setAnswer(""); setSubmissionResult(null); }} className="rounded-[14px] bg-[#eef0e4] px-5 py-4 text-sm font-bold text-[#4a5636] transition-colors hover:bg-[#e4e7d6]">XOÁ HẾT</button>
                                <button type="button" onClick={submitAnswer} disabled={submitting} className="flex-1 rounded-[14px] bg-[#3a4526] px-5 py-4 text-sm font-extrabold tracking-[0.04em] text-white transition-colors hover:bg-[#4b5b30] disabled:cursor-wait disabled:opacity-60">{submitting ? "ĐANG KIỂM TRA..." : "NỘP (ENTER)"}</button>
                            </div>
                            <p className="mt-3 text-[11px] font-medium leading-relaxed text-[#667259]"><span className="font-extrabold">Enter</span> nộp · <span className="font-extrabold">Shift+Enter</span> xuống dòng · <span className="font-extrabold">Ctrl+Space</span> mở từ tiếp theo</p>
                            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#eef0e4] pt-5">
                                <Link to={`/translation/${parentId}`} className="inline-flex items-center gap-2 rounded-xl border border-2 bg-white px-4 py-3 text-sm font-bold text-[#4a5636] transition-colors hover:bg-[#f5f6ef]">
                                    <ArrowLeft size={16} /> Danh sách bài tập
                                </Link>
                                <div className="flex flex-wrap gap-3">
                                    <button type="button" disabled={index === 0} onClick={() => changeQuestion(index - 1)} className="inline-flex items-center gap-2 rounded-xl bg-[#eef0e4] px-4 py-3 text-sm font-bold text-[#4a5636] disabled:cursor-not-allowed disabled:opacity-40"><ArrowLeft size={16} /> Câu trước</button>
                                    {index < content.length - 1 ? <button type="button" onClick={() => changeQuestion(index + 1)} className="inline-flex items-center gap-2 rounded-xl bg-[#3a4526] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#4b5b30]">Câu tiếp <ArrowRight size={16} /></button> : <button type="button" onClick={() => navigate(`/translation/${parentId}`)} className="inline-flex items-center gap-2 rounded-xl bg-[#3a4526] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#4b5b30]">Hoàn thành <Check size={16} /></button>}
                                </div>
                            </div>
                        </aside>
                        <aside id="translation-submission-history" aria-hidden={!historyPanelOpen} inert={!historyPanelOpen} style={{ maxHeight: historyMaxHeight ? `${historyMaxHeight}px` : undefined }} className={`grid min-w-0 min-h-0 overflow-hidden rounded-[22px] border-4 bg-white shadow-[0_16px_36px_rgba(0,0,0,0.12)] transition-all duration-300 ease-in-out motion-reduce:transition-none self-stretch lg:inset-0 lg:col-start-2 lg:col-end-3 lg:row-start-2 lg:row-end-3 ${historyPanelOpen ? "grid-rows-[1fr] p-5 opacity-100 sm:p-8" : "grid-rows-[0fr] border-transparent p-0 opacity-0 pointer-events-none"}`}>
                            <div className="h-full min-h-0 w-full">
                                {historyPanelQuestion && <section className="flex h-full min-h-0 flex-col">
                                    <div className="relative mb-3 flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-[#667259]">Lịch sử nộp · Câu {content.indexOf(historyPanelQuestion) + 1}</h3>
                                            <p className="text-sm font-medium text-[#4a5040]">{historyPanelQuestion.vi}</p>
                                        </div>
                                        <button type="button" aria-label="Mở danh sách bài nộp" aria-expanded={historyNavigationOpen} aria-controls="translation-submission-navigation" disabled={!historyPanelData?.items?.length} onClick={() => setHistoryNavigationOpen((isOpen) => !isOpen)} className="shrink-0 rounded-lg border border-[#dce0eb] bg-white p-2 text-[#4a5636] hover:bg-[#f5f6ef] disabled:cursor-not-allowed disabled:opacity-40"><Menu size={18} /></button>
                                        {historyPanelData?.items?.length > 0 && <nav id="translation-submission-navigation" aria-label="Danh sách bài nộp" aria-hidden={!historyNavigationOpen} inert={!historyNavigationOpen} className={`absolute right-0 top-full z-20 mt-2 w-64 overflow-y-auto rounded-xl border border-[#e6e9db] bg-white p-2 shadow-lg transition-all duration-200 ease-out origin-top ${historyNavigationOpen ? "max-h-64 scale-y-100 opacity-100" : "pointer-events-none max-h-0 scale-y-95 opacity-0"}`}>
                                            {historyPanelData.items.map((attempt, attemptIndex) => <button key={`${attempt.createdAt}-${attemptIndex}`} type="button" aria-current={historyPage === attemptIndex ? "page" : undefined} onClick={() => { changeHistoryPage(attemptIndex); setHistoryNavigationOpen(false); }} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs ${historyPage === attemptIndex ? "bg-[#f5f6ef] text-[#3a4526]" : "text-[#4a5040] hover:bg-[#f7f8f2]"}`}>
                                                <span className="font-bold">Lần nộp {historyPanelData.items.length - attemptIndex}<span className="mt-1 block font-medium text-[#667259]">{new Date(attempt.createdAt).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" })}</span></span>
                                                <span className="shrink-0 rounded-full bg-[#eef0e4] px-2 py-1 font-extrabold">{Number.isFinite(attempt.score) ? `${attempt.score}/100` : "—"}</span>
                                            </button>)}
                                        </nav>}
                                    </div>
                                    <div ref={historyScrollRef} className="min-h-0 flex-1 overflow-hidden overflow-y-auto max-h-[360px]">
                                        {historyPanelData?.loading && <p className="text-sm text-[#667259]" role="status">Đang tải lịch sử...</p>}
                                        {historyPanelData?.error && <div className="text-sm text-red-700" role="alert"><Toast message={historyPanelData.error} type="error" /><p>{historyPanelData.error}</p><button type="button" onClick={() => loadSubmissionHistory(historyPanelQuestion.id)} className="mt-2 font-bold underline">Thử lại</button></div>}
                                        {historyPanelData?.items?.length === 0 && <p className="text-sm text-[#667259]">Chưa có bài nộp nào.</p>}
                                        {historyPanelData?.items?.[historyPage] && (() => {
                                            const attempt = historyPanelData.items[historyPage];
                                            return <article key={`${attempt.createdAt}-${historyPage}`} className={`translation-submission-card translation-submission-card-${historyDirection} rounded-2xl border border-[#e6e9db] bg-[#f7f8f2] p-4 text-sm text-[#4a5040] shadow-sm`}>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="font-extrabold">Lần nộp {historyPanelData.items.length - historyPage}</span>
                                                    <div className="flex items-center gap-2">
                                                        {Number.isFinite(attempt.score) && <span className="rounded-full bg-white px-3 py-1 font-extrabold text-[#3a4526]">{attempt.score}/100</span>}
                                                        <span className="text-xs text-[#667259]">{new Date(attempt.createdAt).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" })}</span>
                                                    </div>
                                                </div>
                                                <p className="mt-3 whitespace-pre-wrap rounded-xl bg-white p-3 leading-relaxed"><span className="font-bold">Bản dịch:</span> {attempt.userResponse}</p>
                                                {attempt.feedback && <p className="mt-3 leading-relaxed">{attempt.feedback}</p>}
                                                {attempt.issues?.length > 0 && <ul className="mt-3 space-y-2">{attempt.issues.map((issue, issueIndex) => <li key={`${issueIndex}-${issue.originalText}`} className="rounded-xl bg-white p-3"><p><span className="font-bold">Bạn viết:</span> {issue.originalText}</p><p><span className="font-bold">Gợi ý sửa:</span> {issue.correction}</p><p className="mt-1 text-xs leading-relaxed">{issue.explanation}</p></li>)}</ul>}
                                                {attempt.improvedVersion && <div className="mt-3 rounded-xl bg-white p-3"><p className="font-bold">Bản dịch gợi ý</p><p className="mt-1 whitespace-pre-wrap leading-relaxed">{attempt.improvedVersion}</p></div>}
                                            </article>;
                                        })()}
                                    </div>
                                    {historyPanelData?.items?.length > 1 && <div className="mt-4 flex items-center justify-between border-t border-[#eef0e4] pt-3">
                                        <button type="button" onClick={() => changeHistoryPage(historyPage - 1)} disabled={historyPage === 0} className="rounded-lg bg-[#eef0e4] px-3 py-2 text-xs font-bold text-[#4a5636] disabled:cursor-not-allowed disabled:opacity-40">Mới hơn</button>
                                        <span className="text-xs font-bold text-[#667259]">{historyPage + 1} / {historyPanelData.items.length}</span>
                                        <button type="button" onClick={() => changeHistoryPage(historyPage + 1)} disabled={historyPage >= historyPanelData.items.length - 1} className="rounded-lg bg-[#eef0e4] px-3 py-2 text-xs font-bold text-[#4a5636] disabled:cursor-not-allowed disabled:opacity-40">Cũ hơn</button>
                                    </div>}
                                </section>}
                            </div>
                        </aside>
                            <section ref={questionsListRef} className="min-w-0 self-start rounded-[22px] border-x-4 border-b-4 bg-white p-5 shadow-[0_16px_36px_rgba(0,0,0,0.12)] sm:p-8 lg:col-start-1 lg:row-start-2 lg:rounded-t-none lg:pt-7 lg:shadow-[0_16px_36px_-20px_rgba(0,0,0,0.12)]">
                            <div className="border-t border-[#eef0e4] pt-5">
                                <div className="mb-3.5 text-[11px] font-extrabold tracking-[0.1em] text-[#667259]">CÁC CÂU TRONG BÀI</div>
                                <div className="flex max-h-[360px] flex-col gap-1.5 overflow-y-auto pb-3">
                                    {content.map((item, itemIndex) => {
                                        const isPassed = passedContentIds.has(item.id);
                                        const hasPassedAttempt = passedAttemptContentIds.has(item.id);
                                        const isCurrent = itemIndex === index;
                                        return <div key={item.id} className={`flex flex-wrap items-center gap-2 rounded-[14px] px-2 py-2 ${isPassed ? "bg-emerald-50" : isCurrent ? "bg-[#f7f8f2] ring-1 ring-[#e6e9db]" : "hover:bg-[#f7f8f2]"}`}>
                                            <button type="button" disabled={isCurrent} onClick={() => changeQuestion(itemIndex)} className="flex min-w-0 flex-1 items-start gap-3.5 rounded-xl px-2 py-1.5 text-left disabled:cursor-default">
                                                <span className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold ${isPassed ? "bg-emerald-600 text-white" : "bg-[#eef0e4] text-[#8a9179]"}`}>{isPassed ? <Check size={15} /> : itemIndex + 1}</span>
                                                <span className={`text-[15px] font-medium leading-[1.5] ${isPassed ? "text-emerald-900" : "text-[#4a5040]"}`}>{item.vi}{isPassed ? <span className="mt-1 block text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Đã hoàn thành</span> : isCurrent && <span className="mt-1 block text-[10px] font-extrabold uppercase tracking-wider text-[#8a9179]">Đang làm</span>}</span>
                                            </button>
                                            {historyContentIds.has(item.id) && <button type="button" aria-expanded={openHistoryId === item.id} aria-controls="translation-submission-history" onClick={() => toggleSubmissionHistory(item.id)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-black bg-white px-2.5 py-2 text-[11px] font-bold text-[#4a5636] hover:bg-[#f5f6ef]"><History size={14} /> Lịch sử nộp</button>}
                                            {isPassed ? (
                                                <button type="button" onClick={() => updateContentCompletion(item.id, false)} disabled={updatingCompletion} className="shrink-0 rounded-lg border border-amber-200 bg-white px-2.5 py-2 text-[11px] font-bold text-amber-800 hover:bg-amber-50 disabled:opacity-50">Đánh dấu chưa xong</button>
                                            ) : hasPassedAttempt && (
                                                <button type="button" onClick={() => updateContentCompletion(item.id, true)} disabled={updatingCompletion} className="shrink-0 rounded-lg border-2 bg-white px-2.5 py-2 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">Đánh dấu đã xong</button>
                                            )}
                                        </div>;
                                    })}
                                </div>
                            </div>
                        </section>
                    </div>
                )}
                {errorDialogMessage !== null && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4">
                        <div role="alertdialog" aria-modal="true" aria-labelledby="translation-error-title" aria-describedby="translation-error-message" className="w-full max-w-md rounded-[22px] border-4 bg-white p-6 shadow-[0_16px_36px_rgba(0,0,0,0.25)] sm:p-8">
                            <h2 id="translation-error-title" className="text-lg font-extrabold text-red-700">Đã xảy ra lỗi</h2>
                            <p id="translation-error-message" className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-[#4a5040]">{errorDialogMessage}</p>
                            <div className="mt-6 flex justify-end">
                                <button ref={errorConfirmRef} type="button" onClick={closeErrorDialog} className="rounded-[14px] bg-[#3a4526] px-6 py-3 text-sm font-extrabold tracking-[0.04em] text-white transition-colors hover:bg-[#4b5b30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3a4526]">XÁC NHẬN</button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </MainLayout>
    );
}

export default function TranslationPracticePage() {
    const { parentId, exerciseId } = useParams();
    return (
        <MainLayout showNavbar={false}>
            <section className="relative flex min-h-[101vh] w-full flex-col overflow-clip bg-brand">
                <div
                    className="pointer-events-none absolute inset-0 z-0 opacity-[0.15]"
                    style={{
                        backgroundImage: `
                            linear-gradient(rgb(255,255,255) 1px, transparent 1px),
                            linear-gradient(90deg, rgb(255,255,255) 1px, transparent 1px)
                        `,
                        backgroundSize: "32px 32px",
                    }}
                />
                <div className="relative z-10 w-full flex-1">
                    <TranslationPracticeLoader key={exerciseId} parentId={parentId} exerciseId={exerciseId} />
                </div>
            </section>
        </MainLayout>
    );
}