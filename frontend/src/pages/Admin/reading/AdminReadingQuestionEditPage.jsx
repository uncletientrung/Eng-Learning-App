import Toast from "../../../components/ui/Toast";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Save, Trash2, Loader2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    updateReadingQuestion, // Nhớ bổ sung hàm này vào file API nhé
    getReadingQuestions,
} from "../../../services/readingAdminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";

const QUESTION_TYPES = [
    { value: "True-False", label: "True / False / Not Given" },
    { value: "Yes-No", label: "Yes / No / Not Given" },
    { value: "Multiple-Choice", label: "Multiple Choice" },
    { value: "Fill-in-Blank", label: "Fill in the Blank" },
];

const fieldClass =
    "mt-2 min-h-10 w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs text-[#1b1d22] outline-none focus:border-[#4f7cf7] disabled:bg-slate-100";
const labelClass = "block text-[11px] font-extrabold text-[#1b1d22]";

function makeOptions(questionType) {
    const values =
        questionType === "True-False"
            ? ["TRUE", "FALSE", "NOT GIVEN"]
            : questionType === "Yes-No"
                ? ["YES", "NO", "NOT GIVEN"]
                : ["", "", "", ""];

    return values.map((optionText, index) => ({
        optionKey: String.fromCharCode(65 + index),
        optionText,
        isCorrect: false,
    }));
}

export default function AdminReadingQuestionEditPage() {
    const { testId, exerciseId, questionId } = useParams();
    const navigate = useNavigate();

    const [question, setQuestion] = useState({
        questionNumber: 1,
        questionText: "",
        questionType: "True-False",
        explanation: "",
    });
    // Khởi tạo rỗng, sẽ được fill data ở useEffect
    const [options, setOptions] = useState([]);
    const [blanks, setBlanks] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const isFillBlank = question.questionType === "Fill-in-Blank";
    const isMultipleChoice = question.questionType === "Multiple-Choice";
    const backUrl = `/admin/reading/${testId}/exercises/${exerciseId}`;

    // --- LOAD DỮ LIỆU CŨ ---
    useEffect(() => {
        let active = true;
        const fetchQuestionData = async () => {
            try {
                // Lấy danh sách để tìm câu hỏi tương ứng (nếu API chưa có getById)
                const result = await getReadingQuestions(exerciseId);
                const list = Array.isArray(result) ? result : result?.items ?? [];
                const existing = list.find(q => String(q.id) === String(questionId));

                if (!existing) {
                    setError("Không tìm thấy câu hỏi này trong hệ thống.");
                    return;
                }

                // Fill thông tin cơ bản
                setQuestion({
                    questionNumber: existing.questionNumber,
                    questionText: existing.questionText,
                    questionType: existing.questionType,
                    explanation: existing.explanation || "",
                });

                // Fill Options (nếu không phải Fill-in-Blank)
                if (existing.questionType !== "Fill-in-Blank") {
                    const exOptions = existing.readingQuestionOptions ?? [];
                    if (exOptions.length > 0) {
                        const sortedOptions = [...exOptions].sort((a, b) => String(a.optionKey).localeCompare(String(b.optionKey)));
                        setOptions(sortedOptions.map(o => ({
                            optionKey: o.optionKey,
                            optionText: o.optionText,
                            isCorrect: o.isCorrect
                        })));
                    } else {
                        setOptions(makeOptions(existing.questionType));
                    }
                }

                // Fill Blanks (nếu là Fill-in-Blank)
                if (existing.questionType === "Fill-in-Blank") {
                    const exBlanks = existing.readingFillBlankAnswers ?? existing.fillinBlanksAnswers ?? existing.readingFillBlankAnswerDtos ?? [];
                    if (exBlanks.length > 0) {
                        const sortedBlanks = [...exBlanks].sort((a, b) => Number(a.blankNumber) - Number(b.blankNumber));
                        setBlanks(sortedBlanks.map(b => ({
                            blankNumber: b.blankNumber,
                            correctAnswer: b.correctAnswer
                        })));
                    } else {
                        setBlanks([{ blankNumber: 1, correctAnswer: "" }]);
                    }
                }
            } catch (err) {
                if (active) setError(err.message || "Không thể tải dữ liệu câu hỏi.");
            } finally {
                if (active) setLoading(false);
            }
        };
        fetchQuestionData();
        return () => { active = false; };
    }, [exerciseId, questionId]);

    // --- HANDLERS (Giống hệt trang Create) ---
    const changeQuestion = (event) => {
        const { name, value } = event.target;
        setQuestion((previous) => ({ ...previous, [name]: value }));
    };

    const changeType = (event) => {
        const questionType = event.target.value;
        setQuestion((previous) => ({ ...previous, questionType }));
        setOptions(makeOptions(questionType));
        setBlanks([{ blankNumber: 1, correctAnswer: "" }]);
    };

    const updateOption = (index, text) => {
        setOptions((previous) => previous.map((item, i) =>
            i === index ? { ...item, optionText: text } : item
        ));
    };

    const markCorrect = (index) => {
        setOptions((previous) => previous.map((item, i) => ({
            ...item,
            isCorrect: isMultipleChoice
                ? (i === index ? !item.isCorrect : item.isCorrect)
                : i === index,
        })));
    };

    const addOption = () => {
        if (options.length >= 8) return;
        setOptions((previous) => [
            ...previous,
            {
                optionKey: String.fromCharCode(65 + previous.length),
                optionText: "",
                isCorrect: false,
            },
        ]);
    };

    const removeOption = (index) => {
        if (options.length <= 2) return;
        setOptions((previous) => previous
            .filter((_, i) => i !== index)
            .map((item, i) => ({ ...item, optionKey: String.fromCharCode(65 + i) }))
        );
    };

    const addBlank = () => {
        if (blanks.length >= 255) return;
        setBlanks((previous) => [
            ...previous,
            { blankNumber: previous.length + 1, correctAnswer: "" },
        ]);
    };

    const removeBlank = (index) => {
        if (blanks.length <= 1) return;
        setBlanks((previous) => previous
            .filter((_, i) => i !== index)
            .map((item, i) => ({ ...item, blankNumber: i + 1 }))
        );
    };

    const updateBlank = (index, value) => {
        setBlanks((previous) => previous.map((item, i) =>
            i === index ? { ...item, correctAnswer: value } : item
        ));
    };

    // --- SUBMIT UPDATE ---
    const handleSubmit = async (event) => {
        event.preventDefault();
        if (saving) return;
        setError("");

        if (!question.questionText.trim() || Number(question.questionNumber) < 1) {
            setError("Bạn cần nhập số câu hợp lệ và nội dung Question.");
            return;
        }

        if (isFillBlank) {
            if (blanks.some((item) => !item.correctAnswer.trim())) {
                setError("Vui lòng nhập đầy đủ đáp án Fill Blank.");
                return;
            }
        } else {
            if (options.some((item) => !item.optionText.trim())) {
                setError("Vui lòng nhập nội dung cho tất cả Option.");
                return;
            }
            if (!options.some((item) => item.isCorrect)) {
                setError("Vui lòng chọn ít nhất một đáp án đúng.");
                return;
            }
        }

        setSaving(true);
        try {
            const payload = {
                questionNumber: Number(question.questionNumber),
                questionText: question.questionText.trim(),
                questionType: question.questionType,
                explanation: question.explanation.trim(),
                readingQuestionOptions: isFillBlank
                    ? []
                    : options.map(option => ({
                        optionKey: option.optionKey,
                        optionText: option.optionText.trim(),
                        isCorrect: option.isCorrect
                    })),
                fillinBlanksAnswers: isFillBlank
                    ? blanks.map(blank => ({
                        blankNumber: Number(blank.blankNumber),
                        correctAnswer: blank.correctAnswer.trim()
                    }))
                    : []
            };

            // Gọi API Update
            await updateReadingQuestion(questionId, payload);

            navigate(backUrl, {
                replace: true,
                state: { notice: "Đã cập nhật Question thành công." },
            });
        } catch (err) {
            setError(err.message || "Không thể lưu thay đổi.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[50vh] w-full flex-col items-center justify-center text-slate-500">
                <Loader2 className="mb-3 h-8 w-8 animate-spin text-[#4f7cf7]" />
                <p className="text-sm font-bold">Đang tải dữ liệu câu hỏi...</p>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-[1440px] rounded-2xl bg-white p-6 shadow-[0_4px_0px_#1a1a1210]">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <AdminPageTitle title={`Chỉnh sửa Question #${question.questionNumber}`} />
                    <p className="mt-1 text-xs text-[#6b7080]">
                        Reading Exercise #{exerciseId} · Cập nhật thông tin và đáp án cho câu hỏi
                    </p>
                </div>
                <Link to={backUrl} className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-[#e4e7ed] px-4 text-xs font-bold text-[#1b1d22] no-underline hover:bg-[#f1f3f7]">
                    <ArrowLeft size={16} /> Hủy & Quay lại
                </Link>
            </div>

            <form onSubmit={handleSubmit}>
                <section className="mb-5 rounded-2xl border border-[#e4e7ed] bg-white p-5">
                    <h3 className="mb-5 text-sm font-black text-[#1b1d22]">Thông tin câu hỏi</h3>
                    <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <label className={labelClass}>
                            Question Number *
                            <input type="number" min="1" name="questionNumber" required
                                   value={question.questionNumber} onChange={changeQuestion} className={fieldClass} />
                        </label>
                        <label className={labelClass}>
                            Question Type *
                            <select name="questionType" value={question.questionType}
                                    onChange={changeType} className={fieldClass}>
                                {QUESTION_TYPES.map((type) => (
                                    <option key={type.value} value={type.value}>{type.label}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <label className={labelClass}>
                        Question Text *
                        <textarea name="questionText" rows={4} required
                                  value={question.questionText} onChange={changeQuestion}
                                  placeholder="Nhập nội dung câu hỏi..."
                                  className={`${fieldClass} p-3 leading-6`} />
                    </label>
                    <label className={`${labelClass} mt-5`}>
                        Explanation
                        <textarea name="explanation" rows={3}
                                  value={question.explanation} onChange={changeQuestion}
                                  placeholder="Giải thích đáp án (tùy chọn)..."
                                  className={`${fieldClass} p-3 leading-6`} />
                    </label>
                </section>

                <section className="mb-5 rounded-2xl border border-[#e4e7ed] bg-white p-5">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="text-sm font-black text-[#1b1d22]">
                                {isFillBlank ? "Fill Blank Answers" : "Question Options"}
                            </h3>
                            <p className="mt-1 text-[11px] text-[#6b7080]">
                                {isFillBlank ? "Nhập đáp án đúng cho từng ô trống." : "Nhập các lựa chọn và đánh dấu đáp án đúng."}
                            </p>
                        </div>
                        {isFillBlank ? (
                            <button type="button" disabled={blanks.length >= 255} onClick={addBlank}
                                    className="inline-flex items-center gap-2 rounded-lg border border-[#4f7cf7] px-3 py-2 text-xs font-bold text-[#4f7cf7] disabled:opacity-50">
                                <Plus size={15} /> Thêm Blank
                            </button>
                        ) : isMultipleChoice ? (
                            <button type="button" disabled={options.length >= 8} onClick={addOption}
                                    className="inline-flex items-center gap-2 rounded-lg border border-[#4f7cf7] px-3 py-2 text-xs font-bold text-[#4f7cf7] disabled:opacity-50">
                                <Plus size={15} /> Thêm Option
                            </button>
                        ) : null}
                    </div>

                    {isFillBlank ? (
                        <div className="space-y-3">
                            {blanks.map((blank, index) => (
                                <div key={blank.blankNumber} className="flex items-end gap-3 rounded-xl border border-[#e4e7ed] p-3">
                                    <label className={`${labelClass} flex-1`}>
                                        Blank {blank.blankNumber} *
                                        <input type="text" required value={blank.correctAnswer}
                                               onChange={(e) => updateBlank(index, e.target.value)}
                                               placeholder="Nhập đáp án đúng..." className={fieldClass} />
                                    </label>
                                    <button type="button" disabled={blanks.length <= 1} onClick={() => removeBlank(index)}
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-500 disabled:opacity-40" aria-label={`Xóa Blank ${blank.blankNumber}`}>
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {options.map((option, index) => (
                                <div key={option.optionKey} className="flex items-center gap-3 rounded-xl border border-[#e4e7ed] p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f1f3f7] text-xs font-black">
                    {option.optionKey}
                  </span>
                                    <input type="text" required value={option.optionText}
                                           disabled={!isMultipleChoice}
                                           onChange={(e) => updateOption(index, e.target.value)}
                                           placeholder={`Nội dung đáp án ${option.optionKey}`}
                                           className="min-h-10 min-w-0 flex-1 rounded-[10px] border border-[#e4e7ed] px-3 text-xs outline-none focus:border-[#4f7cf7] disabled:bg-slate-100" />
                                    <label className="flex shrink-0 items-center gap-2 text-[11px] font-bold text-[#1b1d22]">
                                        <input type={isMultipleChoice ? "checkbox" : "radio"} name="correctOption"
                                               checked={option.isCorrect}
                                               onChange={() => markCorrect(index)} className="h-4 w-4 accent-[#4f7cf7]" />
                                        Đúng
                                    </label>
                                    {isMultipleChoice && (
                                        <button type="button" disabled={options.length <= 2}
                                                onClick={() => removeOption(index)}
                                                className="rounded-lg p-2 text-red-500 disabled:opacity-40" aria-label={`Xóa Option ${option.optionKey}`}>
                                            <Trash2 size={15} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
                {error && (
                    <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"><Toast message={error} type="error" />
                        {error}
                    </div>
                )}
                <div className="flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">
                    <Link to={backUrl} className="inline-flex min-h-10 items-center rounded-[10px] border border-[#e4e7ed] px-5 text-xs font-bold text-[#1b1d22] no-underline hover:bg-[#f1f3f7]">
                        Hủy
                    </Link>
                    <button type="submit" disabled={saving}
                            className="inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-[#4f7cf7] px-5 text-xs font-extrabold text-white hover:bg-[#3d68d8] disabled:opacity-50">
                        <Save size={15} /> {saving ? "Đang lưu..." : "Lưu thay đổi"}
                    </button>
                </div>
            </form>
        </div>
    );
}