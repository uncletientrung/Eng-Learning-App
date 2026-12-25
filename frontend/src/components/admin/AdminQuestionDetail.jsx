import { Check } from "lucide-react";
import AdminModal from "./AdminModal";
import { infoListClass, longTextClass } from "./adminUtils";

function Answers({ items, emptyText }) {
  if (!items.length) return <p className="text-[15px] text-(--am-muted)">{emptyText}</p>;
  return (
    <ul className="m-0 grid list-none gap-2 p-0">
      {items.map((item, index) => (
        <li key={index} className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 ${item.isCorrect ? "border-emerald-300 bg-emerald-50" : "border-(--am-line)"}`}>
          <span className="admin-badge shrink-0">{item.key}</span>
          <span className="min-w-0 flex-1 self-center [overflow-wrap:anywhere]">{item.text}</span>
          {item.isCorrect && <Check size={18} className="shrink-0 self-center" role="img" aria-label="Đáp án đúng" />}
        </li>
      ))}
    </ul>
  );
}

// Hộp thoại xem một câu hỏi Reading hoặc Listening. blanks: null khi là câu chọn đáp án.
export default function AdminQuestionDetail({ number, question, typeLabel, blanks, options, onClose }) {
  const choices = [...options]
    .sort((a, b) => String(a.optionKey).localeCompare(String(b.optionKey)))
    .map((option) => ({ key: option.optionKey, text: option.optionText, isCorrect: option.isCorrect }));

  return (
    <AdminModal title={`Câu ${number}`} className="max-w-xl" onClose={onClose}>
      <div className="grid gap-5 [&_h3]:mb-2 [&_h3]:text-[16px] [&_h3]:font-extrabold">
        <dl className={infoListClass}>
          <dt>ID</dt><dd>#{question.id}</dd>
          <dt className="self-center">Loại</dt><dd>{typeLabel}</dd>
        </dl>
        <div><h3>Nội dung</h3><div className={longTextClass}>{question.questionText || "—"}</div></div>
        <div>
          <h3>{blanks ? "Đáp án điền từ" : "Lựa chọn đáp án"}</h3>
          <Answers items={blanks ?? choices} emptyText={blanks ? "Chưa có đáp án." : "Chưa có lựa chọn."} />
        </div>
        <div><h3>Giải thích</h3><div className={longTextClass}>{question.explanation || "Không có giải thích cho câu hỏi này."}</div></div>
        <div className="flex justify-end"><button type="button" className="admin-button" onClick={onClose}>Đóng</button></div>
      </div>
    </AdminModal>
  );
}
