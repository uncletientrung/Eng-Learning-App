import { useState } from "react";
import { formatReviewAnswer } from "../../reading-test/QuestionReview.jsx";
import ReviewQuestionCard from "./ReviewQuestionCard";

const FILTERS = [
    { key: "all", label: "Tất cả", active: "border-[#1e3006] bg-[#1e3006] text-white" },
    { key: "wrong", label: "Trả lời sai", active: "border-red-600 bg-red-600 text-white" },
    { key: "skipped", label: "Bỏ trống", active: "border-slate-600 bg-slate-600 text-white" },
    { key: "correct", label: "Đúng", active: "border-emerald-700 bg-emerald-700 text-white" },
];

const getStatus = ({ isCorrect, userAnswer }) => {
    if (isCorrect) return "correct";
    // Câu nhiều chỗ trống bỏ hết thì còn lại toàn dấu phẩy.
    return formatReviewAnswer(userAnswer).replace(/[,\s]/g, "") ? "wrong" : "skipped";
};

const ReviewQuestionList = ({ answers }) => {
    const items = answers.map((question) => ({ question, status: getStatus(question) }));
    const counts = { all: items.length, wrong: 0, skipped: 0, correct: 0 };
    items.forEach(({ status }) => { counts[status] += 1; });

    const [filter, setFilter] = useState(() => ["wrong", "skipped"].find((key) => counts[key] > 0) ?? "all");
    const shown = filter === "all" ? items : items.filter(({ status }) => status === filter);

    return (
        <section>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                <h2 className="text-2xl font-black text-[#1e3006]">Giải thích từng câu</h2>
                <div role="group" aria-label="Lọc câu hỏi theo kết quả" className="flex flex-wrap gap-2">
                    {FILTERS.filter(({ key }) => counts[key] > 0).map(({ key, label, active }) => (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={filter === key}
                            onClick={() => setFilter(key)}
                            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6a8042] focus-visible:ring-offset-2 ${
                                filter === key ? active : "border-[#1e3006]/30 bg-white text-[#1e3006] hover:border-[#1e3006]"
                            }`}
                        >
                            {label}
                            <span className="font-black tabular-nums">{counts[key]}</span>
                        </button>
                    ))}
                </div>
            </div>

            {answers.some(({ maxPoints }) => maxPoints > 1) && (
                <p className="mb-4 text-sm font-semibold text-slate-600">
                    Câu chọn nhiều đáp án được tính mỗi đáp án đúng là một câu, như bài thi thật.
                </p>
            )}

            <div className="space-y-4">
                {shown.map(({ question, status }) => (
                    <ReviewQuestionCard key={question.id} question={question} status={status} />
                ))}
            </div>
        </section>
    );
};

export default ReviewQuestionList;
