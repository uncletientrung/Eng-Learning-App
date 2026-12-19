const isNoteType = type => ["Note-Completion", "Note-Completion-Part-4"].includes(type);

const noteAnswers = q => [q?.listeningFillBlankAnswers, q?.listeningNoteCompletionAnswers, q?.noteCompletionAnswers, q?.listeningNoteCompletionAnswerDtos, q?.listeningFillBlankAnswerDtos, q?.fillinBlanksAnswers].find(items => Array.isArray(items) && items.length > 0) ?? [];

// Câu chọn nhiều đáp án: mỗi đáp án đúng tính là một câu.
// Một bản ghi Note Completion có thể chứa nhiều ô trống, mỗi ô tính là một câu.
const noteCount = q => Math.max(1, noteAnswers(q).length, new Set([...String(q?.questionText ?? "").matchAll(/\[(\d+)\]/g)].map(m => Number(m[1]))).size);

export const countPartQuestions = part =>
  (part?.listeningQuestions ?? []).reduce((sum, q) => sum + (isNoteType(q.questionType) ? noteCount(q) : Math.max(1, q.requiredAnswers ?? 1)), 0);

export const countTestQuestions = test =>
  (test?.listeningExercises ?? []).reduce((sum, part) => sum + countPartQuestions(part), 0);
