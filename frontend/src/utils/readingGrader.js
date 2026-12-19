
const normalize = (value) =>
    String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();

// Câu chọn nhiều đáp án ("Which TWO...") phải chọn đủ số đáp án mới tính là đã làm.
export function isQuestionAnswered(question, answer) {
    if (!Array.isArray(answer)) return normalize(answer) !== "";
    return answer.filter(value => normalize(value) !== "").length >= (question.requiredAnswers ?? 1);
}
