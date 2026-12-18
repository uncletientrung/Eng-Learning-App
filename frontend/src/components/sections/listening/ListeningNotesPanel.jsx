import { useState } from "react";

// Khung bên trái khi làm bài Listening: tên Part và chỗ ghi nháp. Ghi chú không được nộp hay chấm điểm.
const ListeningNotesPanel = ({ part, title, testTitle, value, onChange, disabled = false, fontSize = 16 }) => {
    // Chỉ dùng trên điện thoại: thu gọn để nhường chỗ cho câu hỏi.
    const [isOpen, setIsOpen] = useState(false);

    return (
        <aside className="flex shrink-0 flex-col overflow-hidden rounded-[18px] border-[3px] border-[#1a1a12] bg-white shadow-[0_4px_0_rgba(0,0,0,0.15)] md:min-h-0 md:w-1/3">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 md:px-6 md:pb-0 md:pt-5">
                <div className="min-w-0">
                    <p className="truncate font-['Space_Grotesk'] text-[10.5px] font-bold uppercase leading-normal tracking-[0.14em] text-[rgba(26,26,18,0.45)]">
                        Part {part}{testTitle ? ` · ${testTitle}` : ""}
                    </p>
                    <h2 className="truncate text-[16px] font-bold leading-tight text-[#1a1a12] md:mt-1 md:whitespace-normal md:text-[22px]">
                        {title ?? "Listening"}
                    </h2>
                </div>
                <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls="listening-notes"
                    onClick={() => setIsOpen(open => !open)}
                    className="shrink-0 rounded-[9px] border-2 border-[#1a1a12] bg-white px-2.5 py-1 font-['Space_Grotesk'] text-[12px] font-bold md:hidden"
                >
                    {isOpen ? "Ẩn ghi chú" : "Ghi chú"}
                </button>
            </div>

            <div className={`min-h-0 flex-1 flex-col gap-1.5 px-4 pb-3 md:flex md:px-6 md:pb-6 md:pt-5 ${isOpen ? "flex" : "hidden"}`}>
                <label htmlFor="listening-notes" className="font-['Space_Grotesk'] text-[13px] font-bold text-[#1a1a12]">
                    Ghi chú nháp
                </label>
                <p className="font-['Space_Grotesk'] text-[11.5px] leading-normal text-[rgba(26,26,18,0.55)]">
                    Mỗi Part có ghi chú riêng, không tính vào bài nộp.
                </p>
                <textarea
                    id="listening-notes"
                    value={value}
                    onChange={event => onChange(event.target.value)}
                    disabled={disabled}
                    spellCheck={false}
                    placeholder="Ghi nhanh những gì bạn nghe được..."
                    className="h-28 w-full resize-none rounded-[12px] border-2 border-[rgba(26,26,18,0.2)] bg-[#faf7ee] px-3 py-2.5 leading-[1.6] text-[#1a1a12] outline-none transition-colors placeholder:text-[rgba(26,26,18,0.45)] focus:border-[#e8b13a] md:h-auto md:min-h-0 md:flex-1"
                    style={{ fontSize: `${fontSize}px` }}
                />
            </div>
        </aside>
    );
};

export default ListeningNotesPanel;
