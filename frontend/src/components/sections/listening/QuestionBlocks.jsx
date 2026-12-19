export function QuestionImage({ src }) {
    return <img src={src} alt="Hình minh họa của câu hỏi" className="my-2 h-auto max-w-full rounded-lg border border-[#1a1a12]/20 bg-white" />;
}

export function Instruction({ children }) {
    return <p className="whitespace-pre-wrap py-1 italic text-[#1a1a12]/70">{children}</p>;
}

export function QuestionTable({ rows, renderCell = cell => cell }) {
    // Hàng đầu không có ô trống là hàng tiêu đề.
    const hasHeader = rows.length > 1 && !rows[0].some(cell => /\[\d+\]/.test(cell));
    return (
        <div className="my-2 overflow-x-auto">
            <table className="w-full border-collapse text-left">
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={i} className={hasHeader && i === 0 ? "bg-[#faf7ee] font-bold" : ""}>
                            {row.map((cell, j) => <td key={j} className="border border-[#1a1a12]/40 px-3 py-1.5 align-top">{renderCell(cell)}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
