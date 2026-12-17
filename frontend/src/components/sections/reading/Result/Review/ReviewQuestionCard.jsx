import { IconCircleX, IconCircleCheck } from "./icons.jsx";

/**
 * Question shape:
 * {
 *   id: 1,
 *   prompt: "There are other parrots that share the kākāpō's inability to fly.",
 *   yourAnswer: "TRUE" | "",
 *   correctAnswer: "FALSE",
 *   isCorrect: false,
 *   explanation: [
 *     "FALSE",
 *     "Câu hỏi:",
 *     "“...”",
 *     { bold: "Bước 1: ", text: "xác định keyword" },
 *     "other parrots",
 *   ]
 * }
 */

const ExplanationItem = ({ explanation }) => (
    <li className="flex gap-2 text-blue-900 text-sm font-medium leading-relaxed">
        <span className="shrink-0 text-blue-400" aria-hidden="true">–</span>
        <span className="min-w-0">
      {typeof explanation === "string" ? (
          <span>{explanation}</span>
      ) : (
          <>
              <strong className="font-bold">{explanation.bold}</strong>
              <span>{explanation.text}</span>
          </>
      )}
    </span>
    </li>
);
const getChoiceLetter = (answer, question) => {
    if (!answer) return answer;

    // Chỗ này là mảng đáp án của câu multiple choice trong data của bạn
    // (bạn console.log(question) xem field thật là gì rồi thay tên vào đây)
    const options =
        question.options ||
        question.choices ||
        question.readingMultipleChoiceAnswerDtos ||
        question.listeningMultipleChoiceAnswerDtos ||
        [];

    if (!options.length) return answer;

    const idx = options.findIndex(opt => {
        const text = typeof opt === "string" ? opt : (opt.text ?? opt.content ?? opt.answer ?? opt.optionText ?? opt.value);
        return String(text).trim().toLowerCase() === String(answer).trim().toLowerCase();
    });
    if (idx === -1) return answer;
    const opt = options[idx];
    const letter = typeof opt === "object" ? (opt.key ?? opt.option ?? opt.optionLabel ?? String.fromCharCode(65 + idx)) : String.fromCharCode(65 + idx);
    return `${letter}. ${answer}`;
};
const ReviewQuestionCard = ({ question }) => {
    const { id, questionText, userAnswer, correctAnswer, explanation = [], isCorrect = false } = question;

    return (
        <div
            className={`bg-white rounded-2xl p-6 border-2 shadow-sm ${
                isCorrect ? "border-emerald-100" : "border-red-100"
            }`}
        >
            <div className="flex items-start justify-between mb-4">
                <p className="font-bold text-slate-800 text-lg">
          <span className="inline-flex items-center justify-center bg-slate-100 text-slate-600 px-3 h-7 rounded-full text-sm mr-3 whitespace-nowrap">
            {question.questionNumber}
          </span>
                    {questionText}
                </p>
                {isCorrect ? <IconCircleCheck /> : <IconCircleX />}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
          <span className="text-xs font-bold text-slate-500 uppercase block mb-1">
            Câu Trả Lời Của Bạn
          </span>
                    <span className={`font-medium ${isCorrect ? "text-emerald-700" : "text-red-600"}`}>
            {userAnswer ? (
                question.questionType?.toLowerCase().includes("multiple") ? getChoiceLetter(userAnswer, question) : userAnswer) : (
                <em className="text-slate-400">Không có câu trả lời</em>
            )}
          </span>
                </div>
                <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
          <span className="text-xs font-bold text-emerald-600 uppercase block mb-1">
            Đáp Án Đúng
          </span>
                    <span className="font-bold text-emerald-800">
    {question.questionType === "Fill-in-Blank"
        ? question.readingFillBlankAnswerDtos[0].correctAnswer
        : question.questionType?.toLowerCase().includes("multiple")
            ? getChoiceLetter(correctAnswer, question)
            : correctAnswer}
                    </span>
                </div>
            </div>

            {explanation.length > 0 && (
                <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100">
          <span className="text-xs font-bold text-blue-600 uppercase block mb-1">
            Giải Thích
          </span>
                    <ul className="space-y-1.5">
                            <ExplanationItem explanation={explanation} />

                    </ul>
                </div>
            )}
        </div>
    );
};

export default ReviewQuestionCard;