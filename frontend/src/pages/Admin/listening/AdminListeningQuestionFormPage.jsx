import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
    getListeningExercise,
    getListeningQuestions,
    createListeningQuestion,
    updateListeningQuestion
} from "../../../services/listeningAdminApi.js";

import ListeningBreadcrumb from "./ListeningBreadcrumb.jsx";
import { useEnsureListeningTest } from "./listeningStore.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { pageHeaderClass } from "../../../components/admin/adminUtils";

const field =
    "admin-field mt-2";

const label =
    "block text-[14px] font-extrabold text-[#1b1d22]";

const addClass =
    "admin-button";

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

    return "";
};

const isNoteType = type => normalizeType(type) === "Note-Completion";

// ================= NOTE ANSWERS =================

const NOTE_ANSWER_FIELD = "listeningFillBlankAnswers";

const noteAnswers = q => [
    q[NOTE_ANSWER_FIELD],
    q.listeningFillBlankAnswerDtos,
    q.listeningNoteCompletionAnswers,
    q.noteCompletionAnswers,
    q.listeningNoteCompletionAnswerDtos,
    q.fillinBlanksAnswers
].find(items =>
    Array.isArray(items) && items.length > 0
) ?? [];


// ================= COMPONENT =================

export default function AdminListeningQuestionFormPage() {
  const { testId, exerciseId, questionId } = useParams();
  return <AdminListeningQuestionFormPageContent key={JSON.stringify([testId, exerciseId, questionId])} />;
}

function AdminListeningQuestionFormPageContent() {

    const { testId, exerciseId, questionId } = useParams();

    useEnsureListeningTest(testId);

    const edit = Boolean(questionId);
    const navigate = useNavigate();

    const backUrl = listUrl(`/admin/listening/${testId}/exercises/${exerciseId}`);

    const [question, setQuestion] = useState({
        questionNumber: "",
        questionText: "",
        questionType: "",
        explanation: "",
        script:""
    });

    const [options, setOptions] = useState(makeOptions);

    const [blanks, setBlanks] = useState({
        blankNumber: 1,
        correctAnswer: ""
    });


    const [existingNumber, setExistingNumber] = useState("");
    const [loading, setLoading] = useState(true);
    const [ready, setReady] = useState(false);
    const [refreshVersion, setRefreshVersion] = useState(0);
    const markDirty = useUnsavedForm();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const isNote = isNoteType(question.questionType);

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

                // Không tự động gán Question Number theo Part
                setQuestion({
                    questionNumber:
                        existing?.questionNumber ?? "",

                    questionText:
                        existing?.questionText ?? "",

                    questionType: type,

                    explanation:
                        existing?.explanation ?? "",
                    script:
                    existing?.script ?? ""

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

                if (oldBlanks.length > 1) {
                    throw new Error(
                        "Câu hỏi cũ chứa nhiều Blank, cần tách thành từng câu."
                    );
                }

                setBlanks({
                    blankNumber: 1,
                    correctAnswer: oldBlanks[0]?.correctAnswer ?? ""
                });

                setExistingNumber(existing?.questionNumber ?? "");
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

    }, [testId, exerciseId, questionId, edit, refreshVersion]);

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
        markDirty();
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
        markDirty();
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

    const patchBlank = (value) => {
        setBlanks(prev => ({
            ...prev,
            correctAnswer: value
        }));
    };

    // Không giới hạn số lượng Blank theo Part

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



        // Question Number chỉ cần là số nguyên dương
        // Không giới hạn theo Part
        if (
            !Number.isSafeInteger(n) ||
            n < 1 ||
            !question.questionText.trim()
        ) {
            setError(
                "Nhập nội dung và số câu là số nguyên dương."
            );
            return;
        }


        // ================= VALIDATE NOTE COMPLETION =================

        if (isNote) {
            if (!blanks.correctAnswer.trim()) {
                setError("Vui lòng nhập đáp án Note Completion.");
                return;
            }

            const markers = [...question.questionText.matchAll(/\[(\d+)\]/g)]

            if (markers.length !== 1 || markers[0][1] !== "1")
            {
                setError("Mỗi câu Note Completion phải chứa đúng một ô trống [1].");
                return;
            }

        } else {
            // ================= VALIDATE MULTIPLE CHOICE =================
            if (options.length < 2 || options.some(o => !o.optionText.trim()) || !options.some(o => o.isCorrect)) {
                setError("Nhập đầy đủ lựa chọn và chọn ít nhất một đáp án đúng.");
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
            Script:
            question.script,
            explanation:
                question.explanation.trim(),

            listeningQuestionOptions: isNote
                ? []
                : options.map(o => ({
                    ...o,
                    optionText: o.optionText.trim()
                })),

            [NOTE_ANSWER_FIELD]: isNote
                ? [{
                    blankNumber: 1,
                    correctAnswer: blanks.correctAnswer.trim()
                }]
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

        <div>

            {/* HEADER */}

            <ListeningBreadcrumb
                testId={testId}
                exerciseId={exerciseId}
                current={edit ? (ready ? `Câu ${existingNumber}` : "…") : "Thêm câu hỏi"}
            />

            <div className={pageHeaderClass}>

                <div>

                    <AdminPageTitle
                        title={
                            edit
                                ? "Chỉnh sửa câu hỏi"
                                : "Thêm câu hỏi"
                        }
                    />

                </div>

                <Link
                    to={backUrl}
                    className="admin-button"
                >

                    <ArrowLeft size={16} />
                    Danh sách câu hỏi

                </Link>

            </div>

            {/* LOADING */}

            {loading && (
                <p className="admin-list-empty admin-detail-card" role="status">Đang tải câu hỏi...</p>

            )}

            {/* FORM */}

            {ready && (

                <form onSubmit={submit} onInput={markDirty}>

                    <fieldset disabled={saving}>

                        {/* QUESTION INFORMATION */}

                        <section className="admin-detail-card mb-5">

                            <h3 className="mb-5 text-base font-black">

                                Thông tin câu hỏi

                            </h3>

                            <div className="mb-5 grid gap-4 md:grid-cols-2">

                                {/* QUESTION NUMBER */}

                                <label className={label}>
                                    Số thứ tự câu *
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
                                    Dạng câu hỏi *
                                    <select
                                        name="questionType"
                                        value={question.questionType}
                                        onChange={change}
                                        required
                                        className={field}>
                                        <option value="">
                                            Chọn dạng câu hỏi
                                        </option>
                                        {QUESTION_TYPES.map(type => (
                                            <option key={type.value} value={type.value}>{type.label}</option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                            {/* QUESTION TEXT */}
                            <label className={label}>
                                {isNote
                                    ? "Nội dung câu hỏi có ô trống *"
                                    : "Nội dung câu hỏi *"}

                                <textarea
                                    name="questionText"
                                    rows={4}
                                    required
                                    value={question.questionText}
                                    onChange={change}
                                    placeholder={isNote ? "Ví dụ: The lecture begins at [1]." : "Nhập nội dung câu hỏi..."}
                                    className={`${field} p-3 leading-6`}
                                />
                            </label>
                            <p className="mt-2 text-[14px] text-(--am-muted)">Thêm ## ở đầu dòng để in đậm dòng đó thành tiêu đề.</p>

                            {isNote && (
                                <p className="mt-2 text-[15px] text-slate-500">
                                    Dùng [1] để đánh dấu vị trí ô trống trong câu hỏi.
                                </p>
                            )}
                            {/* SCRIPT */}

                            <label className={`${label} mt-5`}>
                                Đoạn lời thoại

                                <textarea
                                    name="script"
                                    rows={5}
                                    value={question.script}
                                    onChange={change}
                                    className={`${field} p-3 leading-6`}
                                    placeholder="Nhập đoạn lời thoại tương ứng với câu hỏi..."
                                />
                            </label>
                            {/* EXPLANATION */}

                            <label className={`${label} mt-5`}>

                                Giải thích

                                <textarea
                                    name="explanation"
                                    rows={3}
                                    value={question.explanation}
                                    onChange={change}
                                    className={`${field} p-3 leading-6`}
                                    placeholder="Giải thích đáp án (không bắt buộc)..."
                                />

                            </label>

                        </section>

                        {/* ANSWERS */}

                        {question.questionType && (

                            <section className="admin-detail-card mb-5">

                                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                                    <div>

                                        <h3 className="text-base font-black">

                                            {isNote
                                                ? "Đáp án ô trống"
                                                : "Các lựa chọn"}

                                        </h3>

                                        <p className="mt-1 text-[14px] text-[#6b7080]">

                                            {isNote
                                                ? "Nhập đáp án đúng cho ô trống."
                                                : "Nhập các lựa chọn và đánh dấu đáp án đúng."}

                                        </p>

                                    </div>

                                    {/* ADD BUTTON */}
                                    {!isNote && (
                                        <button
                                            type="button"
                                            disabled={options.length >= 8}
                                            onClick={addOption}
                                            className={addClass}
                                        >
                                            <Plus size={15} />
                                            Thêm lựa chọn
                                        </button>
                                    )}

                                </div>

                                <div className="space-y-3">
                                    {/* NOTE COMPLETION */}
                                    {isNote ? (
                                        <div className="flex items-end gap-3 rounded-xl border border-[#e4e7ed] p-3">
                                            <label className={`${label} flex-1`}>
                                                Đáp án đúng *

                                                <input
                                                    required
                                                    value={blanks.correctAnswer}
                                                    onChange={e => patchBlank(e.target.value)}
                                                    className={field}
                                                    placeholder="Nhập đáp án đúng..."
                                                />
                                            </label>
                                        </div>
                                    ) :  (
                                        /* MULTIPLE CHOICE */
                                        options.map((o, i) => (

                                            <div
                                                key={o.optionKey}
                                                className="flex items-center gap-3 rounded-xl border border-[#e4e7ed] p-3"
                                            >

                                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f1f3f7] text-[15px] font-black">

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
                                                    aria-label={`Nội dung đáp án ${o.optionKey}`}
                                                    placeholder={`Nội dung đáp án ${o.optionKey}`}
                                                    className="admin-field min-w-0 flex-1"
                                                />

                                                <label className="flex shrink-0 items-center gap-2 text-[14px] font-bold">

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
                                                    aria-label={`Xóa lựa chọn ${o.optionKey}`}
                                                    disabled={options.length <= 2}
                                                    onClick={() => removeOption(i)}
                                                    className="admin-button is-small is-icon is-danger"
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

                    <AdminErrorBox message={error} />

                    {/* ACTIONS */}

                    <div className="flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">

                        <Link
                            to={backUrl}
                            className="admin-button"
                        >

                            Hủy

                        </Link>

                        <button
                            type="submit"
                            disabled={saving}
                            className="admin-button is-primary"
                        >

                            <Save size={15} />

                            {saving
                                ? "Đang lưu..."
                                : edit
                                    ? "Lưu thay đổi"
                                    : "Lưu câu hỏi và đáp án"}

                        </button>

                    </div>

                </form>

            )}

            {!ready && <AdminErrorBox message={error} onRetry={() => { setLoading(true); setError(""); setRefreshVersion((version) => version + 1); }} />}

        </div>

    );
}
