import QuestionReview from "../../shared/review/QuestionReview.jsx";

const OPTIONS = ['YES', 'NO', 'NOT GIVEN'];

const YesNoNGQuestions = ({
                              question,
                              answers = {},
                              onAnswerChange,
                              fontFamily,
                              fontSize,
                              reviewMode = false,
                              reviewData = {}
                          }) => {
    const start = question[0]?.questionNumber;
    const end = question[question.length - 1]?.questionNumber;

    const textStyle = {
        fontFamily: `"${fontFamily}", serif`,
        fontSize: `${fontSize}px`
    };

    return (
        <div className="anchor-hl-note">
            <div className="mb-1.5 text-[#1a1a12] font-['Space_Grotesk'] text-[22px] font-bold leading-tight [&_*]:!my-0">
                <p>
                    <strong>Questions {start}–{end}</strong>
                </p>
            </div>

            {/* Instructions */}
            <div
                className="mb-5 leading-[1.55] text-[#1a1a12]/70 [&_strong]:text-[#1a1a12]"
                style={textStyle}
            >
                <p className="my-[1.14em]">
                    Do the following statements agree with the claims of the writer?
                </p>
                <p className="my-[1.14em]">
                    In boxes {start}–{end} on your answer sheet, write<br />
                    <strong className="text-black font-semibold">YES</strong>&nbsp;&nbsp;if the statement agrees with the claims of the writer<br />
                    <strong className="text-black font-semibold">NO</strong>&nbsp;&nbsp;if the statement contradicts the claims of the writer<br />
                    <strong className="text-black font-semibold">NOT GIVEN</strong>&nbsp;&nbsp;if it is impossible to say what the writer thinks about this
                </p>
            </div>

            <div className="flex flex-col gap-4">
                {question.map((q) => {
                    const num = q.questionNumber;

                    return (
                        <div
                            key={q.id}
                            id={`question-${num}`}
                            className="group"
                            style={{ scrollMarginTop: 80 }}
                        >
                            <div className="flex gap-2.5 mb-2.5">
                                {/* Number box */}
                                <div className="shrink-0 flex items-center justify-center min-w-[26px] h-[26px] border-[2.5px] border-[#1a1a12] bg-white rounded-[7px] font-['Space_Grotesk'] text-[13px] font-bold text-[#1a1a12]">
                                    {num}
                                </div>

                                {/* Question Text */}
                                <div
                                    className="flex-1 leading-[1.5] text-[#1a1a12] pt-0.5"
                                    style={textStyle}
                                >
                                    {q.questionText}
                                </div>

                                <button className="ml-auto h-fit opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width={24}
                                        height={24}
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="w-4 h-4"
                                        aria-hidden="true"
                                    >
                                        <path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 0-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />
                                    </svg>
                                </button>
                            </div>

                            {/* Answer Options */}
                            <div>
                                <ul className="ml-0 md:ml-9 flex flex-wrap gap-x-4 gap-y-1 list-none">
                                    {OPTIONS.map((opt) => (
                                        <li key={opt}>
                                            <label className="cursor-pointer select-text text-[#1a1a12] rounded-[10px] items-center gap-[9px] px-2.5 py-1.5 transition-colors flex hover:bg-[#1a1a12]/10">
                                                <input
                                                    type="radio"
                                                    name={`q-exam-${q.id}`}
                                                    value={opt}
                                                    checked={answers[q.id] === opt}
                                                    disabled={reviewMode}
                                                    onChange={() =>
                                                        onAnswerChange(q.id, opt)
                                                    }
                                                    className="appearance-none border-[2.5px] border-[#1a1a12] cursor-pointer bg-[#faf7ee] rounded-full flex-none w-[20px] h-[20px] m-0 relative checked:bg-[#1a1a12] checked:after:content-[''] checked:after:absolute checked:after:inset-[4px] checked:after:bg-[#e8b13a] checked:after:rounded-full"
                                                />

                                                <span
                                                    className="font-semibold leading-[1.5]"
                                                    style={textStyle}
                                                >
                                                    {opt}
                                                </span>
                                            </label>
                                        </li>
                                    ))}
                                </ul>
                                {reviewMode && (
                                    <QuestionReview review={reviewData[q.id]} />
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default YesNoNGQuestions;