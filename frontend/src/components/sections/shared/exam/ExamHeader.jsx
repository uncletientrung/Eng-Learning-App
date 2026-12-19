// ============================================================
// ExamHeader.jsx
// ============================================================
import { useState, useEffect } from 'react';
import PartNavigation from './PartNavigation';
import { Link } from "react-router-dom";

import { isQuestionAnswered } from '../../../../utils/readingGrader.js';
import { getCoveredNumbers } from '../../../../utils/questionNumbers.js';
import { IconMaximize, IconMinimize} from '../icons.jsx';


const ExamHeader = ({
                        testId,
                        answers = {},
                        fontFamily,
                        setFontFamily,
                        fontSize,
                        setFontSize,
                        timeSeconds = null, // null: không giới hạn giờ, không hiện đồng hồ
                        currentPart,
                        onPartChange,
                        onSubmit,
                        parts = [],
                        submitting = false,
                        disabled = false,
                        reviewMode = false,
                        reviewData = {},
                        backTo,
                        resultTo,
                        resultState,
                        children // hàng phụ dưới thanh công cụ (trình phát audio của Listening)
                    }) => {
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        const onChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', onChange);
        return () => document.removeEventListener('fullscreenchange', onChange);
    }, []);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    };

    const formatTime = (secs) => {
        const m = Math.floor(secs / 60);
        const s = Math.floor(secs % 60);
        return `${m}:${s.toString().padStart(2, "0")}`;
    };

    return (
        <header
            className="flex flex-col shrink-0 z-30 overflow-hidden"
            style={{
                background: 'rgb(255,255,255)',
                border: '3px solid rgb(26,26,18)',
                borderRadius: '18px',
                boxShadow: 'rgba(0,0,0,0.15) 0px 4px 0px',
            }}
        >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 px-3 md:px-4 py-2">
                {/* Nút quay lại */}
                <Link
                    className="w-[34px] h-[34px] shrink-0 flex items-center justify-center rounded-[9px] bg-white hover:bg-[#e8b13a] transition-colors"
                    title={reviewMode ? "Quay lại" : "Quay lại danh sách"}
                    to={backTo ?? `/reading/exam/${testId}`}
                    style={{ border: '2.5px solid rgb(26,26,18)' }}
                >
                    {/* Giữ nguyên SVG cũ */}

                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width={24}
                        height={24}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="lucide lucide-arrow-left w-4 h-4"
                        aria-hidden={true}
                    >
                        <path d="m12 19-7-7 7-7" />
                        <path d="M19 12H5" />
                    </svg>
                </Link>

                {reviewMode && (
                    <span className="shrink-0 rounded-[9px] border-[2.5px] border-[#1a1a12] bg-[#ffd6e0] px-2.5 py-[5px] text-[12px] font-bold">
                        Xem lại bài làm
                    </span>
                )}

                {/* Part Navigation */}
                <div className="order-last w-full lg:order-none lg:w-auto lg:flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto py-[3px]">
                    {parts.map((part, index) => {
                        const numbered = part.questions.flatMap(question =>
                            getCoveredNumbers(question, part.questions).map(number => ({ number, question })));
                        const answeredNumbers = numbered
                            .filter(({ question }) => isQuestionAnswered(question, answers[question.id]))
                            .map(({ number }) => number);
                        const answeredCount = answeredNumbers.length;

                        return (
                            <div key={part.id} className="flex items-center gap-1 shrink-0">
                                {index > 0 && (
                                    <span className="shrink-0 w-[2px] h-[22px] mx-0.5 rounded-full bg-[rgba(26,26,18,0.3)]" />
                                )}
                                <PartNavigation
                                    partNumber={part.id}
                                    questionCount={numbered.length}
                                    questionNumbers={numbered.map(({ number }) => number)}
                                    answeredCount={answeredCount}
                                    answeredNumbers={answeredNumbers}
                                    results={reviewMode ? Object.fromEntries(
                                        numbered
                                            .filter(({ question }) => reviewData[question.id])
                                            .map(({ number, question }) => [number, reviewData[question.id].isCorrect ? "correct" : "wrong"])
                                    ) : undefined}
                                    isActive={currentPart === part.id}
                                    onPartClick={() => onPartChange?.(part.id)}
                                    onQuestionClick={(n) => {
                                        const el = document.getElementById(`question-${numbered.find(item => item.number === n)?.question.questionNumber}`);
                                        if (el)
                                        {
                                            el.scrollIntoView({
                                                behavior: "smooth",
                                                block: "center",
                                            });
                                            const input = el.querySelector('input[type="text"]');

                                            input?.focus({ preventScroll: true });
                                       }
                                    }}
                                />
                            </div>
                        );
                    })}
                </div>

                {/* Tools: font size, fullscreen, timer, submit */}
                <div className="flex flex-1 lg:flex-none min-w-0 items-center gap-2 overflow-x-auto ml-auto">
                    <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)} className="shrink-0 max-w-[108px] text-[#1a1a12] border-2 border-[#1a1a12] cursor-pointer bg-white rounded-[7px] p-1 text-[11px] font-semibold outline-none">
                        <option value="Source Serif 4">Source Serif</option>
                        <option value="Lora">Lora</option>
                    </select>

                    <select value={fontSize} onChange={(e) => setFontSize?.(Number(e.target.value))} className="shrink-0 max-w-[64px] text-[#1a1a12] border-2 border-[#1a1a12] cursor-pointer bg-white rounded-[7px] p-1 text-[11px] font-semibold outline-none">
                        {[14, 15, 16, 17, 18, 19, 21, 23].map((s) => (
                            <option key={s} value={s}>
                                {s}px
                            </option>
                        ))}
                    </select>

                    <button
                        onClick={toggleFullscreen}
                        title={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
                        className="hidden md:flex w-[32px] h-[32px] shrink-0 items-center justify-center rounded-[9px] bg-white hover:bg-[#e8b13a] transition-colors border-[2.5px] border-[#1a1a12]"
                    >
                        {isFullscreen ? <IconMinimize /> : <IconMaximize />}
                    </button>

                    {!reviewMode && timeSeconds != null && <div className="flex shrink-0 items-center gap-1.5 text-[12px] font-semibold bg-white rounded-[9px] px-2.5 py-[5px] whitespace-nowrap border-[2.5px] border-[#1a1a12]">
                        <span className="w-[7px] h-[7px] rounded-full bg-[#3f6b2c]" />
                        {formatTime(timeSeconds)}
                    </div>}

                    {reviewMode ? (
                        <Link to={resultTo} state={resultState} className="shrink-0 rounded-[9px] px-4 py-[7px] font-bold text-[13px] whitespace-nowrap bg-[#e8b13a] text-[#1a1a12] border-[2.5px] border-[#1a1a12]">
                            Xem kết quả
                        </Link>
                    ) : (
                        <button className="shrink-0 rounded-[9px] px-4 py-[7px] font-bold text-[13px] whitespace-nowrap bg-[#e8b13a] text-[#1a1a12] border-[2.5px] border-[#1a1a12]" onClick={onSubmit} disabled={disabled || submitting}>
                            Kiểm Tra
                        </button>
                    )}
                </div>
            </div>
            {children}
        </header>
    );
};

export default ExamHeader;