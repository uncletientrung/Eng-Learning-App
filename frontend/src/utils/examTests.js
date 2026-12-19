import { getQuestionNumbers, isNoteQuestion } from './listeningGrader';
import { getCoveredNumbers } from './questionNumbers';

const FIELDS = {
  reading: { exercises: 'readingExercises', part: 'passage', questions: 'readingQuestions' },
  listening: { exercises: 'listeningExercises', part: 'part', questions: 'listeningQuestions' },
};

// Đưa đề Reading và Listening về cùng một dạng cho trang danh sách đề và trang chọn phần.
export function normalizeTest(test, skill) {
  const fields = FIELDS[skill];
  return {
    id: test.id,
    title: test.title,
    level: test.level,
    imageUrl: test.imageUrl ?? test.image_url,
    exercises: (test[fields.exercises] ?? [])
      .map((exercise) => {
        const questions = exercise[fields.questions] ?? [];
        return {
          id: exercise.id,
          part: exercise[fields.part],
          title: exercise.title,
          topicName: exercise.topicName,
          questionTypes: questions.map((question) => question.questionType),
          questionNumbers: questions
            .flatMap((question) => isNoteQuestion(question) ? getQuestionNumbers(question) : getCoveredNumbers(question, questions))
            .filter((number) => number > 0),
        };
      })
      .sort((a, b) => Number(a.part) - Number(b.part)),
  };
}

// Khoảng cách quanh khung làm bài của Reading và Listening, canh lề như các trang danh sách (tối đa 1400px).
export const EXAM_SPACING = 'p-3 gap-3 md:px-[max(2rem,calc((100%-1400px)/2))] md:py-8 md:gap-6';

// Tỉ lệ thu nhỏ bài đọc và câu hỏi khi làm bài (không áp dụng khi xem lại).
export const EXAM_ZOOM = 0.95;
