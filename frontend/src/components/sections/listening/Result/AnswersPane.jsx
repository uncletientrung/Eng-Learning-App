
const AnswerItem = ({ item }) => {
    return (
        <div data-aq={item.q}>
            <div className={`px-4 py-3 rounded-xl border-2 cursor-pointer transition-all bg-white ${item.isCorrect ? 'border-emerald-100 hover:border-emerald-200' : 'border-red-100 hover:border-red-200'}`}>
                <div className="flex items-center gap-3">
                    <div className="shrink-0">
                        {item.isCorrect ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-emerald-500">
                                <path d="M21.801 10A10 10 0 1 1 17 3.335"></path>
                                <path d="m9 11 3 3L22 4"></path>
                            </svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-red-500">
                                <circle cx="12" cy="12" r="10"></circle>
                                <path d="m15 9-6 6"></path>
                                <path d="m9 9 6 6"></path>
                            </svg>
                        )}
                    </div>
                    <span className="text-xs font-black text-slate-400 w-6 shrink-0">Q{item.q}</span>
                    <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
            <span className="shrink-0 text-[9px] font-black uppercase tracking-wider leading-none text-slate-500 bg-slate-100 border border-slate-200 rounded px-1.5 py-1">
              {item.type}
            </span>

                        {item.isCorrect ? (
                            <span className="text-xs font-bold text-emerald-600">{item.correctAns}</span>
                        ) : (
                            <>
                                <span className="text-xs text-red-500 line-through font-medium">{item.userAns}</span>
                                <span className="text-slate-300 text-xs">→</span>
                                <span className="text-xs font-bold text-emerald-700">{item.correctAns}</span>
                            </>
                        )}
                    </div>
                </div>
                <p className="mt-1.5 pl-8 text-[13px] leading-snug text-slate-500">{item.context}</p>
            </div>
        </div>
    );
};

const AnswersPane = ({userListeningAnswers}) => {
    const ANSWERS = userListeningAnswers.map(a => ({
        id: a.id,
        q: a.questionNumber,
        type: a.questionType,
        isCorrect: a.isCorrect,
        userAns: a.userAnswer || "Chưa trả lời",
        correctAns: a.listeningFillBlankAnswerDtos?.length > 0
            ? a.listeningFillBlankAnswerDtos[0].correctAnswer
            : a.correctAnswer,
        context: a.script
    })).sort((a, b) => a.q - b.q);



    return (
        <div className="block flex-1 min-w-0 overflow-y-auto bg-slate-50 px-4 md:px-6 py-6 md:py-8 space-y-8">
            <div className="space-y-2">
                {ANSWERS.map(item => (
                    <AnswerItem key={item.id} item={item} />
                ))}
            </div>
        </div>
    );
};

export default AnswersPane;