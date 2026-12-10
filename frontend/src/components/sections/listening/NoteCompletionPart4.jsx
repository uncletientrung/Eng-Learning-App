import GapInput from "./GapInput";

function renderText(text, question, answers, onChange) {
    return String(text ?? "").split(/(\[\d+\])/g).map((piece, index) => {
        const match = piece.match(/^\[(\d+)\]$/);
        const number = Number(question.questionNumber) + Number(match?.[1]) - 1;
        if (!match || Number(match[1]) < 1 || !Number.isSafeInteger(number) || number < 1) return piece;
        return <GapInput key={index} qid={number} answers={answers} onChange={onChange} />;
    });
}

const NoteCompletionPart4 = ({ rangequestion,questions = [], answers = {}, onChange, title, instructions }) => {
    if (!questions.length) return null;

    return (
        <section className="space-y-3">
            {rangequestion && (
                <h4 className="text-[18px] font-bold text-[#1a1a12] leading-tight">
                    {rangequestion}
                </h4>
            )}

            <p className="text-[rgba(26,26,18,0.7)] text-[15px] mb-4 whitespace-pre-wrap">
                {instructions ?? "Complete the notes below."}
            </p>
            <div className="border-[2.5px] border-[#1a1a12] bg-white rounded-[14px] overflow-hidden text-[14px]">
                {title && (
                    <div className="text-center pt-2.5 pb-1 font-['Space_Grotesk'] text-[15px] font-bold text-[#1a1a12]">
                        {title}
                    </div>
                )}
                <div className="px-6 py-3 text-slate-800 leading-[2]">
                    {questions.map(q => {
                        const lines = String(q.questionText ?? "").split(/\r?\n/);
                        return (
                            <div key={q.id ?? q.questionNumber} className="mb-4 last:mb-0">
                                {lines.map((line, i) => {
                                    if (!line.trim()) return <div key={i} className="h-2" />;
                                    // Tiêu đề: # Heading hoặc **Heading**; dòng đầu không có blank
                                    // cũng có thể là tiêu đề như Historical background.
                                    const heading = line.match(/^\s*#{1,6}\s+(.+)$/) ?? line.match(/^\s*\*\*(.+)\*\*\s*$/);
                                    const bullet = line.match(/^\s*[-*•]\s+(.+)$/);
                                    const firstHeading = i === 0 && lines.length > 1 && !bullet && !/\[\d+\]/.test(line) && !/[.!?:]$/.test(line.trim());
                                    if (heading || firstHeading) {
                                        return <div key={i} className="py-1"><strong className="font-bold">{renderText(heading?.[1] ?? line, q, answers, onChange)}</strong></div>;
                                    }
                                    if (bullet) {
                                        return (
                                            <div key={i} className="flex gap-2 items-baseline py-1">
                                                <span className="shrink-0 text-slate-600 leading-[1.9]">•</span>
                                                <span className="flex-1 whitespace-pre-wrap">{renderText(bullet[1], q, answers, onChange)}</span>
                                            </div>
                                        );
                                    }
                                    return <div key={i} className="py-1 whitespace-pre-wrap">{renderText(line, q, answers, onChange)}</div>;
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default NoteCompletionPart4;
