import Toast from "../../../components/ui/Toast";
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
import ReadingBreadcrumb from "./ReadingBreadcrumb.jsx";
import { useEnsureReadingTest } from "./readingStore.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";

const field =
    "admin-field";

const label =
    "mb-2 block text-[14px] font-extrabold text-[#1b1d22]";

export default function AdminReadingExerciseEditPage() {
    const navigate = useNavigate();
    const { testId, exerciseId } = useParams();
    useEnsureReadingTest(testId);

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

    return (
        <div>

            {/* HEADER */}
            <ReadingBreadcrumb testId={testId} exerciseId={exerciseId} current="Chỉnh sửa" />
            <div className="mb-5.5 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <AdminPageTitle title="Chỉnh sửa Passage" />
                </div>

                <Link
                    to={`/admin/reading/${testId}`}
                    className="admin-button"
                >
                    <ArrowLeft size={16} />
                    Danh sách Passage
                </Link>
            </div>

            {/* FORM */}
            {loading ? (
                <div className="flex h-[50vh] w-full flex-col items-center justify-center text-slate-500">
                    <Loader2 className="mb-3 h-8 w-8 animate-spin text-[#4f7cf7]" />

                    <p className="text-base font-bold">
                        Đang tải dữ liệu Passage...
                    </p>
                </div>
            ) : (
            <form onSubmit={handleSubmit}>
                <div className="admin-detail-card">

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
                                Chủ đề
                            </label>

                            <select
                                name="topicId"
                                value={form.topicId}
                                onChange={handleChange}
                                disabled={saving}
                                className={field}
                            >
                                <option value="">Chọn chủ đề</option>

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
                            placeholder="Nhập nội dung bài đọc..."
                            className="admin-field leading-6"
                        />
                    </div>

                    {/* ERROR */}
                    {error && (
                        <Toast message={error} type="error" onClose={() => setError("")} />
                    )}

                    {/* ACTIONS */}
                    <div className="flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">
                        <Link
                            to={`/admin/reading/${testId}`}
                            className="admin-button"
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
                            className="admin-button is-primary"
                        >
                            <Save size={15} />

                            {saving
                                ? "Đang lưu thay đổi..."
                                : "Lưu thay đổi"}
                        </button>
                    </div>
                </div>
            </form>
            )}
        </div>
    );
}