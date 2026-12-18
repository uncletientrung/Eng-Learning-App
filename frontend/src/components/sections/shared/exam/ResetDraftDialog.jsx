import { History, RotateCcw, Play, Info } from "lucide-react";

export default function ResetDraftDialog({
                                             isOpen,
                                             skillName = "Reading",
                                             onResume,
                                             onReset
                                         }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="reset-draft-title"
                className="w-full max-w-[460px] rounded-[22px] border-[3px] border-[#1a1a12] bg-[#faf7ee] p-6 md:p-8 shadow-[0_7px_0_#1a1a12] font-['Space_Grotesk',sans-serif]"
            >

                {/* ICON */}
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[18px] border-[3px] border-[#1a1a12] bg-[#e8b13a] shadow-[0_3px_0_#1a1a12]">
                    <History size={32} strokeWidth={2.5} />
                </div>

                {/* TITLE */}
                <h2
                    id="reset-draft-title"
                    className="mb-3 text-center text-[28px] font-black leading-tight tracking-tight text-[#1a1a12]"
                >
                    Tiếp tục bài làm?
                </h2>

                {/* DESCRIPTION */}
                <p className="mb-6 text-center text-sm leading-relaxed text-[#1a1a12]/65">
                    Bạn vẫn còn một bài {skillName} chưa hoàn thành.
                    Bạn muốn tiếp tục hay bắt đầu lại từ đầu?
                </p>

                {/* WARNING */}
                <div className="mb-6 flex items-start gap-3 rounded-[12px] border-2 border-[#1a1a12] bg-[#f8e5bd] p-3">
                    <Info
                        size={20}
                        className="mt-0.5 shrink-0"
                    />

                    <p className="text-xs font-medium leading-relaxed text-[#1a1a12]/80">
                        Nếu làm lại từ đầu, toàn bộ đáp án và tiến độ
                        trước đó sẽ bị xóa.
                    </p>
                </div>

                {/* ACTION BUTTONS */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                    <button
                        type="button"
                        onClick={onReset}
                        className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#1a1a12] bg-white px-3 text-sm font-bold shadow-[0_3px_0_#1a1a12] transition-all hover:bg-[#f1eee5] active:translate-y-[3px] active:shadow-none"
                    >
                        <RotateCcw size={16} />
                        Làm lại từ đầu
                    </button>

                    <button
                        type="button"
                        onClick={onResume}
                        autoFocus
                        className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#1a1a12] bg-[#e8b13a] px-3 text-sm font-bold shadow-[0_3px_0_#1a1a12] transition-all hover:bg-[#f2c35b] active:translate-y-[3px] active:shadow-none"
                    >
                        <Play size={16} fill="currentColor" />
                        Tiếp tục làm bài
                    </button>

                </div>
            </div>
        </div>
    );
}