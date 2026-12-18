const normalize = (value) =>
    String(value ?? "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();

const NOTE_TYPES = ["Note-Completion", "Note-Completion-Part-4"];
export const isNoteQuestion = (question) => NOTE_TYPES.includes(question.questionType);

const getBlanks = (question) => (
    question.listeningFillBlankAnswers ??
    question.listeningFillBlankAnswerDtos ??
    question.listeningNoteCompletionAnswers ??
    question.noteCompletionAnswers ??
    question.listeningNoteCompletionAnswerDtos ??
    []
).slice().sort((a, b) => a.blankNumber - b.blankNumber);

// Đáp án có nhiều cách viết được ngăn bằng dấu "/", ví dụ "discs/disks": đúng một cách là được.
export const isBlankCorrect = (submitted, correctAnswer) => {
    const value = normalize(submitted);
    return value !== "" &&
        [correctAnswer, ...String(correctAnswer ?? "").split("/")].some(answer => normalize(answer) === value);
};

// Một câu điền ghi chú có thể chứa nhiều ô trống, mỗi ô là một số câu.
export const getQuestionNumbers = (question) => {
    const start = Number(question.questionNumber);
    if (!isNoteQuestion(question)) return [start];
    const markers = String(question.questionText ?? "").match(/\[\d+\]/g) ?? [];
    const count = Math.max(1, getBlanks(question).length, markers.length);
    return Array.from({ length: count }, (_, i) => start + i);
};

// Tách đề thành từng số câu. Dùng chung dạng dữ liệu với Reading (id, questionNumber, requiredAnswers)
// để thanh số câu và hộp thoại nộp bài dùng được cho cả hai kỹ năng.
export const getAnswerSlots = (questions) => questions.flatMap(question => {
    const blanks = isNoteQuestion(question) ? getBlanks(question) : [];
    return getQuestionNumbers(question).map((questionNumber, index) => ({
        id: `${question.exerciseId}-${questionNumber}`,
        questionId: question.id,
        exerciseId: question.exerciseId,
        questionNumber,
        correctAnswer: blanks[index]?.correctAnswer,
        hasManyBlanks: blanks.length > 1,
        requiredAnswers: question.requiredAnswers
    }));
}).sort((a, b) => a.questionNumber - b.questionNumber);

// Bài làm lưu theo câu hỏi, câu nhiều ô trống lưu thành mảng: trả lại đúng từng số câu.
export const restoreAnswers = (questions, answersByQuestion) => {
    const byExercise = {};
    questions.forEach(question => {
        const answer = answersByQuestion[question.id];
        if (answer == null || answer === "") return;
        const answers = byExercise[question.exerciseId] ??= {};
        if (isNoteQuestion(question) && Array.isArray(answer)) {
            getQuestionNumbers(question).forEach((number, index) => { answers[number] = answer[index] ?? ""; });
        } else {
            answers[question.questionNumber] = answer;
        }
    });
    return byExercise;
};

const parseAnswer = (value) => {
    try { return JSON.parse(value); } catch { return value; }
};

// Chỉ lấy dòng chứa ô trống, bỏ ký hiệu đánh dấu tiêu đề và gạch đầu dòng.
const getNoteLine = (text, blankNumber) => {
    const lines = String(text ?? "").split(/\r?\n/).filter(line => line.trim());
    const line = lines.find(item => item.includes(`[${blankNumber}]`)) ?? lines.join(" ");
    return line.replace(/^\s*(?:#{1,6}|[-*•])\s+/, "").replace(/\*\*/g, "").replace(/\[\d+\]/g, "_____");
};

// Đưa câu trả lời đã lưu về dạng trang kết quả cần: mỗi số câu một mục.
export const getListeningReviewItems = (savedAnswers) => savedAnswers.flatMap(saved => {
    const userAnswer = parseAnswer(saved.userAnswer);

    if (isNoteQuestion(saved)) {
        const blanks = getBlanks(saved);
        if (!blanks.length) return [{ ...saved, questionText: getNoteLine(saved.questionText, 1) }];
        return blanks.map((blank, index) => {
            const answer = (Array.isArray(userAnswer) ? userAnswer[index] : index === 0 ? userAnswer : "") ?? "";
            return {
                ...saved,
                id: `${saved.id}-${blank.blankNumber}`,
                questionNumber: Number(saved.questionNumber) + Number(blank.blankNumber) - 1,
                questionText: getNoteLine(saved.questionText, blank.blankNumber),
                userAnswer: String(answer),
                correctAnswer: blank.correctAnswer,
                // Kết quả lưu theo cả câu; câu nhiều ô trống phải so từng ô.
                isCorrect: blanks.length === 1 ? saved.isCorrect : isBlankCorrect(answer, blank.correctAnswer),
                points: undefined,
                maxPoints: 1
            };
        });
    }

    const options = saved.listeningQuestionOptions ?? [];
    const label = (option) => `${option.optionKey}. ${option.optionText}`;
    const picked = [userAnswer].flat().filter(value => normalize(value) !== "").map(value => {
        const option = options.find(item => normalize(item.optionKey) === normalize(value));
        return option ? label(option) : value;
    });
    return [{
        ...saved,
        userAnswer: JSON.stringify(picked),
        correctAnswer: options.filter(option => option.isCorrect).map(label).join("\n") || saved.correctAnswer
    }];
});

// Câu trả lời gửi lên để chấm: câu điền ghi chú gửi mảng theo thứ tự ô trống.
export const getSubmittedAnswer = (question, answersByExercise) => {
    const answers = answersByExercise[question.exerciseId] ?? {};
    const answer = isNoteQuestion(question)
        ? getQuestionNumbers(question).map(number => answers[number] ?? "")
        : answers[question.questionNumber];
    return Array.isArray(answer) ? JSON.stringify(answer) : String(answer ?? "");
};

export const calculateListeningBand = (correctAnswers, totalQuestions) => {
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