import Toast from "../../../ui/Toast";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import WritingToolbar from "./WritingToolbar";
import {
  getWritingTaskType,
  getWritingTypeConfig,
} from "../../../../constant/writingConstant";
import {
  gradeWriting,
  saveInProgressWritingAttempt,
} from "../../../../services/writingGradingApi";
import AssessmentFeedbackDetails from "../../shared/assessment/AssessmentFeedbackDetails";
import AssessmentScoreSummary from "../../shared/assessment/AssessmentScoreSummary";

function WritingEditor({
  test,
  isFullscreen,
  onFullscreen,
  token,
  initialAttempt = null,
  initialInProgressAttempt = null,
}) {
  const [content, setContent] = useState(
    initialAttempt?.userResponse ??
      initialInProgressAttempt?.userResponse ??
      ""
  );
  const [fontSize, setFontSize] = useState(16);
  const [fontFamily, setFontFamily] = useState("Inter");

  // Trạng thái chấm bài
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);
  const [result, setResult] = useState(initialAttempt?.result ?? null);
  const [showEssay, setShowEssay] = useState(false);
  const [draftSaveStatus, setDraftSaveStatus] = useState("idle");
  const [draftSaveError, setDraftSaveError] = useState("");
  const draftTimerRef = useRef(null);
  const draftQueueRef = useRef(Promise.resolve());
  const contentRef = useRef(content);
  const hasEditedRef = useRef(false);

  const recommend = getWritingTypeConfig(
    test?.writingType,
    test?.topic?.name
  );
  const taskType = getWritingTaskType(
    test?.writingType,
    test?.topic?.name
  );
  const exerciseId = test?.id;

  const minimumWords = recommend?.minimumWords ?? 50;
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const meetsMinimumWords = wordCount >= minimumWords;
  const canSubmit = meetsMinimumWords && !loading;

  const saveDraftNow = useCallback(async (value) => {
    if (!token || initialAttempt || !exerciseId) return;

    const response = value.trim();
    if (!response) {
      setDraftSaveStatus("idle");
      return;
    }

    setDraftSaveStatus("saving");
    setDraftSaveError("");
    const request = draftQueueRef.current
      .catch(() => {})
      .then(() => saveInProgressWritingAttempt(exerciseId, response, token));
    draftQueueRef.current = request;

    try {
      await request;
      if (contentRef.current === value) {
        setDraftSaveStatus("saved");
      }
    } catch (saveError) {
      setDraftSaveStatus("error");
      setDraftSaveError(saveError.message || "Không thể lưu bản nháp Writing.");
      throw saveError;
    }
  }, [exerciseId, initialAttempt, token]);

  useEffect(() => {
    if (initialAttempt || loading || result || !hasEditedRef.current) {
      return undefined;
    }
    if (!token) return undefined;

    draftTimerRef.current = window.setTimeout(() => {
      saveDraftNow(content).catch(() => {});
    }, 800);

    return () => window.clearTimeout(draftTimerRef.current);
  }, [content, initialAttempt, loading, result, saveDraftNow, token]);

  // Xử lý khi người dùng nhấn Chấm bài
  const handleGrade = async () => {
    if (!test?.id) {
      setError("Không xác định được ID đề Writing.");
      return;
    }

    if (!content.trim()) {
      setError("Vui lòng nhập bài viết.");
      return;
    }

    if (!taskType) {
      setError("Không xác định được đề là Task 1 hay Task 2.");
      return;
    }

    if (!token) {
      setError("Bạn cần đăng nhập để sử dụng chức năng chấm bài.");
      return;
    }

    setLoading(true);
    setError("");
    setNeedsLogin(false);
    setResult(null);
    window.clearTimeout(draftTimerRef.current);

    try {
      await saveDraftNow(content);
      const data = await gradeWriting(
        test.id,
        taskType,
        content.trim(),
        token
      );

      setResult(data);
      setDraftSaveStatus("submitted");
    } catch (err) {
      setError(err.message || "Không thể chấm bài. Vui lòng thử lại.");
      setNeedsLogin(err.status === 401);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col sticky top-6 h-[calc(100vh-3rem)] z-10">
      {result && !showEssay ? (
        <div className="flex-1 min-h-0 space-y-5 overflow-y-auto rounded-2xl border border-[#c9d4b5] bg-[#e9eedd] p-4 shadow-sm sm:p-6">
          <button
            type="button"
            onClick={() => setShowEssay(true)}
            className="rounded-xl border border-[#b5c39c] bg-white px-4 py-2.5 text-sm font-bold text-[#344b1a] shadow-sm transition hover:border-brand hover:bg-[#f6f8f0]"
          >
            {initialAttempt ? "Xem bài viết đã nộp" : "Quay lại bài viết"}
          </button>

          <AssessmentScoreSummary skill="Writing" result={result} />

          <AssessmentFeedbackDetails result={result} />
        </div>
      ) : (
        <div className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-2xl border border-[#e5e0d5] bg-[#fdfcf9] shadow-sm">
          <div className="flex flex-wrap justify-between items-center gap-y-2 border-b border-slate-100 px-8 py-5">
            <h2 className="text-xl font-bold text-slate-800">
              {showEssay ? "Bài viết của bạn" : "Bài làm"}
            </h2>

            <div className="flex items-center gap-4 text-xs font-medium">
              <span
                className={
                  meetsMinimumWords
                    ? "font-bold text-emerald-500"
                    : "font-bold text-rose-500"
                }
              >
                {wordCount} / {minimumWords} từ
              </span>

              <button
                type="button"
                onClick={onFullscreen}
                className="rounded-lg bg-slate-800 px-3 py-1.5 font-bold text-white hover:bg-slate-700"
              >
                {isFullscreen
                  ? "Thoát toàn màn hình"
                  : "Toàn màn hình"}
              </button>
            </div>
          </div>

          {showEssay ? (
            <>
              <div
                aria-label="Bài viết đã nộp, chỉ đọc"
                className="flex-1 overflow-y-auto whitespace-pre-wrap bg-[#fdfcf9] px-8 py-6 leading-relaxed text-slate-800"
                style={{
                  fontSize: `${fontSize}px`,
                  fontFamily,
                }}
              >
                {content}
              </div>
              <div className="flex justify-end border-t border-slate-100 px-8 py-5">
                <button
                  type="button"
                  onClick={() => setShowEssay(false)}
                  className="rounded-xl bg-brand px-6 py-3 font-bold text-white shadow-md transition hover:bg-brand/90"
                >
                  Quay lại kết quả
                </button>
              </div>
            </>
          ) : (
            <>
              <WritingToolbar
                fontSize={fontSize}
                onFontSizeChange={setFontSize}
                fontFamily={fontFamily}
                onFontFamilyChange={setFontFamily}
              />

              <textarea
                value={content}
                disabled={loading}
                onChange={(e) => {
                  const nextContent = e.target.value;
                  contentRef.current = nextContent;
                  hasEditedRef.current = true;
                  setDraftSaveStatus(token ? "unsaved" : "login");
                  setDraftSaveError("");
                  setContent(nextContent);
                }}
                onBlur={() => {
                  if (hasEditedRef.current && token && !loading) {
                    window.clearTimeout(draftTimerRef.current);
                    saveDraftNow(content).catch(() => {});
                  }
                }}
                placeholder="Write your answer here..."
                className="flex-1 w-full resize-none border-0 bg-[#fdfcf9] px-8 py-6 leading-relaxed text-slate-800 outline-none"
                style={{
                  fontSize: `${fontSize}px`,
                  fontFamily,
                }}
              />

              <div className="flex shrink-0 items-center justify-between gap-4 px-8 pb-5 pt-4">
                <div>
                  <p
                    className={
                      meetsMinimumWords
                        ? "text-brand text-[11px] font-bold"
                        : "text-rose-500 text-[11px] font-bold"
                    }
                  >
                    {!meetsMinimumWords
                      ? `Cần ít nhất ${minimumWords} từ để chấm bài (${wordCount}/${minimumWords})`
                      : loading
                        ? "Đang chấm bài, vui lòng chờ..."
                        : "Kiểm tra kỹ trước khi nộp bài"}
                  </p>
                  {!initialAttempt && draftSaveStatus !== "idle" && (
                    <p
                      role={draftSaveError ? "alert" : "status"}
                      className={`mt-1 text-[11px] ${
                        draftSaveError ? "font-bold text-rose-600" : "text-slate-500"
                      }`}
                    >
                      <Toast message={draftSaveError} type="error" />
                      {draftSaveError ||
                        ({
                          saving: "Đang lưu bản nháp...",
                          saved: "Bản nháp đã được lưu",
                          unsaved: "Đang chờ lưu thay đổi...",
                          login: "Đăng nhập để lưu bài làm dở",
                          submitted: "Bài viết đã được nộp",
                        }[draftSaveStatus] ?? "")}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={handleGrade}
                  className="whitespace-nowrap rounded-xl bg-brand px-8 py-3 font-bold text-white shadow-md transition-all hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {loading ? "Đang chấm bài..." : "Chấm bài"}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Lỗi khi gọi API */}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        ><Toast message={error} type="error" />
          {error}
          {(!token || needsLogin) && (
            <Link to="/login" className="ml-2 font-bold underline">
              Đăng nhập
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export default WritingEditor;
