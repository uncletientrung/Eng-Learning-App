import Toast from "../../../components/ui/Toast";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
    getListeningExercise,
    getListeningQuestions,
    createListeningQuestion,
    updateListeningQuestion
} from "../../../services/listeningAdminApi.js";

import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";

const field =
    "mt-2 min-h-10 w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs outline-none focus:border-[#4f7cf7] disabled:bg-slate-100";

const label =
    "block text-[11px] font-extrabold text-[#1b1d22]";

const addClass =
    "inline-flex items-center gap-2 rounded-lg border border-[#4f7cf7] px-3 py-2 text-xs font-bold text-[#4f7cf7] disabled:opacity-50";

const makeOptions = () =>
    ["A", "B", "C"].map(optionKey => ({
        optionKey,
        optionText: "",
        isCorrect: false
    }));

const QUESTION_TYPES = [
    {
        value: "Multiple-Choice",
        label: "Multiple Choice"
    },
    {
        value: "Note-Completion",
        label: "Note Completion"
    },
    {
        value: "Note-Completion-Part-4",
        label: "Note Completion Part 4"
    }
];

// ================= QUESTION TYPE =================

const normalizeType = type => {
    const key = String(type ?? "")
        .trim()
        .toLowerCase()
        .replace(/[\s_-]+/g, "-");

    if (key === "multiple-choice")
        return "Multiple-Choice";

    if (
        key === "note-completion" ||
        key === "fill-in-blank"
    )
        return "Note-Completion";

    if (
        key === "note-completion-part-4" ||
        key === "note-completion-part4"
    )
        return "Note-Completion-Part-4";

    return "";
};

const isNoteType = type =>
    [
        "Note-Completion",
        "Note-Completion-Part-4"
    ].includes(normalizeType(type));

// ================= NOTE ANSWERS =================

const NOTE_ANSWER_FIELD = "listeningFillBlankAnswers";

const noteAnswers = q => [
    q[NOTE_ANSWER_FIELD],
    q.listeningNoteCompletionAnswers,
    q.noteCompletionAnswers,
    q.listeningNoteCompletionAnswerDtos,
    q.fillinBlanksAnswers
].find(items =>
    Array.isArray(items) && items.length > 0
) ?? [];

// Lấy các số câu đã sử dụng
const occupiedNumbers = q => Array.from(
    {
        length: isNoteType(q.questionType)
            ? Math.max(1, noteAnswers(q).length)
            : 1
    },
    (_, i) => Number(q.questionNumber) + i
);

// ================= COMPONENT =================

export default function AdminListeningQuestionFormPage() {
  const { testId, exerciseId, questionId } = useParams();
  return <AdminListeningQuestionFormPageContent key={JSON.stringify([testId, exerciseId, questionId])} />;
}

function AdminListeningQuestionFormPageContent() {

    const { testId, exerciseId, questionId } = useParams();

    const edit = Boolean(questionId);
    const navigate = useNavigate();

    const backUrl =
        `/admin/listening/${testId}/exercises/${exerciseId}`;

    const [part, setPart] = useState(null);

    const [question, setQuestion] = useState({
        questionNumber: "",
        questionText: "",
        questionType: "",
        explanation: ""
    });

    const [options, setOptions] = useState(makeOptions);

    const [blanks, setBlanks] = useState([
        {
            blankNumber: 1,
            correctAnswer: ""
        }
    ]);

    const [occupied, setOccupied] = useState([]);

    const [loading, setLoading] = useState(true);
    const [ready, setReady] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const isNote = isNoteType(question.questionType);

    const isNotePart4 =
        question.questionType === "Note-Completion-Part-4";

    const questionTypeLabel = QUESTION_TYPES.find(
        t => t.value === question.questionType
    )?.label;

    // ================= LOAD DATA =================

    useEffect(() => {

        let active = true;


        async function load() {

            try {

                const [exercise, result] = await Promise.all([
                    getListeningExercise(testId, exerciseId),
                    getListeningQuestions(exerciseId)
                ]);

                if (!active) return;

                const p = Number(exercise?.part);

                if (![1, 2, 3, 4].includes(p)) {
                    throw new Error("Không xác định được Part.");
                }

                const list = Array.isArray(result)
                    ? result
                    : result?.items ?? [];

                const existing = edit
                    ? list.find(
                        q => String(q.id) === String(questionId)
                    )
                    : null;

                if (edit && !existing) {
                    throw new Error("Không tìm thấy câu hỏi.");
                }

                const type = existing
                    ? normalizeType(existing.questionType)
                    : "";

                // Loại bỏ câu hỏi đang chỉnh sửa
                const used = list
                    .filter(
                        q => String(q.id) !== String(questionId)
                    )
                    .flatMap(occupiedNumbers);

                setPart(p);
                setOccupied(used);

                // Không tự động gán Question Number theo Part
                setQuestion({
                    questionNumber:
                        existing?.questionNumber ?? "",

                    questionText:
                        existing?.questionText ?? "",

                    questionType: type,

                    explanation:
                        existing?.explanation ?? ""
                });

                // Load Multiple Choice Options
                const oldOptions =
                    existing?.listeningQuestionOptions ?? [];

                setOptions(
                    oldOptions.length
                        ? [...oldOptions]
                            .sort((a, b) =>
                                String(a.optionKey)
                                    .localeCompare(String(b.optionKey))
                            )
                            .map(o => ({
                                optionKey: o.optionKey,
                                optionText: o.optionText ?? "",
                                isCorrect: Boolean(o.isCorrect)
                            }))
                        : makeOptions()
                );

                // Load Note Completion Answers
                const oldBlanks = existing
                    ? noteAnswers(existing)
                    : [];

                setBlanks(
                    oldBlanks.length
                        ? [...oldBlanks]
                            .sort((a, b) =>
                                Number(a.blankNumber) -
                                Number(b.blankNumber)
                            )
                            .map(b => ({
                                blankNumber: b.blankNumber,
                                correctAnswer: b.correctAnswer ?? ""
                            }))
                        : [
                            {
                                blankNumber: 1,
                                correctAnswer: ""
                            }
                        ]
                );

                setReady(true);

            } catch (err) {

                if (active) {
                    setError(err.message);
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        }

        load();

        return () => {
            active = false;
        };

    }, [testId, exerciseId, questionId, edit]);

    // ================= HANDLE CHANGE =================

    const change = ({ target: { name, value } }) => {

        setQuestion(prev => ({
            ...prev,
            [name]: value
        }));

        setError("");
    };

    // ================= OPTION =================

    const patchOption = (i, patch) => {

        setOptions(prev =>
            prev.map((o, index) =>
                index === i
                    ? { ...o, ...patch }
                    : o
            )
        );
    };

    const addOption = () => {

        setOptions(prev => [
            ...prev,
            {
                optionKey: String.fromCharCode(65 + prev.length),
                optionText: "",
                isCorrect: false
            }
        ]);
    };

    const removeOption = (i) => {

        setOptions(prev =>
            prev
                .filter((_, j) => j !== i)
                .map((x, j) => ({
                    ...x,
                    optionKey: String.fromCharCode(65 + j)
                }))
        );
    };

    // ================= NOTE COMPLETION =================

    const patchBlank = (i, value) => {

        setBlanks(prev =>
            prev.map((b, index) =>
                index === i
                    ? {
                        ...b,
                        correctAnswer: value
                    }
                    : b
            )
        );
    };

    // Không giới hạn số lượng Blank theo Part
    const addBlank = () => {

        setBlanks(prev => [
            ...prev,
            {
                blankNumber: prev.length + 1,
                correctAnswer: ""
            }
        ]);
    };

    const removeBlank = (i) => {

        setBlanks(prev =>
            prev
                .filter((_, j) => j !== i)
                .map((x, j) => ({
                    ...x,
                    blankNumber: j + 1
                }))
        );
    };

    // ================= SUBMIT =================

    const submit = async (e) => {

        e.preventDefault();

        if (!ready || saving) return;

        setError("");

        // Kiểm tra dạng câu hỏi
        if (
            !QUESTION_TYPES.some(
                t => t.value === question.questionType
            )
        ) {
            setError("Vui lòng chọn dạng câu hỏi.");
            return;
        }

        const n = Number(question.questionNumber);

        const count = isNote
            ? blanks.length
            : 1;

        // Question Number chỉ cần là số nguyên dương
        // Không giới hạn theo Part
        if (
            !Number.isSafeInteger(n) ||
            n < 1 ||
            !Number.isSafeInteger(n + count - 1) ||
            !question.questionText.trim()
        ) {
            setError(
                "Nhập nội dung và số câu là số nguyên dương."
            );
            return;
        }

        // Kiểm tra trùng số câu trong cùng Exercise
        const numbers = Array.from(
            { length: count },
            (_, i) => n + i
        );

        if (numbers.some(k => occupied.includes(k))) {
            setError("Số câu bị trùng với câu hỏi đã có.");
            return;
        }

        // ================= VALIDATE NOTE COMPLETION =================

        if (isNote) {

            if (
                blanks.some(
                    b => !b.correctAnswer.trim()
                )
            ) {
                setError(
                    "Nhập đầy đủ đáp án Note Completion."
                );
                return;
            }

            const markers = [
                ...question.questionText.matchAll(/\[(\d+)\]/g)
            ]
                .map(m => Number(m[1]))
                .sort((a, b) => a - b);

            if (
                markers.length !== blanks.length ||
                markers.some((v, i) => v !== i + 1)
            ) {
                setError(
                    "Trong nội dung note, mỗi ô trống phải xuất hiện đúng một lần dưới dạng [1], [2], ... tương ứng với danh sách đáp án."
                );
                return;
            }

        } else {

            // ================= VALIDATE MULTIPLE CHOICE =================

            if (
                options.length < 2 ||
                options.some(o => !o.optionText.trim()) ||
                !options.some(o => o.isCorrect)
            ) {
                setError(
                    "Nhập đầy đủ lựa chọn và chọn ít nhất một đáp án đúng."
                );
                return;
            }
        }

        // ================= PAYLOAD =================

        const payload = {

            questionNumber: n,

            questionText:
                question.questionText.trim(),

            questionType:
            question.questionType,

            explanation:
                question.explanation.trim(),

            listeningQuestionOptions: isNote
                ? []
                : options.map(o => ({
                    ...o,
                    optionText: o.optionText.trim()
                })),

            [NOTE_ANSWER_FIELD]: isNote
                ? blanks.map((b, i) => ({
                    blankNumber: i + 1,
                    correctAnswer: b.correctAnswer.trim()
                }))
                : []
        };

        setSaving(true);

        try {

            if (edit) {

                await updateListeningQuestion(
                    exerciseId,
                    questionId,
                    payload
                );

            } else {
                console.log(payload)
                await createListeningQuestion(
                    exerciseId,
                    payload
                );

            }

            navigate(backUrl, {
                replace: true,
                state: {
                    notice: edit
                        ? "Đã cập nhật câu hỏi."
                        : "Đã tạo câu hỏi và đáp án."
                }
            });

        } catch (err) {

            setError(
                err.message || "Không thể lưu câu hỏi."
            );

        } finally {

            setSaving(false);

        }
    };

    // ================= RENDER =================

    return (

        <div className="mx-auto w-full max-w-[1440px] rounded-2xl bg-white p-6 shadow-[0_4px_0px_#1a1a1210]">

            {/* HEADER */}

            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">

                <div>

                    <AdminPageTitle
                        title={
                            edit
                                ? "Chỉnh sửa Listening Question"
                                : "Tạo Listening Question"
                        }
                    />

                    <p className="mt-1 text-xs text-[#6b7080]">

                        {part
                            ? `Part ${part}`
                            : `Listening Exercise #${exerciseId}`}

                    </p>

                </div>

                <Link
                    to={backUrl}
                    className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-[#e4e7ed] px-4 text-xs font-bold hover:bg-slate-50"
                >

                    <ArrowLeft size={16} />
                    Danh sách Question

                </Link>

            </div>

            {/* LOADING */}

            {loading && (

                <p className="p-6 text-center text-xs text-slate-500">

                    Đang tải câu hỏi...

                </p>

            )}

            {/* FORM */}

            {ready && (

                <form onSubmit={submit}>

                    <fieldset disabled={saving}>

                        {/* QUESTION INFORMATION */}

                        <section className="mb-5 rounded-2xl border border-[#e4e7ed] p-5">

                            <h3 className="mb-5 text-sm font-black">

                                Thông tin câu hỏi

                            </h3>

                            <div className="mb-5 grid gap-4 md:grid-cols-2">

                                {/* QUESTION NUMBER */}

                                <label className={label}>

                                    {isNote
                                        ? "Số câu bắt đầu *"
                                        : "Question Number *"}

                                    <input
                                        name="questionNumber"
                                        type="number"
                                        min={1}
                                        step={1}
                                        required
                                        value={question.questionNumber}
                                        onChange={change}
                                        placeholder="Nhập số câu"
                                        className={field}
                                    />

                                </label>

                                {/* QUESTION TYPE */}

                                <label className={label}>

                                    Question Type *

                                    <select
                                        name="questionType"
                                        value={question.questionType}
                                        onChange={change}
                                        required
                                        className={field}
                                    >

                                        <option value="">

                                            Chọn dạng câu hỏi

                                        </option>

                                        {QUESTION_TYPES.map(type => (

                                            <option
                                                key={type.value}
                                                value={type.value}
                                            >

                                                {type.label}

                                            </option>

                                        ))}

                                    </select>

                                </label>

                            </div>

                            {/* QUESTION TEXT */}

                            <label className={label}>

                                {isNote
                                    ? `Nội dung ${questionTypeLabel} *`
                                    : "Question Text *"}

                                <textarea
                                    name="questionText"
                                    rows={
                                        isNotePart4
                                            ? 12
                                            : isNote
                                                ? 7
                                                : 4
                                    }
                                    required
                                    value={question.questionText}
                                    onChange={change}
                                    placeholder={
                                        isNotePart4
                                            ? "Environmental changes\n\nMain causes\n- Increased use of [1]\n- Loss of natural [2]\n\nPossible solutions\n- Improve public [3]"
                                            : isNote
                                                ? "Example: The lecture begins at [1].\nStudents should bring [2]."
                                                : "Nhập nội dung câu hỏi..."
                                    }
                                    className={`${field} p-3 leading-6`}
                                />

                            </label>

                            {isNote && (

                                <p className="mt-2 text-xs text-slate-500">

                                    Dùng [1], [2], ... để đánh dấu
                                    các ô trống theo thứ tự đáp án.
                                    Số câu thực tế được tính từ số câu bắt đầu.

                                </p>

                            )}

                            {/* EXPLANATION */}

                            <label className={`${label} mt-5`}>

                                Explanation

                                <textarea
                                    name="explanation"
                                    rows={3}
                                    value={question.explanation}
                                    onChange={change}
                                    className={`${field} p-3 leading-6`}
                                    placeholder="Giải thích đáp án (tùy chọn)..."
                                />

                            </label>

                        </section>

                        {/* ANSWERS */}

                        {question.questionType && (

                            <section className="mb-5 rounded-2xl border border-[#e4e7ed] p-5">

                                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                                    <div>

                                        <h3 className="text-sm font-black">

                                            {isNote
                                                ? `${questionTypeLabel} Answers`
                                                : "Question Options"}

                                        </h3>

                                        <p className="mt-1 text-[11px] text-[#6b7080]">

                                            {isNote
                                                ? "Nhập đáp án đúng cho từng ô trống."
                                                : "Nhập các lựa chọn và đánh dấu đáp án đúng."}

                                        </p>

                                    </div>

                                    {/* ADD BUTTON */}

                                    {isNote ? (

                                        <button
                                            type="button"
                                            onClick={addBlank}
                                            className={addClass}
                                        >

                                            <Plus size={15} />
                                            Thêm Blank

                                        </button>

                                    ) : (

                                        <button
                                            type="button"
                                            disabled={options.length >= 8}
                                            onClick={addOption}
                                            className={addClass}
                                        >

                                            <Plus size={15} />
                                            Thêm Option

                                        </button>

                                    )}

                                </div>

                                <div className="space-y-3">

                                    {/* NOTE COMPLETION */}

                                    {isNote ? (

                                        blanks.map((b, i) => (

                                            <div
                                                key={i}
                                                className="flex items-end gap-3 rounded-xl border border-[#e4e7ed] p-3"
                                            >

                                                <label className={`${label} flex-1`}>

                                                    {
                                                        question.questionNumber !== "" &&
                                                        Number(question.questionNumber) >= 1

                                                            ? `Câu ${Number(question.questionNumber) + i} · `

                                                            : ""
                                                    }

                                                    Blank [{i + 1}] *

                                                    <input
                                                        required
                                                        value={b.correctAnswer}
                                                        onChange={e =>
                                                            patchBlank(
                                                                i,
                                                                e.target.value
                                                            )
                                                        }
                                                        className={field}
                                                        placeholder="Nhập đáp án đúng..."
                                                    />

                                                </label>

                                                <button
                                                    type="button"
                                                    aria-label={`Xóa blank ${i + 1}`}
                                                    disabled={blanks.length <= 1}
                                                    onClick={() => removeBlank(i)}
                                                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-200 text-red-500 disabled:opacity-40"
                                                >

                                                    <Trash2 size={15} />

                                                </button>

                                            </div>

                                        ))

                                    ) : (

                                        /* MULTIPLE CHOICE */

                                        options.map((o, i) => (

                                            <div
                                                key={o.optionKey}
                                                className="flex items-center gap-3 rounded-xl border border-[#e4e7ed] p-3"
                                            >

                                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f1f3f7] text-xs font-black">

                                                    {o.optionKey}

                                                </span>

                                                <input
                                                    required
                                                    value={o.optionText}
                                                    onChange={e =>
                                                        patchOption(i, {
                                                            optionText: e.target.value
                                                        })
                                                    }
                                                    placeholder={`Nội dung đáp án ${o.optionKey}`}
                                                    className="min-h-10 min-w-0 flex-1 rounded-[10px] border border-[#e4e7ed] px-3 text-xs outline-none focus:border-[#4f7cf7]"
                                                />

                                                <label className="flex shrink-0 items-center gap-2 text-[11px] font-bold">

                                                    <input
                                                        type="checkbox"
                                                        checked={o.isCorrect}
                                                        onChange={e =>
                                                            patchOption(i, {
                                                                isCorrect: e.target.checked
                                                            })
                                                        }
                                                        className="h-4 w-4 accent-[#4f7cf7]"
                                                    />

                                                    Đúng

                                                </label>

                                                <button
                                                    type="button"
                                                    aria-label={`Xóa option ${o.optionKey}`}
                                                    disabled={options.length <= 2}
                                                    onClick={() => removeOption(i)}
                                                    className="rounded-lg p-2 text-red-500 disabled:opacity-40"
                                                >

                                                    <Trash2 size={15} />

                                                </button>

                                            </div>

                                        ))

                                    )}

                                </div>

                            </section>

                        )}

                    </fieldset>

                    {/* ERROR */}

                    {error && (

                        <p
                            role="alert"
                            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                        ><Toast message={error} type="error" />

                            {error}

                        </p>

                    )}

                    {/* ACTIONS */}

                    <div className="flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">

                        <Link
                            to={backUrl}
                            className="inline-flex min-h-10 items-center rounded-[10px] border border-[#e4e7ed] px-5 text-xs font-bold hover:bg-slate-50"
                        >

                            Hủy

                        </Link>

                        <button
                            type="submit"
                            disabled={
                                saving ||
                                !ready ||
                                !question.questionType
                            }
                            className="inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-[#4f7cf7] px-5 text-xs font-extrabold text-white hover:bg-[#3d68d8] disabled:opacity-50"
                        >

                            <Save size={15} />

                            {saving
                                ? "Đang lưu..."
                                : edit
                                    ? "Lưu thay đổi"
                                    : "Lưu Question và đáp án"}

                        </button>

                    </div>

                </form>

            )}

            {!ready && error && (

                <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                ><Toast message={error} type="error" />

                    {error}

                </p>

            )}

        </div>

    );
}