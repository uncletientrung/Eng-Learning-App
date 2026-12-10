import Toast from "../../../components/ui/Toast";

import { useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createReadingExercise } from "../../../services/readingAdminApi";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";

export default function AdminReadingExerciseFormPage() {
    const navigate = useNavigate();
    const { testId } = useParams();

    const [form, setForm] = useState({
        passage: "",
        title: "",
        level: "",
        content: ""
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !form.passage ||
            !form.title.trim() ||
            !form.level ||
            !form.content.trim() ||
            saving
        ) {
            return;
        }

        setSaving(true);
        setError("");

        try {
            const createdExercise = await createReadingExercise(testId, {
                passage: form.passage,
                title: form.title.trim(),
                level: form.level,
                content: form.content.trim()
            });

            if (createdExercise?.id) {
                navigate(
                    `/admin/reading/${testId}/exercises/${createdExercise.id}`,
                    {
                        replace: true
                    }
                );
            } else {
                navigate(`/admin/reading/${testId}`, {
                    replace: true,
                    state: {
                        notice: "Đã tạo Reading Exercise thành công."
                    }
                });
            }

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-[1440px] rounded-[16px] bg-white p-6 shadow-[0_4px_0px_#1a1a1210]">

            {/* HEADER */}
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <AdminPageTitle title="Tạo Reading Exercise" />

                    <p className="mt-1 text-xs text-[#6b7080]">
                        Thêm Passage mới cho Reading Test #{testId}.
                    </p>
                </div>

                <Link
                    to={`/admin/reading/${testId}`}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-[#e4e7ed] bg-white px-4 text-xs font-semibold text-[#1b1d22] no-underline hover:bg-[#f1f3f7]"
                >
                    <ArrowLeft size={16} />
                    Danh sách Passage
                </Link>
            </div>

            {/* FORM */}
            <form onSubmit={handleSubmit}>
                <div className="rounded-[15px] border border-[#e4e7ed] bg-white p-4">

                    {/* TITLE */}
                    <div className="mb-5">
                        <label className="mb-2 block text-[11px] font-extrabold text-[#1b1d22]">
                            Tiêu đề Passage *
                        </label>

                        <input
                            type="text"
                            name="title"
                            required
                            value={form.title}
                            onChange={handleChange}
                            placeholder="Ví dụ: The History of Glass"
                            className="min-h-[40px] w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs outline-none focus:border-[#4f7cf7]"
                        />
                    </div>

                    {/* PASSAGE + LEVEL */}
                    <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">

                        <div>
                            <label className="mb-2 block text-[11px] font-extrabold text-[#1b1d22]">
                                Passage *
                            </label>

                            <select
                                name="passage"
                                required
                                value={form.passage}
                                onChange={handleChange}
                                className="min-h-[40px] w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs outline-none focus:border-[#4f7cf7]"
                            >
                                <option value="">Chọn Passage</option>
                                <option value="1">Passage 1</option>
                                <option value="2">Passage 2</option>
                                <option value="3">Passage 3</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-[11px] font-extrabold text-[#1b1d22]">
                                Level *
                            </label>

                            <select
                                name="level"
                                required
                                value={form.level}
                                onChange={handleChange}
                                className="min-h-[40px] w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs outline-none focus:border-[#4f7cf7]"
                            >
                                <option value="">Chọn Level</option>
                                <option value="EASY">Easy</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HARD">Hard</option>
                            </select>
                        </div>

                    </div>

                    {/* CONTENT */}
                    <div className="mb-5">
                        <label className="mb-2 block text-[11px] font-extrabold text-[#1b1d22]">
                            Nội dung bài đọc *
                        </label>

                        <textarea
                            name="content"
                            required
                            rows={7}
                            value={form.content}
                            onChange={handleChange}
                            placeholder="Nhập nội dung Reading Passage..."
                            className="w-full rounded-[10px] border border-[#e4e7ed] bg-white p-3 text-xs leading-6 text-[#1b1d22] outline-none focus:border-[#4f7cf7]"
                        />
                    </div>

                    {/* ERROR */}
                    {error && (
                        <div
                            role="alert"
                            className="mb-4 rounded-xl border border-[#f1c1c5] bg-[#fff4f5] px-4 py-3 text-xs text-[#a63240]"
                        ><Toast message={error} type="error" />
                            {error}
                        </div>
                    )}

                    {/* ACTIONS */}
                    <div className="flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">
                        <Link
                            to={`/admin/reading/${testId}`}
                            className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-[#e4e7ed] bg-white px-5 text-xs font-extrabold text-[#1b1d22] hover:bg-[#f1f3f7]"
                        >
                            Hủy
                        </Link>

                        <button
                            type="submit"
                            disabled={
                                saving ||
                                !form.passage ||
                                !form.title.trim() ||
                                !form.level ||
                                !form.content.trim()
                            }
                            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] bg-[#4f7cf7] px-5 text-xs font-extrabold text-white hover:bg-[#3d68d8] disabled:opacity-50"
                        >
                            <Save size={15} />
                            {saving
                                ? "Đang tạo Passage..."
                                : "Tạo Passage và tiếp tục"}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}
