
const QuestionChip = ({ number, isAnswered = false, onClick }) => {
    return (
        <button
            title={`Câu ${number}`}
            onClick={onClick}
            className="shrink-0 rounded-[7px] flex items-center justify-center font-bold select-none transition-transform hover:-translate-y-[2px] w-[22px] h-[22px] text-[11px]"
            style={{
                border: '2px solid rgb(26,26,18)',
                background: isAnswered ? '#e8b13a' : '#ffffff',
                color: '#1a1a12',
                opacity: 1,
            }}
        >
            {number}
        </button>
    );
};

export default QuestionChip;