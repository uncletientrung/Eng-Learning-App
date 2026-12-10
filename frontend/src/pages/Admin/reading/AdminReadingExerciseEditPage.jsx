import { useEffect, useState } from "react";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    getReadingExercise,
    updateReadingExercise,
} from "../../../services/readingAdminApi";
import {
    getTopics
} from "../../../services/topicAPI.js"
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";

const field =
    "min-h-[40px] w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs outline-none focus:border-[#4f7cf7] disabled:bg-slate-100";

const label =
    "mb-2 block text-[11px] font-extrabold text-[#1b1d22]";

export default function AdminReadingExerciseEditPage() {
    const navigate = useNavigate();
    const { testId, exerciseId } = useParams();

    const [form, setForm] = useState({
        passage: "",
        title: "",
        topicId: "",
        content: ""
    });

    const [topics, setTopics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loaded, setLoaded] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    // ================= LOAD DỮ LIỆU CŨ =================

    useEffect(() => {
        let active = true;

        const fetchData = async () => {
            setLoading(true);
            setLoaded(false);
            setError("");

            try {
                const [data, topicData] = await Promise.all([
                    getReadingExercise(testId, exerciseId),
                    getTopics()
                ]);

                if (!active) return;

                if (!data) {
                    throw new Error("Không tìm thấy Passage.");
                }

                // Load danh sách Topic
                setTopics(
                    Array.isArray(topicData)
                        ? topicData
                        : topicData?.items ?? []
                );

                // Load thông tin Exercise cũ
                setForm({
                    passage: String(data.passage ?? ""),
                    title: data.title ?? "",

                    topicId: String(data.topicId ?? ""),

                    content: data.content ?? ""
                });

                setLoaded(true);

            } catch (err) {
                if (active) setError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchData();

        return () => {
            active = false;
        };
    }, [testId, exerciseId]);

    // ================= HANDLE CHANGE =================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // ================= UPDATE PASSAGE =================

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (
            !loaded ||
            !form.passage ||
            !form.title.trim() ||
            !form.content.trim() ||
            saving
        ) {
            return;
        }

        setSaving(true);
        setError("");

        try {
            await updateReadingExercise(testId, exerciseId, {
                passage: form.passage,
                title: form.title.trim(),

                topicId: form.topicId === ""
                    ? null
                    : Number(form.topicId),
                content: form.content.trim()
            });

            navigate(`/admin/reading/${testId}`, {
                replace: true,
                state: {
                    notice: "Đã cập nhật Passage thành công."
                }
            });

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    // ================= LOADING =================

    if (loading) {
        return (
            <div className="flex h-[50vh] w-full flex-col items-center justify-center text-slate-500">
                <Loader2 className="mb-3 h-8 w-8 animate-spin text-[#4f7cf7]" />

                <p className="text-sm font-bold">
                    Đang tải dữ liệu Passage...
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-[1440px] rounded-[16px] bg-white p-6 shadow-[0_4px_0px_#1a1a1210]">

            {/* HEADER */}
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <AdminPageTitle title="Chỉnh sửa Reading Exercise" />

                    <p className="mt-1 text-xs text-[#6b7080]">
                        Cập nhật Passage #{exerciseId} của Reading Test #{testId}.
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
                        <label className={label}>
                            Tiêu đề Passage *
                        </label>

                        <input
                            type="text"
                            name="title"
                            required
                            disabled={!loaded || saving}
                            value={form.title}
                            onChange={handleChange}
                            placeholder="Ví dụ: The History of Glass"
                            className={field}
                        />
                    </div>

                    {/* PASSAGE + TOPIC */}
                    <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">

                        {/* PASSAGE */}
                        <div>
                            <label className={label}>
                                Passage *
                            </label>

                            <select
                                name="passage"
                                required
                                value={form.passage}
                                onChange={handleChange}
                                disabled={saving}
                                className={field}
                            >
                                <option value="">Chọn Passage</option>
                                <option value="1">Passage 1</option>
                                <option value="2">Passage 2</option>
                                <option value="3">Passage 3</option>
                            </select>
                        </div>

                        {/* TOPIC */}
                        <div>
                            <label className={label}>
                                Topic
                            </label>

                            <select
                                name="topicId"
                                value={form.topicId}
                                onChange={handleChange}
                                disabled={saving}
                                className={field}
                            >
                                <option value="">Chọn Topic</option>

                                {topics.map(topic => (
                                    <option
                                        key={topic.id}
                                        value={topic.id}
                                    >
                                        {topic.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                    </div>

                    {/* CONTENT */}
                    <div className="mb-5">
                        <label className={label}>
                            Nội dung bài đọc *
                        </label>

                        <textarea
                            name="content"
                            required
                            rows={12}
                            disabled={!loaded || saving}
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
                        >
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
                                !loaded ||
                                saving ||
                                !form.passage ||
                                !form.title.trim() ||
                                !form.content.trim()
                            }
                            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] bg-[#4f7cf7] px-5 text-xs font-extrabold text-white hover:bg-[#3d68d8] disabled:opacity-50"
                        >
                            <Save size={15} />

                            {saving
                                ? "Đang lưu thay đổi..."
                                : "Lưu thay đổi"}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}