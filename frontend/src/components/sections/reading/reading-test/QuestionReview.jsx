// Shared by TrueFalseNGQuestions, YesNoNGQuestions, MultipleChoiceQuestions.
export function formatReviewAnswer(value) {
    if (Array.isArray(value)) return value.map(v => String(v ?? "")).join(", ");
    if (typeof value === "string" && value.trim().startsWith("[")) {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return formatReviewAnswer(parsed);
        } catch { /* plain text */ }
    }
    return String(value ?? "");
}

export default function QuestionReview({ review }) {
    if (!review) return null;
    const { isCorrect, correctAnswer, explanation } = review;
    return (
        <div className={`mt-3 rounded-md border p-3 text-sm ${isCorrect
            ? "bg-emerald-50 border-emerald-200"
            : "bg-red-50 border-red-200"}`}>
            <div className={`mb-2 font-semibold ${isCorrect ? "text-emerald-800" : "text-red-800"}`}>
                {isCorrect ? "✓ Correct — " : "✕ "}Answer: {formatReviewAnswer(correctAnswer) || "—"}
            </div>
            <div className="rounded-md border border-gray-200 bg-white p-3 text-[#1a1a12]">
                <h4 className="mb-1 font-bold">Explanation</h4>
                <p className="whitespace-pre-wrap leading-relaxed">{explanation || "No explanation available."}</p>
            </div>
        </div>
    );
}
