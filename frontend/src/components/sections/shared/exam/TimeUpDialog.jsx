import { Link } from 'react-router-dom';

const buttonClass = 'px-5 py-2 rounded-[10px] border-[2.5px] border-[#1a1a12] font-bold text-[13px] transition-transform hover:-translate-y-[1px]';

// Hết giờ thi: đang tự nộp, nộp lỗi (cho nộp lại) hoặc chưa làm câu nào (không có gì để nộp).
const TimeUpDialog = ({ hasAnswers, submitting, error, listHref, onRetry, onRestart }) => {
    const failed = Boolean(error) && !submitting;
    const heading = !hasAnswers ? 'Hết giờ làm bài' : failed ? 'Hết giờ nhưng chưa nộp được bài' : 'Hết giờ làm bài, đang nộp bài';

    return (
        <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 font-['Space_Grotesk',sans-serif] backdrop-blur-sm"
            role="alertdialog"
            aria-modal="true"
            aria-label={heading}
        >
            <div className="w-full max-w-md overflow-hidden rounded-[18px] border-[3px] border-[#1a1a12] bg-[#faf7ee] text-[#1a1a12] shadow-[8px_8px_0_rgba(0,0,0,0.25)]">
                <h2 className="border-b-[3px] border-[#1a1a12] bg-[#e8b13a] px-6 py-4 text-lg font-bold">{heading}</h2>
                <div className="space-y-2 px-6 py-5 text-[14px] leading-relaxed" aria-live="polite">
                    {!hasAnswers ? (
                        <p>Bạn chưa trả lời câu nào nên lượt thi này không được lưu. Bạn có thể thi lại từ đầu.</p>
                    ) : failed ? (
                        <>
                            <p className="font-semibold text-red-700">{error}</p>
                            <p>Đáp án của bạn vẫn được giữ trên trình duyệt này. Hãy kiểm tra mạng rồi nộp lại.</p>
                        </>
                    ) : (
                        <p>Bài của bạn đang được nộp, vui lòng chờ trong giây lát.</p>
                    )}
                </div>
                {(!hasAnswers || failed) && (
                    <div className="flex flex-wrap justify-end gap-2 border-t-[3px] border-[#1a1a12] px-6 py-4">
                        <Link to={listHref} className={`${buttonClass} bg-[#faf7ee]`}>Về danh sách đề</Link>
                        <button
                            type="button"
                            autoFocus
                            onClick={hasAnswers ? onRetry : onRestart}
                            className={`${buttonClass} bg-[#5a7a3a] text-[#faf7ee]`}
                        >
                            {hasAnswers ? 'Nộp lại' : 'Thi lại từ đầu'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TimeUpDialog;
