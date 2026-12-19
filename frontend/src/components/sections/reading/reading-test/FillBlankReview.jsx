import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatReviewAnswer } from "../../shared/review/QuestionReview.jsx";

// Pass the review object for the specific blank if a question has several blanks.
export default function FillBlankReview({ review, questionNumber }) {
    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState(null);
    const triggerRef = useRef(null);
    const panelRef = useRef(null);
    const panelId = useId();

    useLayoutEffect(() => {
        if (!open) return;
        const place = () => {
            const anchor = triggerRef.current?.getBoundingClientRect();
            const panel = panelRef.current;
            if (!anchor || !panel) return;
            const gap = 8;
            const width = Math.min(380, window.innerWidth - 2 * gap);
            const height = panel.offsetHeight;
            const above = anchor.top - gap;
            const below = window.innerHeight - anchor.bottom - gap;
            const top = below >= height || below >= above ? anchor.bottom + gap : anchor.top - height - gap;
            setPosition({
                width,
                left: Math.max(gap, Math.min(anchor.right - width, window.innerWidth - width - gap)),
                top: Math.max(gap, Math.min(top, window.innerHeight - height - gap))
            });
        };
        place();
        window.addEventListener("resize", place);
        // Capture scroll events from either reading panel, not just the window.
        window.addEventListener("scroll", place, true);
        return () => {
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", place, true);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = e => {
            if (!triggerRef.current?.contains(e.target) && !panelRef.current?.contains(e.target)) setOpen(false);
        };
        const onKeyDown = e => {
            if (e.key === "Escape") {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    if (!review) return <span className="text-gray-500">—</span>;
    const blankAnswers = review.readingFillBlankAnswerDtos;
    const correct = formatReviewAnswer(review.correctAnswer) || (
        Array.isArray(blankAnswers)
            ? blankAnswers.map(item => item.correctAnswer).filter(Boolean).join(" / ")
            : ""
    );
    const user = formatReviewAnswer(review.userAnswer);
    const ok = review.isCorrect === true;
    const close = () => { setOpen(false); triggerRef.current?.focus(); };

    return (
        <span className="inline-flex max-w-full flex-wrap items-center gap-1 align-baseline">
            <span className={ok ? "font-semibold text-emerald-800" : "text-red-700 line-through"}>{user || "___"}</span>
            {!ok && <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-xs font-bold text-emerald-800">→ {correct || "—"}</span>}
            <button ref={triggerRef} type="button" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => {setPosition(null);setOpen(v => !v);}} className={`rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${ok ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-red-300 bg-red-50 text-red-700"}`}>{ok ? "✓" : "✕"} Chữa kỹ ›</button>
            {open && createPortal(
                <div ref={panelRef} id={panelId} role="dialog" aria-label={`Explanation ${questionNumber ?? ""}`}
                    className="fixed z-[100] max-h-[80vh] overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 text-sm text-[#1a1a12] shadow-xl select-text"
                    style={{ width: "min(380px, calc(100vw - 16px))", ...(position ?? { top: 8, left: 8, visibility: "hidden" }) }}>
                    <div className="mb-2 flex items-start justify-between gap-2">
                        <strong className={ok ? "text-emerald-800" : "text-red-800"}>{ok ? "✓" : "✕"} Answer: {correct || "—"}</strong>
                        <button type="button" onClick={close} aria-label="Đóng giải thích" className="shrink-0 rounded px-1 text-lg leading-none hover:bg-gray-100">×</button>
                    </div>
                    <h4 className="mb-2 font-bold">Explanation</h4>
                    <p className="whitespace-pre-wrap leading-relaxed">{review.explanation || "No explanation available."}</p>
                </div>, document.fullscreenElement || document.body
            )}
        </span>
    );
}
