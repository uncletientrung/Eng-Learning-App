import Toast from "../../../../components/ui/Toast";
import { useEffect, useState } from "react";
import useVocabularySet from "../word-sets/useVocabularySet";
import { Link } from "react-router-dom";
import { useDueFolders, dueFolderLink } from "./useDueFolders";
import { loadProgress } from "./flashcardProgress";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, LibraryBig, Lightbulb, RefreshCw, Sparkles } from "lucide-react";
import VocabularySun from "../../../../components/sections/vocabulary/VocabularySun";
import { CloudMascot, SunMascot } from "../overview/DashboardMascots";
import { getFolderArtwork } from "../notebook/folderColors";
import { useIdiomProgress, isIdiomReviewDue } from "./idiomProgress";
import { getIdiomTopics } from "../../../../services/vocabularyApi";
import "./FlashcardTab.css";

const badgePoints = Array.from({ length: 32 }, (_, index) => {
  const angle = index * Math.PI / 16 - Math.PI / 2;
  const radius = index % 2 === 0 ? 35 : 30;
  return `${40 + Math.cos(angle) * radius},${40 + Math.sin(angle) * radius}`;
}).join(" ");

function ScallopBadge({ color, children }) {
  return <span className="vd-review-scallop"><svg viewBox="0 0 80 80"><polygon points={badgePoints} fill={color} stroke={color} strokeWidth="5" strokeLinejoin="round" /></svg>{children}</span>;
}

function ReviewDeck({ folder }) {
  const { set, loading, error } = useVocabularySet(folder.id);
  const words = folder.dueWords.slice(0, 4);
  const personal = set?.createByUserId != null;
  const { background, image } = getFolderArtwork(set || folder);
  const fade = background.replace('rgb(', 'rgba(').replace(')', ', .2)');
  return <Link to={dueFolderLink(folder.id)} className="vd-review-deck"
    style={{ '--review-bg': personal ? '#fff' : background }} aria-label={`Ôn bộ ${folder.name}`}>
    {!personal && image && <><img className="vd-review-deck-image" src={image} alt="" aria-hidden="true" loading="lazy" /><span className="vd-review-deck-overlay" aria-hidden="true" style={{ background: `linear-gradient(${background} 0%, ${background} 36%, ${fade} 72%)` }} /></>}
    <h3>{folder.name}</h3>
    <p className="vd-review-deck-size">{folder.wordCount} từ trong bộ</p>
    <div className="vd-review-word-preview" aria-label="Từ cần ôn">
    {loading ? <p role="status">Đang tải từ cần ôn...</p>
      : error ? <p>Chưa tải được bộ từ.</p>
        : words.length ? words.map((word) => <span key={word.id}><i aria-hidden="true" /><strong>{word.word}</strong></span>)
          : <p>Không có từ nào cần ôn.</p>}
    </div>
    <div className="vd-review-deck-footer"><span>Ôn bộ từ này</span><span className="vd-review-deck-arrow"><ArrowUpRight size={19} aria-hidden="true" /></span></div>
  </Link>;
}

function IdiomReviewDeck({ topic }) {
  const idioms = topic.idioms.slice(0, 4);
  const { background, image: fallbackImage } = getFolderArtwork(topic);
  const image = topic.imageURL || fallbackImage;
  const fade = background.replace('rgb(', 'rgba(').replace(')', ', .2)');
  return <Link to={`/vocabulary/dashboard?tab=flashcard&idiomTopic=${encodeURIComponent(topic.id)}&review=due`}
    className="vd-review-deck" style={{ '--review-bg': background }} aria-label={`Ôn thành ngữ trong ${topic.name}`}>
    {image && <><img className="vd-review-deck-image" src={image} alt="" aria-hidden="true" loading="lazy" /><span className="vd-review-deck-overlay" aria-hidden="true" style={{ background: `linear-gradient(${background} 0%, ${background} 36%, ${fade} 72%)` }} /></>}
    <h3>{topic.name}</h3>
    <p className="vd-review-deck-size">{topic.idioms.length} thành ngữ đến hạn</p>
    <div className="vd-review-word-preview" aria-label="Thành ngữ cần ôn">
      {idioms.map((idiom) => <span key={idiom.id}><i aria-hidden="true" /><strong>{idiom.text}</strong></span>)}
    </div>
    <div className="vd-review-deck-footer"><span>Ôn chủ đề này</span><span className="vd-review-deck-arrow"><ArrowUpRight size={19} aria-hidden="true" /></span></div>
  </Link>;
}

export default function FlashcardTab({ onChooseSet }) {
  const { folders: dueFolders, loading, error } = useDueFolders();
  const { progress: idiomProgress } = useIdiomProgress();
  const [idiomTopicsById, setIdiomTopicsById] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    getIdiomTopics(controller.signal).then((topics) => {
      if (!controller.signal.aborted) setIdiomTopicsById(Object.fromEntries(topics.map((topic) => [String(topic.id), topic])));
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  const idiomDueFolders = Object.values(idiomProgress).reduce((folders, entry) => {
    if (!isIdiomReviewDue(entry)) return folders;
    const topicId = entry.idiom.topicId;
    if (!folders.has(topicId)) folders.set(topicId, { id: topicId, name: entry.topicName, idioms: [] });
    folders.get(topicId).idioms.push(entry.idiom);
    return folders;
  }, new Map());
  const idiomDueTopics = [...idiomDueFolders.values()].map((topic) => ({
    ...topic,
    imageURL: idiomTopicsById[String(topic.id)]?.imageURL,
  }));
  const totalDueIdioms = idiomDueTopics.reduce((total, topic) => total + topic.idioms.length, 0);
  const totalDue = dueFolders.reduce((total, folder) => total + folder.dueWords.length, 0);
  if (loading && !dueFolders.length) return <p role="status">Đang tải lịch ôn tập...</p>;
  if (error && !dueFolders.length) return <section role="alert"><Toast message={error} type="error" /><p>{error}</p><button type="button" onClick={() => loadProgress(true)}>Thử lại</button></section>;
  return (
    <div className={`vd-flashcard-layout${dueFolders.length || totalDueIdioms ? " has-due" : ""}`}>
      {dueFolders.length > 0 && <section className="vd-review-page td-pop" aria-labelledby="vd-review-title">
        <div className="vd-review-hero">
          <span className="vd-review-ring td-float" aria-hidden="true" />
          <span className="vd-review-dot td-float" aria-hidden="true" />
          <div className="vd-review-hero-copy">
            <span className="vd-review-pill"><span aria-hidden="true"><RefreshCw size={14} strokeWidth={2.4} /></span>Mỗi ngày một chút</span>
            <h1 id="vd-review-title">Nhắc lại một chút.<br />Nhớ lâu hơn.</h1>
            <p className="vd-review-due">Có <strong>{totalDue} từ đến hạn</strong> trong {dueFolders.length} bộ từ đang chờ bạn ôn lại.</p>
            <div className="vd-review-actions">
              <Link className="vd-review-start" to={dueFolderLink(dueFolders[0].id)}>Bắt đầu ôn tập<ArrowRight size={19} aria-hidden="true" /></Link>
              <span className="vd-review-first-set" title={dueFolders[0].name}>Bắt đầu với “{dueFolders[0].name}”</span>
            </div>
          </div>
          <div className="vd-review-illustration" aria-hidden="true">
            <div className="vd-review-card vd-review-card-left"><ScallopBadge color="#fff"><Check size={20} strokeWidth={3} /></ScallopBadge></div>
            <div className="vd-review-card vd-review-card-right"><ScallopBadge color="#fff"><Lightbulb size={20} strokeWidth={2.4} /></ScallopBadge></div>
            <div className="vd-review-card vd-review-card-front">
              <span className="vd-review-card-label">Đến giờ ôn rồi</span>
              <span className="vd-review-count" data-digits={Math.min(String(totalDue).length, 4)}>
                <svg viewBox="0 0 80 80"><polygon points={badgePoints} fill="#ffc02e" stroke="#ffc02e" strokeWidth="5" strokeLinejoin="round" /><circle cx="40" cy="40" r="28" fill="#fff" /></svg>
                <strong>{totalDue}</strong>
              </span>
              <span className="vd-review-card-caption">từ cần ôn lại</span>
            </div>
            <span className="vd-review-sun td-bob"><SunMascot /></span>
            <span className="vd-review-cloud td-float"><CloudMascot /></span>
          </div>
        </div>

        <section className="vd-review-decks" aria-labelledby="vd-review-decks-title">
          <div className="vd-review-section-heading">
            <div>
              <div className="vd-review-section-title"><h2 id="vd-review-decks-title">Bộ từ cần ôn</h2><span className="vd-review-set-count">{dueFolders.length} bộ từ</span></div>
              <p>Chọn một bộ để tiếp tục hành trình ghi nhớ.</p>
            </div>
            <button type="button" className="vd-review-browse" onClick={onChooseSet}><LibraryBig size={18} aria-hidden="true" />Tất cả bộ từ<ArrowUpRight size={16} aria-hidden="true" /></button>
          </div>
          <div className="vd-review-grid">
            {dueFolders.map((folder) => <ReviewDeck key={folder.id} folder={folder} />)}
          </div>
        </section>
      </section>}
      {totalDueIdioms > 0 && <section className="vd-review-decks" aria-labelledby="vd-idiom-review-title">
        <div className="vd-review-section-heading">
          <div>
            <div className="vd-review-section-title"><h2 id="vd-idiom-review-title">Thành ngữ cần ôn</h2><span className="vd-review-set-count">{idiomDueTopics.length} chủ đề</span></div>
            <p>Chọn một chủ đề để ôn các thành ngữ đã đến hạn.</p>
          </div>
          <Link className="vd-review-browse" to="/vocabulary/dashboard?tab=botu&cat=idioms"><LibraryBig size={18} aria-hidden="true" />Tất cả thành ngữ<ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className="vd-review-grid">{idiomDueTopics.map((topic) => <IdiomReviewDeck key={topic.id} topic={topic} />)}</div>
      </section>}
      {dueFolders.length === 0 && <section className="td-pop vd-flashcard-empty" aria-labelledby="vd-flashcard-title">
        <div className="vd-flashcard-halo" aria-hidden="true" />
        <div className="vd-flashcard-tape" aria-hidden="true" />
        <svg className="vd-flashcard-moon td-bob" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill="#f7e9a2" stroke="#686344" strokeWidth="1.5" />
          <circle cx="14" cy="15" r="3" fill="#dfd193" /><circle cx="32" cy="12" r="2" fill="#dfd193" />
          <circle cx="16" cy="24" r="1.7" fill="#292d2c" /><circle cx="30" cy="24" r="1.7" fill="#292d2c" />
          <ellipse cx="12" cy="29" rx="3" ry="1.7" fill="#eda987" /><ellipse cx="34" cy="29" rx="3" ry="1.7" fill="#eda987" />
          <path d="M20 29q4 4 8 0" fill="none" stroke="#292d2c" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span className="vd-flashcard-ring vd-flashcard-ring-top td-float" aria-hidden="true" />
        <span className="vd-flashcard-dot" aria-hidden="true" />
        <span className="vd-flashcard-ring vd-flashcard-ring-bottom td-float" aria-hidden="true" />
        <div className="vd-flashcard-dots" aria-hidden="true" />
        <div className="vd-flashcard-sun-scene" aria-hidden="true">
          <VocabularySun />
        </div>
        <div className="vd-flashcard-content">
          <div className="vd-flashcard-book" aria-hidden="true"><svg viewBox="0 0 80 80"><polygon points={badgePoints} fill="white" /></svg><BookOpen size={28} strokeWidth={2.2} /></div>
          <h1 id="vd-flashcard-title">Chưa chọn bộ từ vựng</h1>
          <p>Vui lòng chọn 1 bộ từ bạn muốn ôn tập ở trang cá nhân nhé</p>
          <button type="button" onClick={onChooseSet}><ArrowLeft size={18} />Chọn bộ từ</button>
        </div>
      </section>}
      {(totalDue > 0 || totalDueIdioms > 0) && <p className="vd-review-note"><Sparkles size={15} aria-hidden="true" />Mỗi lần nhớ lại là một lần ghi nhớ sâu hơn.</p>}
    </div>
  );
}
