// Câu chọn nhiều đáp án ("Which TWO...") chiếm nhiều số câu liền nhau, ví dụ 14 và 15.
// Đề đánh số câu kế tiếp ngay sau đó thì câu này chỉ giữ một số.
export function getCoveredNumbers(question, questions) {
  const start = Number(question.questionNumber);
  const used = new Set(questions.map((item) => Number(item.questionNumber)));
  const numbers = [start];
  while (numbers.length < (question.requiredAnswers ?? 1) && !used.has(start + numbers.length)) {
    numbers.push(start + numbers.length);
  }
  return numbers;
}

export function getNumberLabel(question, questions) {
  const numbers = getCoveredNumbers(question, questions);
  return numbers.length > 1 ? `${numbers[0]}–${numbers.at(-1)}` : String(numbers[0]);
}

// Mỗi đáp án đúng hoặc mỗi ô trống là một câu, giống cách máy chủ chấm điểm.
export const countReadingQuestions = (questions) =>
  (questions ?? []).reduce((sum, question) =>
    sum + Math.max(1, question.fillinBlanksAnswers?.length ?? 0, question.requiredAnswers ?? 1), 0);
