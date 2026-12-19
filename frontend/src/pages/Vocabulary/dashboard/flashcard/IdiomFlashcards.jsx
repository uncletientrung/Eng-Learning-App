import Toast from "../../../../components/ui/Toast";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getIdiomTopics, getIdiomsByTopic } from "../../../../services/vocabularyApi";
import { IdiomFlashcardSession } from "./NotebookFlashcards";
import { loadIdiomProgress, saveIdiomReview, useIdiomProgress } from "./idiomProgress";

const idiomsLink = "/vocabulary/dashboard?tab=botu&cat=idioms";

export default function IdiomFlashcards({ topicId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { progress, loaded, error: progressError } = useIdiomProgress();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getIdiomsByTopic(topicId, controller.signal), getIdiomTopics(controller.signal)]).then(([idioms, topics]) => {
      if (!controller.signal.aborted) setData({ idioms, topicName: topics.find((topic) => String(topic.id) === String(topicId))?.title || "Thành ngữ" });
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [topicId, attempt]);

  if (error) return <section role="alert"><Toast message={error} type="error" /><p>{error}</p><button type="button" onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Thử lại</button> <Link to={idiomsLink}>Quay lại thành ngữ</Link></section>;
  if (!data) return <p role="status">Đang tải thành ngữ...</p>;
  if (!data.idioms.length) return <section className="vf-unavailable"><h1>Chủ đề chưa có thành ngữ</h1><Link to={idiomsLink}><ArrowLeft size={18} />Quay lại</Link></section>;
  if (progressError && !loaded) return <section role="alert"><Toast message={progressError} type="error" /><p>{progressError}</p><button type="button" onClick={() => loadIdiomProgress(true)}>Thử lại</button></section>;
  if (!loaded) return <p role="status">Đang tải tiến độ học...</p>;
  return <IdiomFlashcardSession topicId={topicId} topicName={data.topicName} idioms={data.idioms} progress={progress} saveProgress={saveIdiomReview} />;
}
