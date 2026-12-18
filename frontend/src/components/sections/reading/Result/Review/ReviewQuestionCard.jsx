import { ChevronDown } from "lucide-react";
import { formatReviewAnswer } from "../../reading-test/QuestionReview.jsx";

const STATUS_STYLES = {
    correct: { label: "Đúng", card: "border-emerald-400", header: "bg-emerald-100", number: "bg-emerald-700" },
    wrong: { label: "Sai", card: "border-red-300", header: "bg-red-100", number: "bg-red-600" },
    skipped: { label: "Bỏ trống", card: "border-slate-400", header: "bg-slate-200", number: "bg-slate-600" },
};

const ExplanationItem = ({ explanation }) => (
    <li className="flex gap-2 text-blue-950 text-[15px] font-medium leading-relaxed">
        <span className="shrink-0 text-blue-400" aria-hidden="true">–</span>
        <span className="min-w-0">
      {typeof explanation === "string" ? (
          <span className="whitespace-pre-line">{explanation}</span>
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

// Câu chọn nhiều đáp án: mỗi đáp án một dòng.
const getChoiceLines = (answer, question) => {
    let values = String(answer ?? "").split("\n");
    try {
        const parsed = JSON.parse(answer);
        if (Array.isArray(parsed)) values = parsed;
    } catch { /* đáp án dạng chữ thường */ }
    return values.map((value) => getChoiceLetter(value, question)).join("\n");
};

// Câu đúng thu gọn còn một dòng, câu sai và câu bỏ trống mở sẵn.
const ReviewQuestionCard = ({ question, status }) => {
    const { questionText, correctAnswer } = question;
    const styles = STATUS_STYLES[status];
    const isCorrect = status === "correct";
    const isMultipleChoice = question.questionType?.toLowerCase().includes("multiple");
    const explanation = question.explanation ?? "";
    const userAnswer = formatReviewAnswer(question.userAnswer);
    const blankAnswers = (question.readingFillBlankAnswerDtos ?? [])
        .map((blank) => blank.correctAnswer)
        .filter(Boolean)
        .join(", ");

    return (
        <details open={!isCorrect} className={`group overflow-hidden rounded-2xl border-2 bg-white shadow-md ${styles.card}`}>
            <summary className={`group/summary flex cursor-pointer list-none items-start gap-3 rounded-t-[14px] px-4 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1e3006] group-not-open:rounded-b-[14px] sm:px-5 [&::-webkit-details-marker]:hidden ${styles.header}`}>
                <span className={`inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-full px-2 text-base font-black tabular-nums text-white ${styles.number}`}>
                    {question.questionNumber}
                    <span className="sr-only">: {styles.label}</span>
                </span>
                <span className="line-clamp-1 min-w-0 flex-1 pt-1.5 font-bold text-[#1e3006] group-open:line-clamp-none sm:text-lg sm:leading-7">
                    {questionText}
                </span>
                {question.maxPoints > 1 && (
                    <span className="mt-1.5 shrink-0 rounded-full bg-white px-3 py-1 text-sm font-black tabular-nums text-[#1e3006]">
                        Đúng {question.points}/{question.maxPoints}
                    </span>
                )}
                <span
                    aria-hidden="true"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[#1e3006] shadow-sm transition-colors group-hover/summary:bg-[#1e3006] group-hover/summary:text-white"
                >
                    <ChevronDown size={24} strokeWidth={2.5} className="transition-transform group-open:rotate-180" />
                </span>
            </summary>

            <div className="space-y-4 px-4 py-5 sm:px-5">
                {isCorrect ? (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4">
                        <span className="mb-1 block text-sm font-bold text-emerald-800">Bạn trả lời đúng</span>
                        <span className="whitespace-pre-line break-words text-lg font-bold text-emerald-900">
                            {isMultipleChoice ? getChoiceLines(question.userAnswer, question) : userAnswer}
                        </span>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-xl border border-slate-300 bg-slate-50 p-4">
                            <span className="mb-1 block text-sm font-bold text-slate-600">Câu trả lời của bạn</span>
                            {status === "skipped" ? (
                                <em className="text-slate-600">Không có câu trả lời</em>
                            ) : (
                                <span className="whitespace-pre-line break-words text-lg font-bold text-red-700">
                                    {isMultipleChoice ? getChoiceLines(question.userAnswer, question) : userAnswer}
                                </span>
                            )}
                        </div>
                        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4">
                            <span className="mb-1 block text-sm font-bold text-emerald-800">Đáp án đúng</span>
                            <span className="whitespace-pre-line break-words text-lg font-bold text-emerald-900">
                                {isMultipleChoice ? getChoiceLines(correctAnswer, question) || "—" : blankAnswers || correctAnswer || "—"}
                            </span>
                        </div>
                    </div>
                )}

                {question.script && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
                        <span className="mb-1 block text-sm font-bold text-amber-800">Trong bài nghe</span>
                        <p className="whitespace-pre-line text-[15px] font-medium leading-relaxed text-amber-950">{question.script}</p>
                    </div>
                )}

                {explanation.length > 0 && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                        <span className="mb-1 block text-sm font-bold text-blue-700">Giải thích</span>
                        <ul className="space-y-1.5">
                            <ExplanationItem explanation={explanation} />
                        </ul>
                    </div>
                )}
            </div>
        </details>
    );
};

export default ReviewQuestionCard;
