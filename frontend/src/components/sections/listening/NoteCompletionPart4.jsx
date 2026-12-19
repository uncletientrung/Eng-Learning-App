import {useState} from "react";
import GapInput from "./GapInput";
import { Instruction, QuestionImage, QuestionTable } from "./QuestionBlocks.jsx";
import { toBlocks } from "../../../utils/questionBlocks.js";
import { isBlankCorrect } from "../../../utils/listeningGrader.js";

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

const NoteCompletionPart4 = ({ rangequestion,questions = [], answers = {}, onChange, title, instructions, heading, reviewMode = false, reviewData = {}, }) => {
    const [openExplanation, setOpenExplanation] = useState({});
    const toggleExplanation = (qid) => setOpenExplanation(prev => ({...prev, [qid]: !prev[qid]}));
    if (!questions.length) return null;
    const makeGapRenderer = (question) => (number, index, blankIdx) => {
        if (reviewMode) {
            const raw = answers[number];
            const userAnswer = Array.isArray(raw) ? raw.join(", ") : (raw == null ? "" : String(raw));
            const reviewEntry = reviewData[question.questionId ?? question.id] ?? reviewData[number];
            const correctAnswer = getCorrectAnswer(question, blankIdx, reviewEntry);
            // Kết quả lưu theo cả câu; câu nhiều ô trống phải so từng ô.
            const manyBlanks = (reviewEntry?.listeningFillBlankAnswerDtos?.length ?? 0) > 1;
            const isCorrect = reviewEntry && !manyBlanks
                ? reviewEntry.isCorrect
                : isBlankCorrect(userAnswer, correctAnswer);

            return (
                <span key={index} id={`question-${number}`} className="inline-flex items-baseline gap-1 align-baseline">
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
    // Nhiều đề đã ghi sẵn tên bài ở dòng đầu ghi chú, khỏi hiện hai lần.
    const firstLine = (String(questions[0].questionText ?? "").trim().split(/\r?\n/).find(line => !line.startsWith(">")) ?? "").replace(/^[#*\s]+|[*\s]+$/g, "");
    const showTitle = title && (reviewMode || firstLine.toLowerCase() !== title.trim().toLowerCase());
    const lineSpacing = reviewMode ? "py-1" : "";
    // Đề đã có dòng hướng dẫn riêng thì không chèn câu mặc định.
    const hasOwnInstructions = questions.some(q => /^\s*>/m.test(q.questionText ?? ""));
    const intro = instructions ?? (hasOwnInstructions ? "" : "Complete the notes below.");
    return (
        <section className="space-y-3">
            {rangequestion && (
                <h4 className=" font-bold text-[#1a1a12] leading-tight">
                    {rangequestion}
                </h4>
            )}

            {reviewMode && intro && (
                <p className="text-[rgba(26,26,18,0.7)]  mb-4 whitespace-pre-wrap">
                    {intro}
                </p>
            )}
            <div className="border-[2.5px] border-[#1a1a12] bg-white rounded-[14px] overflow-hidden ">
                {!reviewMode && (
                    <div className="px-6 pt-[22px]">
                        {heading}
                        {intro && <p className="mt-2 leading-[1.55] text-[#1a1a12]/70 whitespace-pre-wrap">{intro}</p>}
                    </div>
                )}
                {showTitle && (
                    <div className="text-center pt-2.5 pb-1 font-['Space_Grotesk']  font-bold text-[#1a1a12]">
                        {title}
                    </div>
                )}
                <div className={`px-6 ${reviewMode ? "py-3 text-slate-800 leading-[2]" : "pt-3 pb-[22px] text-[#1a1a12] leading-8"}`}>
                    {questions.map(q => {
                        const qid = q.id ?? q.questionNumber;
                        const lines = toBlocks(q.questionText);
                        const renderGap = makeGapRenderer(q);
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
                            <div key={qid} className={reviewMode ? "mb-4 last:mb-0" : "my-1"}>
                                {toBlocks(q.questionText).map((block, i, blocks) => {
                                    if (block.type === "instruction") return <Instruction key={i}>{renderText(block.text, q, renderGap)}</Instruction>;
                                    if (block.type === "image") return <QuestionImage key={i} src={block.src} />;
                                    const isLastBlank = !blocks.slice(i + 1).some(next => /\[\d+\]/.test(next.text ?? next.rows?.flat().join(" ") ?? ""));
                                    if (block.type === "table") return (
                                        <div key={i}>
                                            <QuestionTable rows={block.rows} renderCell={cell => renderText(cell, q, renderGap)} />
                                            {isLastBlank && explanationButton}
                                        </div>
                                    );
                                    const line = block.text;
                                    if (!line.trim()) return <div key={i} className="h-2" />;

                                    const heading = line.match(/^\s*#{1,6}\s+(.+)$/) ?? line.match(/^\s*\*\*(.+)\*\*\s*$/);
                                    const bullet = line.match(/^\s*[-*•]\s+(.+)$/);
                                    const firstHeading =
                                        i === 0 &&
                                        lines.length > 1 &&
                                        !bullet &&
                                        !/\[\d+\]/.test(line) &&
                                        !/[.!?:]$/.test(line.trim());

                                    const isTargetLine = isLastBlank && (/\[\d+\]/.test(line) || !/\[\d+\]/.test(q.questionText));

                                    if (heading || firstHeading) {
                                        return (
                                            <div key={i} className={reviewMode ? "py-1" : "pt-1.5"}>
                                                <strong className="font-bold">
                                                    {renderText(heading?.[1] ?? line, q, renderGap)}
                                                </strong>
                                                {isTargetLine && explanationButton}
                                            </div>
                                        );
                                    }

                                    if (bullet) {
                                        return (
                                            <div key={i} className={`flex gap-2 items-baseline ${lineSpacing}`}>
                                                <span className="shrink-0 text-slate-600 leading-[1.9]">•</span>
                                                <span className="flex-1 whitespace-pre-wrap">
                                                    {renderText(bullet[1], q, renderGap)}
                                                    {isTargetLine && explanationButton}
                                                </span>
                                            </div>
                                        );
                                    }

                                    return (
                                        <div key={i} className={`whitespace-pre-wrap ${lineSpacing}`}>
                                            {renderText(line, q, renderGap)}
                                            {isTargetLine && explanationButton}
                                        </div>
                                    );
                                })}

                                {/* Nội dung giải thích khi bấm mở mới hiện bên dưới */}
                                {reviewMode && q.explanation && openExplanation[qid] && (
                                    <div className="mt-2 p-3 rounded-xl bg-[#faf7ee] border-2 border-[#1a1a12] ">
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
