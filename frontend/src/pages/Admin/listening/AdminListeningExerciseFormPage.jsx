import Toast from "../../../components/ui/Toast";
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

import AdminPageTitle from "../../../components/admin/AdminPageTitle.jsx";

const field =
    "mt-2 min-h-10 w-full rounded-[10px] border border-[#e4e7ed] bg-white px-3 text-xs outline-none focus:border-[#4f7cf7] disabled:bg-slate-100";

const label =
    "block text-[11px] font-extrabold text-[#1b1d22]";

export default function AdminListeningExerciseFormPage() {
  const { testId, exerciseId } = useParams();
  return <AdminListeningExerciseFormPageContent key={JSON.stringify([testId, exerciseId])} />;
}

function AdminListeningExerciseFormPageContent() {

  const { testId, exerciseId } = useParams();

  const edit = Boolean(exerciseId);
  const navigate = useNavigate();

  const backUrl = `/admin/listening/${testId}`;

  const [form, setForm] = useState({
    part: "",
    title: "",
    level: "",
    audioUrl: "",
    transcript: ""
  });

  const [usedParts, setUsedParts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [audioError, setAudioError] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [audioPreview, setAudioPreview] = useState("");
  // ================= LOAD DATA =================

  useEffect(() => {
    let active = true;


    async function load() {
      try {
        const [result, current] = await Promise.all([
          getListeningTests(),
          edit
              ? getListeningExercise(testId, exerciseId)
              : Promise.resolve(null)
        ]);

        if (!active) return;

        const tests = Array.isArray(result)
            ? result
            : result?.items ?? [];

        const test = tests.find(
            t => String(t.id) === String(testId)
        );

        if (!test || (edit && !current)) {
          throw new Error("Không tìm thấy dữ liệu.");
        }

        const used = (test.listeningExercises ?? [])
            .filter(
                p => String(p.id) !== String(exerciseId)
            )
            .map(p => Number(p.part));

        setUsedParts(used);

        setForm(
            current
                ? {
                  part: String(current.part),
                  title: current.title ?? "",
                  level: current.level ?? "",
                  audioUrl: current.audioUrl ?? "",
                  transcript: current.transcript ?? ""
                }
                : {
                  part: String(
                      [1, 2, 3, 4].find(
                          p => !used.includes(p)
                      ) ?? ""
                  ),
                  title: "",
                  level: test.level ?? "",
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

  }, [testId, exerciseId, edit]);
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

  const valid =
      ready &&
      [1, 2, 3, 4].includes(Number(form.part)) &&
      !usedParts.includes(Number(form.part)) &&
      form.title.trim() &&
      form.level &&
      (audioFile || form.audioUrl.trim());
  // ================= SUBMIT =================

  const submit = async (e) => {

    e.preventDefault();

    if (!valid || saving) return;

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
        level: form.level,
        audioUrl: audioUrl,
        transcript: form.transcript.trim()
      };
    console.log(payload);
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
      <div className="mx-auto w-full max-w-[1440px] rounded-2xl bg-white p-6 shadow-[0_4px_0px_#1a1a1210]">

        {/* HEADER */}

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">

          <div>
            <AdminPageTitle
                title={
                  edit
                      ? "Chỉnh sửa Listening Part"
                      : "Tạo Listening Part"
                }
            />

            <p className="mt-1 text-xs text-slate-500">
              Listening Test #{testId} · Quản lý audio và transcript
            </p>
          </div>

          <Link
              to={backUrl}
              className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-[#e4e7ed] px-4 text-xs font-bold hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Danh sách Part
          </Link>

        </div>

        {/* LOADING */}

        {loading && (
            <p className="p-6 text-center text-xs text-slate-500">
              Đang tải dữ liệu...
            </p>
        )}

        {/* ERROR */}

        {error && (
            <p
                role="alert"
                className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            ><Toast message={error} type="error" />
              {error}
            </p>
        )}

        {/* FORM */}

        {ready && (
            <form
                onSubmit={submit}
                className="rounded-[15px] border border-[#e4e7ed] p-4"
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

                    <select
                        name="part"
                        value={form.part}
                        onChange={change}
                        required
                        className={field}
                    >

                      <option value="">
                        Chọn Part
                      </option>

                      {[1, 2, 3, 4].map(p => (
                          <option
                              key={p}
                              value={p}
                              disabled={usedParts.includes(p)}
                          >
                            Part {p}

                            {usedParts.includes(p)
                                ? " (đã tạo)"
                                : ""}
                          </option>
                      ))}

                    </select>

                  </label>

                  <label className={label}>
                    Level *

                    <select
                        name="level"
                        value={form.level}
                        onChange={change}
                        required
                        className={field}
                    >

                      <option value="">
                        Chọn Level
                      </option>

                      {["EASY", "MEDIUM", "HARD"].map(l => (
                          <option key={l}>
                            {l}
                          </option>
                      ))}

                    </select>

                  </label>

                </div>

                {/* QUESTION TYPE */}


                {/* AUDIO FILE */}

                <div>

                            <span className={label}>
                                File Audio *
                            </span>

                  <label className="mt-2 flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-[#cbd5e1] bg-slate-50/50 p-5 transition-colors hover:border-[#4f7cf7] hover:bg-blue-50/30">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#4f7cf7]">
                      <Upload size={21} />
                    </div>

                    <div className="flex-1">

                      <p className="text-xs font-extrabold text-[#1b1d22]">
                        Chọn file audio
                      </p>

                      <p className="mt-1 text-[11px] text-slate-500">
                        Hỗ trợ MP3, WAV, M4A, OGG
                      </p>

                    </div>

                    <span className="rounded-lg border border-[#e4e7ed] bg-white px-4 py-2 text-xs font-bold text-[#4f7cf7]">
                                    Chọn file
                                </span>

                    <input
                        type="file"
                        accept=".mp3,.wav,.m4a,.ogg"
                        onChange={handleAudioChange}
                        className="sr-only"
                    />

                  </label>
                  <p className="mt-2 text-[11px] text-slate-500">
                    File audio sẽ được tự động lưu khi tạo Part.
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

                            <p className="text-xs font-bold">
                              {audioFile
                                  ? audioFile.name
                                  : "File Audio hiện tại"}
                            </p>

                            <p className="mt-1 break-all text-[11px] text-slate-500">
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
                            <p className="mt-2 text-xs text-red-500"><Toast message={audioError} type="error" />
                              {audioError}
                            </p>
                        )}

                      </div>
                  )}

                </div>

                {/* TRANSCRIPT */}

                <label className={label}>

                  Transcript (tùy chọn)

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

              {/* ACTIONS */}

              <div className="mt-5 flex justify-end gap-3 border-t border-[#e4e7ed] pt-5">

                <Link
                    to={backUrl}
                    className="inline-flex min-h-10 items-center rounded-[10px] border border-[#e4e7ed] px-5 text-xs font-bold hover:bg-slate-50"
                >
                  Hủy
                </Link>

                <button
                    type="submit"
                    disabled={!valid || saving}
                    className="inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-[#4f7cf7] px-5 text-xs font-extrabold text-white hover:bg-[#3d68d8] disabled:opacity-50"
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