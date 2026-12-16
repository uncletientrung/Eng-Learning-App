import {useState} from "react";
import GapInput from "./GapInput";

function renderText(text, question, renderGap) {
    return String(text ?? "").split(/(\[\d+\])/g).map((piece, index) => {
        const match = piece.match(/^\[(\d+)\]$/);
        const blankIdx = Number(match?.[1]);
        const number = Number(question.questionNumber) + blankIdx - 1;
        if (!match || blankIdx < 1 || !Number.isSafeInteger(number) || number < 1) return piece;
        return renderGap(number, index, blankIdx);
    });
}

const getCorrectAnswer = (question, blankIdx = 1, reviewEntry) => {
    const list =
        question.listeningFillBlankAnswerDtos
        ?? reviewEntry?.listeningFillBlankAnswerDtos
        ?? question.fillinBlanksAnswers
        ?? [];
    const matched = list.find(item => Number(item.blankNumber) === blankIdx) ?? list[0];
    return matched?.correctAnswer ?? "";
};

const isAnswerCorrect = (userAnswer, correctAnswer, reviewEntry) => {
    if (reviewEntry && typeof reviewEntry.isCorrect === "boolean") return reviewEntry.isCorrect;
    const alternatives = String(correctAnswer ?? "")
        .split("/")
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
    return alternatives.includes(String(userAnswer ?? "").trim().toLowerCase());
};
const NoteCompletionPart4 = ({ rangequestion,questions = [], answers = {}, onChange, title, instructions, reviewMode = false, reviewData = {}, }) => {
    const [openExplanation, setOpenExplanation] = useState({});
    const toggleExplanation = (qid) => setOpenExplanation(prev => ({...prev, [qid]: !prev[qid]}));
    if (!questions.length) return null;
    const makeGapRenderer = (question) => (number, index, blankIdx) => {
        if (reviewMode) {
            const raw = answers[number];
            const userAnswer = Array.isArray(raw) ? raw.join(", ") : (raw == null ? "" : String(raw));
            const reviewEntry = reviewData[question.questionId ?? question.id] ?? reviewData[number];
            const correctAnswer = getCorrectAnswer(question, blankIdx, reviewEntry);
            const isCorrect = isAnswerCorrect(userAnswer, correctAnswer, reviewEntry);

            return (
                <span key={index} className="inline-flex items-baseline gap-1 align-baseline">
                    <span className={`inline rounded-md px-1.5 font-semibold align-baseline ${isCorrect ? "bg-[#e8f4d8] border border-[#5a8a3a] text-[#1a1a12]" : "bg-red-50 border border-red-400 text-red-700"}`}>
                        {userAnswer || <em className="inline-block w-[24px] h-[1.1em] align-middle" />}
                    </span>
                    {!isCorrect && correctAnswer && (
                        <span className="inline rounded-md px-1.5 font-bold bg-[#e8f4d8] border border-[#5a8a3a] text-[#1a1a12] align-baseline">
                            → {correctAnswer}
                        </span>
                    )}
                </span>
            );
        }
        return <GapInput key={index} qid={number} answers={answers} onChange={onChange} />;
    };
    return (
        <section className="space-y-3">
            {rangequestion && (
                <h4 className="text-[18px] font-bold text-[#1a1a12] leading-tight">
                    {rangequestion}
                </h4>
            )}

            <p className="text-[rgba(26,26,18,0.7)] text-[15px] mb-4 whitespace-pre-wrap">
                {instructions ?? "Complete the notes below."}
            </p>
            <div className="border-[2.5px] border-[#1a1a12] bg-white rounded-[14px] overflow-hidden text-[14px]">
                {title && (
                    <div className="text-center pt-2.5 pb-1 font-['Space_Grotesk'] text-[15px] font-bold text-[#1a1a12]">
                        {title}
                    </div>
                )}
                <div className="px-6 py-3 text-slate-800 leading-[2]">
                    {questions.map(q => {
                        const qid = q.id ?? q.questionNumber;
                        const lines = String(q.questionText ?? "").split(/\r?\n/);
                        const renderGap = makeGapRenderer(q);
                        // Tìm dòng chứa ô trống [1], [2]... để gắn nút Explanation cùng hàng
                        let targetLineIdx = -1;
                        lines.forEach((l, idx) => {
                            if (/\[\d+\]/.test(l)) targetLineIdx = idx;
                        });
                        if (targetLineIdx === -1) {
                            for (let idx = lines.length - 1; idx >= 0; idx--) {
                                if (lines[idx].trim()) {
                                    targetLineIdx = idx;
                                    break;
                                }
                            }
                        }

                        const explanationButton = reviewMode && q.explanation && (
                            <button
                                type="button"
                                onClick={() => toggleExplanation(qid)}
                                className="inline-flex items-center ml-2.5 px-2.5 py-0.5 rounded-lg border-2 border-[#1a1a12] bg-white text-xs font-bold leading-normal hover:bg-[#e8f4d8] align-baseline cursor-pointer"
                            >
                                {openExplanation[qid] ? "Ẩn giải thích" : "Explanation"}
                            </button>
                        );

                        return (
                            <div key={qid} className="mb-4 last:mb-0">
                                {lines.map((line, i) => {
                                    if (!line.trim()) return <div key={i} className="h-2" />;

                                    const heading = line.match(/^\s*#{1,6}\s+(.+)$/) ?? line.match(/^\s*\*\*(.+)\*\*\s*$/);
                                    const bullet = line.match(/^\s*[-*•]\s+(.+)$/);
                                    const firstHeading =
                                        i === 0 &&
                                        lines.length > 1 &&
                                        !bullet &&
                                        !/\[\d+\]/.test(line) &&
                                        !/[.!?:]$/.test(line.trim());

                                    const isTargetLine = i === targetLineIdx;

                                    if (heading || firstHeading) {
                                        return (
                                            <div key={i} className="py-1">
                                                <strong className="font-bold">
                                                    {renderText(heading?.[1] ?? line, q, renderGap)}
                                                </strong>
                                                {isTargetLine && explanationButton}
                                            </div>
                                        );
                                    }

                                    if (bullet) {
                                        return (
                                            <div key={i} className="flex gap-2 items-baseline py-1">
                                                <span className="shrink-0 text-slate-600 leading-[1.9]">•</span>
                                                <span className="flex-1 whitespace-pre-wrap">
                                                    {renderText(bullet[1], q, renderGap)}
                                                    {isTargetLine && explanationButton}
                                                </span>
                                            </div>
                                        );
                                    }

                                    return (
                                        <div key={i} className="py-1 whitespace-pre-wrap">
                                            {renderText(line, q, renderGap)}
                                            {isTargetLine && explanationButton}
                                        </div>
                                    );
                                })}

                                {/* Nội dung giải thích khi bấm mở mới hiện bên dưới */}
                                {reviewMode && q.explanation && openExplanation[qid] && (
                                    <div className="mt-2 p-3 rounded-xl bg-[#faf7ee] border-2 border-[#1a1a12] text-sm">
                                        <div className="leading-relaxed whitespace-pre-wrap">
                                            {q.explanation}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default NoteCompletionPart4;
