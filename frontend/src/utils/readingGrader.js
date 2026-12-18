
const normalize = (value) =>
    String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();

// Câu chọn nhiều đáp án ("Which TWO...") phải chọn đủ số đáp án mới tính là đã làm.
export function isQuestionAnswered(question, answer) {
    if (!Array.isArray(answer)) return normalize(answer) !== "";
    const required = (question.readingQuestionOptions ?? []).filter(opt => opt.isCorrect).length;
    return answer.filter(value => normalize(value) !== "").length >= Math.max(1, required);
}

export function gradeReading(questions, answers) {
    let correctCount = 0;

    const details = questions.map((q) => {
        const userAnswer = answers[q.id];
        let isCorrect = false;

        if (q.questionType === "Fill-in-Blank") {
            const correctAnswers = (q.fillinBlanksAnswers ?? [])
                .slice()
                .sort((a, b) => a.blankNumber - b.blankNumber);

            const submitted = Array.isArray(userAnswer)
                ? userAnswer
                : [userAnswer];

            isCorrect =
                correctAnswers.length > 0 &&
                correctAnswers.every((blank, index) =>
                    normalize(submitted[index]) ===
                    normalize(blank.correctAnswer)
                );

        } else {
            const correctOptions = (q.readingQuestionOptions ?? [])
                .filter(opt => opt.isCorrect)
                .map(opt => normalize(opt.optionText))
                .sort();

            const selectedOptions = (
                Array.isArray(userAnswer)
                    ? userAnswer
                    : userAnswer == null ? [] : [userAnswer]
            ).map(normalize).sort();

            isCorrect =
                correctOptions.length > 0 &&
                correctOptions.length === selectedOptions.length &&
                correctOptions.every(
                    (value, index) => value === selectedOptions[index]
                );
        }

        if (isCorrect) correctCount++;

        return {
            questionId: q.id,
            questionType: q.questionType,
            userAnswer: userAnswer ?? null,
            isCorrect
        };
    });
    const breakdown = Object.values(
        details.reduce((acc, item) => {
            const type = item.questionType;

            if (!acc[type]) {
                acc[type] = {
                    type,
                    total: 0,
                    correct: 0,
                    wrong: 0
                };
            }

            acc[type].total++;

            if (item.isCorrect) {
                acc[type].correct++;
            } else {
                acc[type].wrong++;
            }

            return acc;
        }, {})
    );

    return {
        correctCount,
        totalQuestions: questions.length,
        details,
        breakdown
    };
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
