import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Save,
  Upload,
  FileAudio
} from "lucide-react";

import {
  Link,
  useNavigate,
  useParams
} from "react-router-dom";

import {
  getListeningTests,
  getListeningExercise,
  createListeningExercise,
  updateListeningExercise,
    uploadListeningAudio
} from "../../../services/listeningAdminApi.js";

import ListeningBreadcrumb from "./ListeningBreadcrumb.jsx";
import { rememberTests } from "./listeningStore.js";
import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";
import {getTopics} from "../../../services/topicAPI.js";
import { useUnsavedForm } from "../../../components/admin/useUnsavedWarning";
import { listUrl } from "../../../components/admin/useUrlState";
import AdminErrorBox from "../../../components/admin/AdminErrorBox";
import { pageHeaderClass } from "../../../components/admin/adminUtils";

const field =
    "admin-field mt-2";

const label =
    "block text-[14px] font-extrabold text-[#1b1d22]";

export default function AdminListeningExerciseFormPage() {
  const { testId, exerciseId } = useParams();
  return <AdminListeningExerciseFormPageContent key={JSON.stringify([testId, exerciseId])} />;
}

function AdminListeningExerciseFormPageContent() {

  const { testId, exerciseId } = useParams();

  const edit = Boolean(exerciseId);
  const navigate = useNavigate();

  const backUrl = `/admin/listening/${testId}`;
  const listPath = listUrl(backUrl);

  const [form, setForm] = useState({
    part: "",
    title: "",
    topicId:"",
    audioUrl: "",
    transcript: ""
  });

  const [usedParts, setUsedParts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [ready, setReady] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const markDirty = useUnsavedForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [audioError, setAudioError] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [audioPreview, setAudioPreview] = useState("");
  const [topics, setTopics] = useState([]);
  // ================= LOAD DATA =================


    useEffect(() => {
      let active = true;

      async function load() {
        try {
          const [result, topicData, current] = await Promise.all([
            getListeningTests(),
            getTopics(),
            edit ? getListeningExercise(testId, exerciseId) : Promise.resolve(null)
          ]);
          if (!active) return;
          const tests = Array.isArray(result) ? result : result?.items ?? [];
          const test = tests.find(
              t => String(t.id) === String(testId)
          );
          rememberTests(tests);
          if (!test || (edit && !current)) {
            throw new Error("Không tìm thấy dữ liệu.");
          }
          const used = (test.listeningExercises ?? [])
              .filter(p => String(p.id) !== String(exerciseId))
              .map(p => Number(p.part));

          setUsedParts(used);
          setTopics(
              Array.isArray(topicData) ? topicData : topicData?.items ?? []
          );

          setForm(
              current
                  ? {
                    part: String(current.part),
                    title: current.title ?? "",
                    topicId: String(current.topicId ?? ""),
                    audioUrl: current.audioUrl ?? "",
                    transcript: current.transcript ?? ""
                  } : {
                    part: String([1, 2, 3, 4].find(p => !used.includes(p)) ?? ""),
                    title: "",
                    topicId: "",
                    audioUrl: "",
                    transcript: ""
                  }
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
    }, [testId, exerciseId, edit, refreshVersion]);
  useEffect(() => {
    return () => { if (audioPreview) URL.revokeObjectURL(audioPreview); };
  }, [audioPreview]);
  // ================= HANDLE CHANGE =================

  const change = ({ target: { name, value } }) => {
    setForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // ================= HANDLE AUDIO =================

  const handleAudioChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setAudioError("");
    setError("");
    setAudioFile(file);
    setAudioPreview(URL.createObjectURL(file));
  };

  // ================= VALIDATION =================

  const invalidMessage =
      !form.title.trim() ? "Vui lòng nhập tiêu đề Part."
          : ![1, 2, 3, 4].includes(Number(form.part)) || usedParts.includes(Number(form.part)) ? "Vui lòng chọn Part chưa được tạo."
              : !form.topicId ? "Vui lòng chọn chủ đề."
                  : !audioFile && !form.audioUrl.trim() ? "Vui lòng chọn file âm thanh." : "";

  // ================= SUBMIT =================

  const submit = async (e) => {

    e.preventDefault();

    if (saving) return;
    if (invalidMessage) {
      setError(invalidMessage);
      return;
    }

    setSaving(true);
    setError("");

    try {

      let audioUrl = form.audioUrl;

      // Upload nếu có chọn file mới
      if (audioFile) {

        const audioResult =
            await uploadListeningAudio(audioFile);

        audioUrl = audioResult.audioUrl;

        setForm(prev => ({
          ...prev,
          audioUrl
        }));

        setAudioFile(null);
        setAudioPreview("");
      }

      const payload = {
        part: form.part,
        title: form.title.trim(),
        topicId: form.topicId,
        audioUrl: audioUrl,
        transcript: form.transcript.trim()
      };
      const result = edit
          ? await updateListeningExercise(
              testId,
              exerciseId,
              payload
          )
          : await createListeningExercise(
              testId,
              payload
          );


      const id = edit ? exerciseId : result?.id;

      navigate(
          id ? `${backUrl}/exercises/${id}` : backUrl,
          {
            replace: true,

            state: {
              notice: edit
                  ? "Đã cập nhật Part."
                  : "Đã tạo Part thành công."
            }
          }
      );

    } catch (err) {

      setError(err.message || "Không thể lưu Part.");

    } finally {

      setSaving(false);

    }
  };

  // ================= RENDER =================

  return (
      <div>

        {/* HEADER */}

        <ListeningBreadcrumb testId={testId} exerciseId={exerciseId} current={edit ? "Chỉnh sửa" : "Tạo Part"} />

        <div className={pageHeaderClass}>

          <div>
            <AdminPageTitle
                title={
                  edit
                      ? "Chỉnh sửa Part"
                      : "Tạo Part"
                }
            />
          </div>

          <Link
              to={listPath}
              className="admin-button"
          >
            <ArrowLeft size={16} />
            Danh sách Part
          </Link>

        </div>

        {/* LOADING */}

        {loading && (
            <p className="admin-list-empty admin-detail-card" role="status">
              Đang tải dữ liệu...
            </p>
        )}

        {/* ERROR */}

        {!ready && <AdminErrorBox message={error} onRetry={() => { setLoading(true); setError(""); setRefreshVersion((version) => version + 1); }} />}

        {/* FORM */}

        {ready && (
            <form
                onSubmit={submit}
                onInput={markDirty}
                className="admin-detail-card"
            >

              <fieldset
                  disabled={saving}
                  className="space-y-5"
              >

                {/* TITLE */}

                <label className={label}>
                  Tiêu đề Part *

                  <input
                      name="title"
                      value={form.title}
                      onChange={change}
                      required
                      maxLength={255}
                      placeholder="Ví dụ: Library orientation"
                      className={field}
                  />

                </label>

                {/* PART & LEVEL */}

                <div className="grid gap-4 md:grid-cols-2">

                  <label className={label}>
                    Part *

                    <select name="part" value={form.part} onChange={change} required className={field}>
                      <option value="">
                        Chọn Part
                      </option>
                      {[1, 2, 3, 4].map(p => (
                          <option key={p} value={p} disabled={usedParts.includes(p)}>
                            Part {p}
                            {usedParts.includes(p)
                                ? " (đã tạo)"
                                : ""}
                          </option>
                      ))}

                    </select>

                  </label>

                  <label className={label}>
                    Chủ đề *
                    <select name="topicId" value={form.topicId} onChange={change} required className={field}>
                      <option value="">
                        Chọn chủ đề
                      </option>
                      {topics.map(topic => (
                          <option key={topic.id} value={topic.id}>
                            {topic.name}
                          </option>
                      ))}

                    </select>

                  </label>

                </div>

                {/* QUESTION TYPE */}


                {/* AUDIO FILE */}

                <div>

                            <span className={label}>
                                File âm thanh *
                            </span>

                  <label className="mt-2 flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-(--am-field-line) bg-(--am-subtle) p-5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--am-blue) hover:border-(--am-blue)">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#4f7cf7]">
                      <Upload size={21} />
                    </div>

                    <div className="flex-1">

                      <p className="text-[15px] font-extrabold text-[#1b1d22]">
                        Chọn file âm thanh
                      </p>

                      <p className="mt-1 text-[14px] text-slate-500">
                        Hỗ trợ MP3, WAV, M4A, OGG
                      </p>

                    </div>

                    <span className="rounded-lg border border-[#e4e7ed] bg-white px-4 py-2 text-[15px] font-bold text-[#4f7cf7]">
                                    Chọn file
                                </span>

                    <input
                        type="file"
                        aria-label="File âm thanh"
                        accept=".mp3,.wav,.m4a,.ogg"
                        onChange={handleAudioChange}
                        className="sr-only"
                    />

                  </label>
                  <p className="mt-2 text-[14px] text-slate-500">
                    File âm thanh được tải lên khi lưu Part.
                  </p>

                  {/* AUDIO INFORMATION */}

                  {(audioPreview || form.audioUrl) && (
                      <div className="mt-3 rounded-xl border border-[#e4e7ed] p-4">

                        <div className="mb-3 flex items-center gap-3">

                          <FileAudio
                              size={23}
                              className="shrink-0 text-[#4f7cf7]"
                          />

                          <div className="min-w-0">

                            <p className="text-[15px] font-bold">
                              {audioFile
                                  ? audioFile.name
                                  : "File âm thanh hiện tại"}
                            </p>

                            <p className="mt-1 break-all text-[14px] text-slate-500">
                              {audioFile
                                  ? `${(audioFile.size / 1024 / 1024).toFixed(2)} MB`
                                  : form.audioUrl}
                            </p>

                          </div>

                        </div>

                        <audio
                            key={audioPreview || form.audioUrl}
                            src={audioPreview || form.audioUrl}
                            controls
                            preload="metadata"
                            className="w-full max-w-lg"
                            onLoadedMetadata={() => setAudioError("")}
                            onError={() =>
                                setAudioError("Không thể phát file audio.")
                            }
                        />

                        {audioError && (
                            <p className="admin-field-error mt-2" role="alert">
                              {audioError}
                            </p>
                        )}

                      </div>
                  )}

                </div>

                {/* TRANSCRIPT */}

                <label className={label}>

                  Lời thoại (không bắt buộc)

                  <textarea
                      name="transcript"
                      rows={7}
                      value={form.transcript}
                      onChange={change}
                      placeholder="Nhập nội dung lời thoại..."
                      className={`${field} p-3 leading-6`}
                  />

                </label>

              </fieldset>

              {/* ERROR */}
              <div className="mt-5"><AdminErrorBox message={error} /></div>

              {/* ACTIONS */}

              <div className="mt-5 flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">

                <Link
                    to={listPath}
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
                          : "Tạo Part và tiếp tục"}

                </button>

              </div>

            </form>
        )}

      </div>
  );
  }
