import QuestionChip from './QuestionChip';

const PartNavigation = ({
                            partNumber = 1,
                            questionCount = 13,
                            answeredCount = 0,
                            isActive = false,
                            onPartClick,
                            onQuestionClick,
                            answeredNumbers= [],
                            results = {}, // Chế độ xem lại: { [số câu]: "correct" | "wrong" }
                            startNumber = 1, // <-- THÊM DÒNG NÀY
                            questionNumbers // Số câu thật của part; đề có thể nhảy số (14, 16, 18...)
                        }) => {
    const partLabel = `Part ${partNumber}`;

    return (
        <div className="flex items-center gap-1 shrink-0" data-kk-part-active={isActive}>
            <button
                title={isActive ? partLabel : `Mở ${partLabel}`}
                onClick={onPartClick}
                className={`flex items-center gap-1.5 font-bold text-[11px] uppercase tracking-wide whitespace-nowrap rounded-[7px] px-2 py-[3px] transition-colors ${isActive ? '' : 'opacity-75 hover:opacity-100'}`}
                style={{background: isActive ? 'rgb(26,26,18)' : 'rgba(26,26,18,0.07)', color: isActive ? 'rgb(250,247,238)' : 'rgb(26,26,18)',}}>
                {partLabel}
                {!isActive && (
                    <span className="tabular-nums font-semibold opacity-75">
                        {answeredCount}/{questionCount}
                    </span>
                )}
            </button>

            {isActive && (
                <div className="kk-chips-in flex items-center gap-[3px]">
                    {(questionNumbers ?? Array.from({ length: questionCount }, (_, i) => i + startNumber)).map((n) => (
                        <QuestionChip
                            key={n}
                            number={n}
                            onClick={() => onQuestionClick?.(n)}
                            isAnswered={answeredNumbers.includes(n)}
                            result={results[n]}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default PartNavigation;