import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    updateReadingQuestion,
    getReadingQuestions,
} from "../../../services/readingAdminApi";
import ReadingBreadcrumb from "./ReadingBreadcrumb.jsx";
import { useEnsureReadingTest } from "./readingStore.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { pageHeaderClass } from "../../../components/admin/adminUtils";

const QUESTION_TYPES = [
    { value: "True-False", label: "True / False / Not Given" },
    { value: "Yes-No", label: "Yes / No / Not Given" },
    { value: "Multiple-Choice", label: "Multiple Choice" },
    { value: "Fill-in-Blank", label: "Fill in the Blank" },
];

const fieldClass =
    "admin-field mt-2";
const labelClass = "block text-[14px] font-extrabold text-[#1b1d22]";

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
    useEnsureReadingTest(testId);
    const [existingNumber, setExistingNumber] = useState("");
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
    const [refreshVersion, setRefreshVersion] = useState(0);
    const markDirty = useUnsavedForm();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const isFillBlank = question.questionType === "Fill-in-Blank";
    const isMultipleChoice = question.questionType === "Multiple-Choice";
    const backUrl = listUrl(`/admin/reading/${testId}/exercises/${exerciseId}`);

    // --- LOAD DỮ LIỆU CŨ ---
    useEffect(() => {
        let active = true;
        const fetchQuestionData = async () => {
            try {
                // Lấy danh sách để tìm câu hỏi tương ứng (nếu API chưa có getById)
                const result = await getReadingQuestions(exerciseId);
                if (!active) return;
                const list = Array.isArray(result) ? result : result?.items ?? [];
                const existing = list.find(q => String(q.id) === String(questionId));

                if (!existing) {
                    throw new Error("Không tìm thấy câu hỏi này.");
                }

                // Fill thông tin cơ bản
                setExistingNumber(existing.questionNumber);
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
                    const exBlanks =
                        existing.readingFillBlankAnswers ??
                        existing.fillinBlanksAnswers ??
                        existing.readingFillBlankAnswerDtos ??
                        [];

                    setBlanks({
                        blankNumber: 1,
                        correctAnswer: exBlanks[0]?.correctAnswer ?? ""
                    });
                }
            } catch (err) {
                if (active) setError(err.message || "Không thể tải dữ liệu câu hỏi.");
            } finally {
                if (active) setLoading(false);
            }
        };
        fetchQuestionData();
        return () => { active = false; };
    }, [exerciseId, questionId, refreshVersion]);

    // --- HANDLERS (Giống hệt trang Create) ---
    const changeQuestion = (event) => {
        const { name, value } = event.target;
        setQuestion((previous) => ({ ...previous, [name]: value }));
    };

    const changeType = (event) => {
        const questionType = event.target.value;
        setQuestion((previous) => ({ ...previous, questionType }));
        setOptions(makeOptions(questionType));
        setBlanks({blankNumber: 1, correctAnswer: ""});    };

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
        markDirty();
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
        markDirty();
        setOptions((previous) => previous
            .filter((_, i) => i !== index)
            .map((item, i) => ({ ...item, optionKey: String.fromCharCode(65 + i) }))
        );
    };
    const updateBlank = (value) => {
        setBlanks(previous => ({
            ...previous,
            correctAnswer: value
        }));
    };

    // --- SUBMIT UPDATE ---
    const handleSubmit = async (event) => {
        event.preventDefault();
        if (saving) return;
        setError("");

        if (!question.questionText.trim() || Number(question.questionNumber) < 1) {
            setError("Bạn cần nhập số câu hợp lệ và nội dung câu hỏi.");
            return;
        }

        if (isFillBlank) {
            if (!blanks.correctAnswer.trim()) {
                setError("Vui lòng nhập đáp án đúng cho ô trống.");
                return;
            }
        } else {
            if (options.some((item) => !item.optionText.trim())) {
                setError("Vui lòng nhập nội dung cho tất cả lựa chọn.");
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
                    ? [{
                        blankNumber: 1,
                        correctAnswer: blanks.correctAnswer.trim()
                    }]
                    : []
            };

            // Gọi API Update
            await updateReadingQuestion(exerciseId,questionId, payload);

            navigate(backUrl, {
                replace: true,
                state: { notice: "Đã cập nhật câu hỏi thành công." },
            });
        } catch (err) {
            setError(err.message || "Không thể lưu thay đổi.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div>
            <ReadingBreadcrumb testId={testId} exerciseId={exerciseId} current={existingNumber ? `Câu ${existingNumber}` : "…"} />
            <div className={pageHeaderClass}>
                <div>
                    <AdminPageTitle title="Chỉnh sửa câu hỏi" />
                </div>
                <Link to={backUrl} className="admin-button">
                    <ArrowLeft size={16} /> Danh sách câu hỏi
                </Link>
            </div>

            {loading ? (
                <div className="admin-list-empty admin-detail-card" role="status">Đang tải dữ liệu câu hỏi...</div>
            ) : !existingNumber ? (
                <AdminErrorBox message={error} onRetry={() => { setLoading(true); setError(""); setRefreshVersion((version) => version + 1); }} />
            ) : (
            <form onSubmit={handleSubmit} onInput={markDirty}>
                <section className="admin-detail-card mb-5">
                    <h3 className="mb-5 text-base font-black text-[#1b1d22]">Thông tin câu hỏi</h3>
                    <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <label className={labelClass}>
                            Số thứ tự câu *
                            <input type="number" min="1" name="questionNumber" required
                                   value={question.questionNumber} onChange={changeQuestion} className={fieldClass} />
                        </label>
                        <label className={labelClass}>
                            Dạng câu hỏi *
                            <select name="questionType" value={question.questionType}
                                    onChange={changeType} className={fieldClass}>
                                {QUESTION_TYPES.map((type) => (
                                    <option key={type.value} value={type.value}>{type.label}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <label className={labelClass}>
                        Nội dung câu hỏi *
                        <textarea name="questionText" rows={4} required
                                  value={question.questionText} onChange={changeQuestion}
                                  placeholder="Nhập nội dung câu hỏi..."
                                  className={`${fieldClass} p-3 leading-6`} />
                    </label>
                    <p className="mt-2 text-[14px] text-(--am-muted)">Thêm ## ở đầu dòng để in đậm dòng đó thành tiêu đề.</p>
                    <label className={`${labelClass} mt-5`}>
                        Giải thích
                        <textarea name="explanation" rows={3}
                                  value={question.explanation} onChange={changeQuestion}
                                  placeholder="Giải thích đáp án (không bắt buộc)..."
                                  className={`${fieldClass} p-3 leading-6`} />
                    </label>
                </section>

                <section className="admin-detail-card mb-5">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="text-base font-black text-[#1b1d22]">
                                {isFillBlank ? "Đáp án ô trống" : "Các lựa chọn"}
                            </h3>
                            <p className="mt-1 text-[14px] text-[#6b7080]">
                                {isFillBlank ? "Nhập đáp án đúng cho ô trống." : "Nhập các lựa chọn và đánh dấu đáp án đúng."}
                            </p>
                        </div>
                        { isMultipleChoice ? (
                            <button type="button" disabled={options.length >= 8} onClick={addOption}
                                    className="admin-button">
                                <Plus size={15} /> Thêm lựa chọn
                            </button>
                        ) : null}
                    </div>

                    {isFillBlank ? (
                        <div className="space-y-3">
                            <div className="flex items-end gap-3 rounded-xl border border-[#e4e7ed] p-3">
                                <label className={`${labelClass} flex-1`}>
                                    Đáp án đúng *

                                    <input
                                        type="text"
                                        required
                                        value={blanks.correctAnswer}
                                        onChange={e => updateBlank(e.target.value)}
                                        placeholder="Nhập đáp án đúng..."
                                        className={fieldClass}
                                    />
                                </label>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {options.map((option, index) => (
                                <div key={option.optionKey} className="flex items-center gap-3 rounded-xl border border-[#e4e7ed] p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f1f3f7] text-[15px] font-black">
                    {option.optionKey}
                  </span>
                                    <input type="text" required value={option.optionText} aria-label={`Nội dung đáp án ${option.optionKey}`}
                                           disabled={!isMultipleChoice}
                                           onChange={(e) => updateOption(index, e.target.value)}
                                           placeholder={`Nội dung đáp án ${option.optionKey}`}
                                           className="admin-field min-w-0 flex-1" />
                                    <label className="flex shrink-0 items-center gap-2 text-[14px] font-bold text-[#1b1d22]">
                                        <input type={isMultipleChoice ? "checkbox" : "radio"} name="correctOption"
                                               checked={option.isCorrect}
                                               onChange={() => markCorrect(index)} className="h-4 w-4 accent-[#4f7cf7]" />
                                        Đúng
                                    </label>
                                    {isMultipleChoice && (
                                        <button type="button" disabled={options.length <= 2}
                                                onClick={() => removeOption(index)}
                                                className="admin-button is-small is-icon is-danger" aria-label={`Xóa lựa chọn ${option.optionKey}`}>
                                            <Trash2 size={15} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
                <AdminErrorBox message={error} />
                <div className="flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">
                    <Link to={backUrl} className="admin-button">
                        Hủy
                    </Link>
                    <button type="submit" disabled={saving}
                            className="admin-button is-primary">
                        <Save size={15} /> {saving ? "Đang lưu..." : "Lưu thay đổi"}
                    </button>
                </div>
            </form>
            )}
        </div>
    );
}
