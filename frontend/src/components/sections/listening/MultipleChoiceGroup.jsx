 import {useState} from "react";
import { getNumberLabel } from "../../../utils/questionNumbers.js";
import { Instruction, QuestionImage, QuestionTable } from "./QuestionBlocks.jsx";
import { toBlocks } from "../../../utils/questionBlocks.js";

const MultipleChoiceGroup = ({
                                 title,
                                 instructions,
                                 heading,
                                 questions = [],
                                 maxSelect,
                                 answers = {},
                                 onChange,
                                 reviewMode = false,
                             }) => {
         const [openExplanation, setOpenExplanation] = useState({});
         const toggleExplanation = (qid) =>
         setOpenExplanation(prev => ({...prev, [qid]: !prev[qid]}));

    // Hỗ trợ cả DTO từ API và dữ liệu đã map trong ListeningExam.
    const normalizedQuestions = questions.map(q => ({
        id: Number(q.questionNumber ?? q.id),
        text: q.questionText ?? q.text ?? "",
        explanation: q.explanation ?? q.Explanation ?? "",
        qNumbers: q.qNumbers ?? (q.questionNumber ? getNumberLabel(q, questions) : undefined),
        options: (q.listeningQuestionOptions ?? q.options ?? []).map(o => ({
            label: o.optionKey ?? o.label,
            text: o.optionText ?? o.text ?? "",
            isCorrect: o.isCorrect === true,
        })),
        limit: Math.max(1, Number(q.requiredAnswers ?? maxSelect) || 1)
    }));

    const getAnswer = (qid) => {
        const value = answers[qid];
        return Array.isArray(value) ? value : value ? [value] : [];
    };

    const handleSelect = (qid, label, limit) => {
        const current = getAnswer(qid);

        if (limit === 1) {
            // Nếu bấm lại đúng đáp án đang chọn -> Bỏ chọn
            if (current[0] === label) {
                onChange(qid, []);
            } else {
                onChange(qid, [label]);
            }
        } else {
            // Chọn nhiều: Toggle
            if (current.includes(label)) {
                onChange(qid, current.filter((a) => a !== label));
            } else if (current.length < limit) {
                onChange(qid, [...current, label]);
            }
        }
    };

    return (
        <section className="space-y-3">
            {heading}
            {title && (
                <h4 className="font-bold text-[#1a1a12] leading-tight">
                    {title}
                </h4>
            )}

            {instructions && (
                <p className="text-[rgba(26,26,18,0.7)]  mb-4">
                    {instructions}
                </p>
            )}

            <div className={reviewMode ? "space-y-6" : "space-y-4"}>
                {normalizedQuestions.map((q) => {
                    const current = getAnswer(q.id);
                    // Hướng dẫn, hình, bảng nằm phía trên; các dòng chữ còn lại là câu hỏi.
                    const blocks = toBlocks(q.text);
                    const stem = blocks.filter(block => block.type === "text").map(block => block.text).join("\n");

                    return (
                        <div key={q.id} className="space-y-2" id={`question-${q.id}`}>
                            {blocks.map((block, i) => {
                                if (block.type === "instruction") return <Instruction key={i}>{block.text}</Instruction>;
                                if (block.type === "image") return <QuestionImage key={i} src={block.src} />;
                                if (block.type === "table") return <QuestionTable key={i} rows={block.rows} />;
                                return null;
                            })}
                            {/* Tiêu đề câu hỏi */}
                            <p className="flex items-start gap-2 font-bold text-[#1a1a12]">
                <span className="inline-flex items-center justify-center border-[2.5px] border-[#1a1a12] min-w-[26px] h-[26px] text-[#1a1a12] whitespace-nowrap select-none bg-white rounded-[7px] shrink-0 px-[5px] text-[13px] font-bold leading-none">
                  {q.qNumbers || q.id}
                </span>
                                <span>
                                    {stem}
                                    {q.limit > 1 && (
                                        <span className="mt-1 block text-[0.85em] font-semibold text-[#1a1a12]/70">
                                            Chọn {q.limit} đáp án, mỗi đáp án đúng được 1 điểm.
                                        </span>
                                    )}
                                </span>
                            </p>

                            {/* Danh sách đáp án */}
                            <div className="ml-6 space-y-0.5">
                                {q.options.map((opt) => {
                                    const selected = current.includes(opt.label);
                                    const isDisabled = q.limit > 1 && !selected && current.length >= q.limit;
                                    const isCorrectOpt = opt.isCorrect === true;
                                    const reviewCorrect = reviewMode && isCorrectOpt;
                                    const reviewWrong = reviewMode && selected && !isCorrectOpt;

                                    const cls = [
                                        "flex items-center gap-[9px] w-full text-left py-[7px] px-[10px] rounded-[10px] text-[#1a1a12] transition-colors",
                                        reviewMode
                                            ? "cursor-default"
                                            : isDisabled
                                                ? "opacity-50 cursor-not-allowed"
                                                : "cursor-pointer select-text hover:bg-[#1a1a120f]",
                                        !reviewMode && selected ? "bg-[#e8b13a33]" : "",
                                        reviewCorrect ? "border-2 border-[#5a8a3a] bg-[#e8f4d8]" : "",
                                        reviewWrong ? "border-2 border-red-400 bg-red-50" : "",
                                    ].filter(Boolean).join(" ");

                                    const radio = (
                                        <span className={`relative block shrink-0 w-5 h-5 rounded-full border-[2.5px] border-[#1a1a12] pointer-events-none ${
                                            selected ? "bg-[#1a1a12]" : "bg-[#faf7ee]"
                                        }`}>
            {selected && <span className="absolute inset-[3px] rounded-full bg-[#e8b13a]" />}
        </span>
                                    );
                                    const labelEl = (
                                        <span className="w-5 shrink-0 text-[#1a1a12]  font-bold">
                                         {opt.label}.
                                        </span>
                                    );
                                    const textEl = <span className="flex-1">{opt.text}</span>;

                                    if (reviewMode) {
                                        return (
                                            <div key={opt.label} className={cls}>
                                                {radio}{labelEl}{textEl}
                                                {isCorrectOpt && (
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleExplanation(q.id)}
                                                        className="ml-2 px-2 py-1 rounded-lg border-2 border-[#1a1a12] bg-white text-xs font-bold shrink-0 hover:bg-[#e8f4d8]"
                                                    >
                                                        ✓ Đáp án
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    }

                                    return (
                                        <button
                                            key={opt.label}
                                            type="button"
                                            disabled={isDisabled}
                                            aria-pressed={selected}
                                            onClick={() => handleSelect(q.id, opt.label, q.limit)}
                                            className={cls}>
                                            {radio}{labelEl}{textEl}
                                        </button>
                                    );
                                })}
                            </div>
                            {reviewMode && openExplanation[q.id] && q.explanation && (
                                                 <div className="ml-6 mt-3 p-3 rounded-xl bg-[#faf7ee] border-2 border-[#1a1a12] ">
                                                         <div className="font-bold mb-1 text-[#1a1a12]">Explanation</div>
                                                         <div className="leading-relaxed text-[#1a1a12] whitespace-pre-wrap">
                                                             {q.explanation}
                                                         </div>
                                                   </div>
                                           )}
                        </div>
                    );
                })}
                        </div>


        </section>
    );
};

export default MultipleChoiceGroup;
