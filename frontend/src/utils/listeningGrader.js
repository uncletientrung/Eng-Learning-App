const normalize = (value) =>
    String(value ?? "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();

export function gradeListening(questions, answersByExercise)  {
    let correctCount = 0;
    let totalQuestions = 0;

    const details = questions.map((q) => {
        const answers = answersByExercise[q.exerciseId] ?? {};
        let userAnswer = answers[q.questionNumber];
        let isCorrect = false;

        let questionTotal = 1;
        let questionCorrect = 0;
        let blankDetails = [];

        if (
            q.questionType === "Note-Completion" ||
            q.questionType === "Note-Completion-Part-4"
        ) {
            const correctAnswers = (
                q.listeningFillBlankAnswers ??
                q.listeningFillBlankAnswerDtos ??
                q.listeningNoteCompletionAnswers ??
                q.noteCompletionAnswers ??
                q.listeningNoteCompletionAnswerDtos ??
                []
            )
                .slice()
                .sort((a, b) => a.blankNumber - b.blankNumber);

            questionTotal = correctAnswers.length;

            // Chấm điểm từng blank
            blankDetails = correctAnswers.map(blank => {
                const questionNumber =
                    Number(q.questionNumber) +
                    Number(blank.blankNumber) - 1;

                const submitted = answers[questionNumber];

                const correct =
                    normalize(submitted) !== "" &&
                    normalize(submitted) ===
                    normalize(blank.correctAnswer);

                if (correct) {
                    questionCorrect++;
                }

                return {
                    blankNumber: blank.blankNumber,
                    questionNumber,
                    userAnswer: submitted ?? "",
                    correctAnswer: blank.correctAnswer,
                    isCorrect: correct
                };
            });

            userAnswer = blankDetails.map(
                blank => blank.userAnswer
            );

            isCorrect =
                questionTotal > 0 &&
                questionCorrect === questionTotal;

        } else if (q.questionType === "Multiple-Choice") {

            const options = q.listeningQuestionOptions ?? [];

            const correctOptions = options
                .filter(opt => opt.isCorrect)
                .map(opt => normalize(opt.optionKey))
                .sort();

            const selectedOptions = (
                Array.isArray(userAnswer)
                    ? userAnswer
                    : userAnswer == null
                        ? []
                        : [userAnswer]
            ).map(value => {
                const option = options.find(opt =>
                    normalize(opt.optionKey) === normalize(value) ||
                    normalize(opt.optionText) === normalize(value)
                );

                return normalize(option?.optionKey ?? value);
            }).sort();

            isCorrect =
                correctOptions.length > 0 &&
                correctOptions.length === selectedOptions.length &&
                correctOptions.every(
                    (value, index) => value === selectedOptions[index]
                );

            questionCorrect = isCorrect ? 1 : 0;
        }

        correctCount += questionCorrect;
        totalQuestions += questionTotal;

        return {
            questionId: q.id,
            questionNumber: q.questionNumber,
            questionType: q.questionType,
            userAnswer: userAnswer ?? null,
            isCorrect,
            total: questionTotal,
            correct: questionCorrect,
            wrong: questionTotal - questionCorrect,
            blankDetails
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

            acc[type].total += item.total;
            acc[type].correct += item.correct;
            acc[type].wrong += item.wrong;

            return acc;
        }, {})
    );

    return {
        correctCount,
        totalQuestions,
        details,
        breakdown
    };
}