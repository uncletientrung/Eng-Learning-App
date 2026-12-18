import { ArrowLeft, CircleCheck, CircleHelp, Play, TrendingUp } from "lucide-react";
import PartOfSpeechBadge from "../notebook/PartOfSpeechBadge";
import "./FlashcardWordList.css";

export default function FlashcardWordList({ folderName, itemLabel = "từ vựng", category, remembered, unremembered, due, onCategoryChange, onBack, onStudy }) {
  const isRemembered = category === "remembered";
  const isDue = category === "due";
  const title = isDue ? "Cần ôn tập" : isRemembered ? "Đã nhớ" : "Chưa nhớ";
  const words = isDue ? due : isRemembered ? remembered : unremembered;
  return <section className="vf-word-list-page" aria-labelledby="vf-word-list-title">
    <button type="button" className="vf-list-back" onClick={onBack}><ArrowLeft size={18} />Quay lại lật thẻ</button>
    <header className="vf-list-heading"><div><span className="vf-list-eyebrow">DANH SÁCH {itemLabel.toLocaleUpperCase("vi-VN")}</span><h1 id="vf-word-list-title">{title}</h1><p>{isDue ? `Các ${itemLabel} đến hạn cần ôn lại để không quên` : isRemembered ? `Những ${itemLabel} bạn đã nắm vững` : `Những ${itemLabel} bạn cần xem lại`}</p></div>{!isRemembered && <button type="button" className="vf-list-study" disabled={!words.length} onClick={onStudy}><Play size={20} />{isDue ? "Luyện tập ngay" : "Học tập ngay"}</button>}</header>
    <div className="vf-list-filters" aria-label="Lọc theo mức nhớ">
      <button type="button" aria-pressed={isRemembered} onClick={() => onCategoryChange("remembered")}><CircleCheck size={20} />Đã nhớ<span>{remembered.length}</span></button>
      <button type="button" aria-pressed={category === "unremembered"} onClick={() => onCategoryChange("unremembered")}><CircleHelp size={20} />Chưa nhớ<span>{unremembered.length}</span></button>
      <button type="button" aria-pressed={isDue} onClick={() => onCategoryChange("due")}><TrendingUp size={20} />Cần ôn tập<span>{due.length}</span></button>
    </div>
    <div className="vf-list-table-wrap"><table className="vf-list-table" aria-label={`${title} trong ${folderName}`}><thead><tr><th scope="col">{itemLabel.toLocaleUpperCase("vi-VN")}</th><th scope="col">NGHĨA</th><th scope="col">{itemLabel === "thành ngữ" ? "LOẠI" : "LOẠI TỪ"}</th></tr></thead><tbody>{words.map((word) => <tr key={word.id}><td><strong>{word.word}</strong>{word.phonetic && <span className="vf-list-phonetic">{word.phonetic}</span>}</td><td>{word.meaning}</td><td><PartOfSpeechBadge type={word.type} /></td></tr>)}</tbody></table>{!words.length && <p className="vf-list-empty"><span className="vf-list-empty-icon" aria-hidden="true">🗂️</span>{isDue ? `Không có ${itemLabel} nào đến hạn ôn tập.` : isRemembered ? `Chưa có ${itemLabel} nào được đánh dấu đã nhớ.` : `Bạn đã nhớ hết ${itemLabel} trong bộ này!`}</p>}</div>
  </section>;
}
