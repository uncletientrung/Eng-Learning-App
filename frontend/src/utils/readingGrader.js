
const normalize = (value) =>
    String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();

// Câu chọn nhiều đáp án ("Which TWO...") phải chọn đủ số đáp án mới tính là đã làm.
export function isQuestionAnswered(question, answer) {
    if (!Array.isArray(answer)) return normalize(answer) !== "";
    return answer.filter(value => normalize(value) !== "").length >= (question.requiredAnswers ?? 1);
}

export const calculateReadingBand = (correctAnswers, totalQuestions) => {
    if (totalQuestions <= 0) return 0;

    const score = Math.round(
        (correctAnswers / totalQuestions) * 40
    );
    if (score >= 39) return 9.0;
    if (score >= 37) return 8.5;
    if (score >= 35) return 8.0;
    if (score >= 33) return 7.5;
    if (score >= 30) return 7.0;
    if (score >= 27) return 6.5;
    if (score >= 23) return 6.0;
    if (score >= 19) return 5.5;
    if (score >= 15) return 5.0;
    if (score >= 13) return 4.5;
    if (score >= 10) return 4.0;
    if (score >= 8) return 3.5;
    if (score >= 6) return 3.0;
    if (score >= 4) return 2.5;
    if (score >= 3) return 2.0;
    if (score >= 2) return 1.5;
    if (score >= 1) return 1.0;

    return 0;
};
