import Toast from "../../../../components/ui/Toast";
import { Link } from "react-router-dom";
import { useDueFolders, dueFolderLink } from "./useDueFolders";
import { loadProgress } from "./flashcardProgress";
import { ArrowLeft, ArrowUpRight, BookOpen, LibraryBig, Sparkles } from "lucide-react";
import VocabularySun from "../../../../components/sections/vocabulary/VocabularySun";
import { getFolderArtwork } from "../notebook/folderColors";
import useVocabularySet from "../word-sets/useVocabularySet";
import "./FlashcardTab.css";

const badgePoints = Array.from({ length: 32 }, (_, index) => {
  const angle = index * Math.PI / 16 - Math.PI / 2;
  const radius = index % 2 === 0 ? 35 : 30;
  return `${40 + Math.cos(angle) * radius},${40 + Math.sin(angle) * radius}`;
}).join(" ");

function VocabPixelScene() {
  return <div className="vd-vocab-scene" aria-hidden="true">
    <div className="vd-vocab-stars" />
    <div className="vd-vocab-moon" />
    <div className="vd-vocab-skyline" />
    <div className="vd-vocab-kiosk">
      <div className="vd-vocab-awning" />
      <div className="vd-vocab-kiosk-sign">VOCAB</div>
      <img className="vd-vocab-kiosk-paper vd-vocab-kiosk-paper-left" src="/assets/pixel/newspaper.svg" alt="" />
      <img className="vd-vocab-kiosk-paper vd-vocab-kiosk-paper-right" src="/assets/pixel/newspaper.svg" alt="" />
      <div className="vd-vocab-counter" />
    </div>
    <div className="vd-vocab-lamp" />
    <div className="vd-vocab-pavement" />
    <div className="vd-vocab-dino">
      <img className="vd-vocab-dino-image" src="/assets/pixel/dino-reading.webp" alt="" />
      <div className="vd-vocab-dino-paper">
        <img src="/assets/pixel/newspaper.svg" alt="" />
        <span className="vd-vocab-hand vd-vocab-hand-left" />
        <span className="vd-vocab-hand vd-vocab-hand-right" />
      </div>
    </div>
    <div className="vd-vocab-cat-walk">
      <div className="vd-vocab-cat-facing">
        <img className="vd-vocab-cat-frame vd-vocab-cat-frame-one" src="/assets/pixel/cat-1.svg" alt="" />
        <img className="vd-vocab-cat-frame vd-vocab-cat-frame-two" src="/assets/pixel/cat-2.svg" alt="" />
      </div>
    </div>
    <div className="vd-vocab-bird-flight">
      <svg className="vd-vocab-bird" viewBox="0 0 20 12" shapeRendering="crispEdges" focusable="false">
        <path fill="#141414" d="M7 0h7v1h3v1h1v2h1v2h1v4h-3v2H6v-1H4v-1H2V8H0V5h2V3h2V2h3z" />
        <path fill="#ffc94a" d="M7 1h6v1h2v2h1v6h-2v1H6v-1H4V8H2V5h1V4h2V3h2z" />
        <path fill="#ffa200" d="M4 8h3v1h7v2H6v-1H4z" />
        <path fill="#fff" d="M13 2h3v1h1v3h-4z" />
        <path fill="#141414" d="M15 3h1v2h-1z" />
        <path fill="#ff8c20" d="M15 7h4v1h-4zM15 9h3v1h-3z" />
        <path className="vd-vocab-wing vd-vocab-wing-up" fill="#fff" d="M1 4h4v1h2v2H4V6H2V5H1z" />
        <path className="vd-vocab-wing vd-vocab-wing-down" fill="#fff" d="M1 6h4v1h2v2H4V8H2V7H1z" />
      </svg>
    </div>
  </div>;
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

export default function FlashcardTab({ onChooseSet }) {
  const { folders: dueFolders, loading, error } = useDueFolders();
  const totalDue = dueFolders.reduce((total, folder) => total + folder.dueWords.length, 0);
  if (loading && !dueFolders.length) return <p role="status">Đang tải lịch ôn tập...</p>;
  if (error && !dueFolders.length) return <section role="alert"><Toast message={error} type="error" /><p>{error}</p><button type="button" onClick={() => loadProgress(true)}>Thử lại</button></section>;
  return (
    <div className={`vd-flashcard-layout${dueFolders.length ? " has-due" : ""}`}>
      {dueFolders.length > 0 && <section className="vd-review-page td-pop" aria-labelledby="vd-review-title">
        <header className="vd-review-header">
          <div>
            <h1 id="vd-review-title">Ôn tập hôm nay</h1>
            <p>Giữ những từ đã học ở lại lâu hơn.</p>
          </div>
          <button type="button" className="vd-review-browse" onClick={onChooseSet}><LibraryBig size={18} aria-hidden="true" />Tất cả bộ từ<ArrowUpRight size={16} aria-hidden="true" /></button>
        </header>

        <div className="vd-review-hero">
          <div className="vd-review-hero-copy">
            <h2>Nhắc lại chút<br /><span>Nhớ lâu hơn</span></h2>
            <p>Có <strong>{totalDue} từ đến hạn</strong> trong <strong>{dueFolders.length} bộ từ</strong> bạn cần ôn lại.</p>
          </div>
          <VocabPixelScene />
        </div>

        <section className="vd-review-decks" aria-labelledby="vd-review-decks-title">
          <div className="vd-review-section-heading">
            <div><h2 id="vd-review-decks-title">Bộ từ cần ôn</h2><p>Chọn một bộ để tiếp tục hành trình ghi nhớ.</p></div>
            <span className="vd-review-set-count">{dueFolders.length} bộ từ</span>
          </div>
          <div className="vd-review-grid">
            {dueFolders.map((folder) => <ReviewDeck key={folder.id} folder={folder} />)}
          </div>
          <p className="vd-review-note"><Sparkles size={15} aria-hidden="true" />Mỗi lần nhớ lại là một lần ghi nhớ sâu hơn.</p>
        </section>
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
    </div>
  );
}
