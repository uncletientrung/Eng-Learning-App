import { useEffect, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    getReadingExercise,
    getReadingTest,
    updateReadingExercise,
} from "../../../services/readingAdminApi";
import {
    getTopics
} from "../../../services/topicAPI.js"
import ReadingBreadcrumb from "./ReadingBreadcrumb.jsx";
import { rememberTest } from "./readingStore.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { pageHeaderClass } from "../../../components/admin/adminUtils";

const field =
    "admin-field";

const label =
    "mb-2 block text-[14px] font-extrabold text-[#1b1d22]";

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
    const [usedPassages, setUsedPassages] = useState([]);
    const [savedPassage, setSavedPassage] = useState("");
    const [loading, setLoading] = useState(true);
    const [loaded, setLoaded] = useState(false);
    const [refreshVersion, setRefreshVersion] = useState(0);
    const markDirty = useUnsavedForm();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    // ================= LOAD DỮ LIỆU CŨ =================

    useEffect(() => {
        let active = true;

        const fetchData = async () => {
            try {
                const [data, topicData, test] = await Promise.all([
                    getReadingExercise(testId, exerciseId),
                    getTopics(),
                    getReadingTest(testId)
                ]);

                if (!active) return;

                if (!data) {
                    throw new Error("Không tìm thấy Passage.");
                }

                rememberTest(test);
                setSavedPassage(String(data.passage ?? ""));
                setUsedPassages((test.readingExercises ?? [])
                    .filter((exercise) => String(exercise.id) !== String(exerciseId))
                    .map((exercise) => String(exercise.passage)));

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
    }, [testId, exerciseId, refreshVersion]);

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

        if (saving) return;
        if (!form.passage || !form.title.trim() || !form.content.trim()) {
            setError("Vui lòng nhập tiêu đề, chọn Passage và nhập nội dung bài đọc.");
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

            navigate(listUrl(`/admin/reading/${testId}`), {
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
            <div className={pageHeaderClass}>
                <div>
                    <AdminPageTitle title="Chỉnh sửa Passage" />
                </div>

                <Link
                    to={listUrl(`/admin/reading/${testId}`)}
                    className="admin-button"
                >
                    <ArrowLeft size={16} />
                    Danh sách Passage
                </Link>
            </div>

            {/* FORM */}
            {loading ? (
                <div className="admin-list-empty admin-detail-card" role="status">Đang tải dữ liệu Passage...</div>
            ) : !loaded ? (
                <AdminErrorBox message={error} onRetry={() => { setLoading(true); setError(""); setRefreshVersion((version) => version + 1); }} />
            ) : (
            <form onSubmit={handleSubmit} onInput={markDirty}>
                <div className="admin-detail-card">

                    {/* TITLE */}
                    <div className="mb-5">
                        <label className={label} htmlFor="passage-title">
                            Tiêu đề Passage *
                        </label>

                        <input
                            type="text"
                            id="passage-title"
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
                            <label className={label} htmlFor="passage-passage">
                                Passage *
                            </label>

                            <select
                                id="passage-passage"
                                name="passage"
                                required
                                value={form.passage}
                                onChange={handleChange}
                                disabled={saving}
                                className={field}
                            >
                                <option value="">Chọn Passage</option>
                                {["1", "2", "3"].map((number) => (
                                    <option key={number} value={number} disabled={usedPassages.includes(number) && number !== savedPassage}>
                                        Passage {number}{usedPassages.includes(number) ? " (đã tạo)" : ""}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* TOPIC */}
                        <div>
                            <label className={label} htmlFor="passage-topicId">
                                Chủ đề
                            </label>

                            <select
                                id="passage-topicId"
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
                        <label className={label} htmlFor="passage-content">
                            Nội dung bài đọc *
                        </label>

                        <textarea
                            id="passage-content"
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
                    <AdminErrorBox message={error} />

                    {/* ACTIONS */}
                    <div className="flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">
                        <Link
                            to={listUrl(`/admin/reading/${testId}`)}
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
