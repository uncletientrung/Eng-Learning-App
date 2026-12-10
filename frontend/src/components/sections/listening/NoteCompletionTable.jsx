import GapInput from "./GapInput";

const thClass = "px-4 py-2.5 text-left text-sm border-[2px] border-[rgba(26,26,18,0.28)]";
const tdClass = "px-5 py-3 text-[15px] border-[2px] border-[rgba(26,26,18,0.28)] align-top";

// [1], [2], ... là số blank tương đối trong mỗi Question.
// answers vẫn dùng số câu thực tế, giống ListeningExam và GapInput cũ.
function renderText(text, question, answers, onChange) {
    return String(text ?? "").split(/(\[\d+\])/g).map((piece, index) => {
        const match = piece.match(/^\[(\d+)\]$/);
        const number = Number(question.questionNumber) + Number(match?.[1]) - 1;
        if (!match || Number(match[1]) < 1 || !Number.isSafeInteger(number) || number < 1) return piece;
        return <GapInput key={index} qid={number} answers={answers} onChange={onChange} />;
    });
}

// Nếu questionText có bảng Markdown, lấy tiêu đề cột và từng hàng từ nội dung.
// Nếu chỉ có văn bản thường, hiển thị theo từng dòng note, không tự đoán cột.
const splitCells = line => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim());
function parseTable(text) {
    const lines = String(text ?? "").split(/\r?\n/).filter(line => line.trim());
    const start = lines.findIndex((line, i) => {
        if (!line.includes("|") || !lines[i + 1]?.includes("|")) return false;
        const headers = splitCells(line);
        const divider = splitCells(lines[i + 1]);
        return headers.length > 1 && headers.length === divider.length && divider.every(cell => /^:?-{3,}:?$/.test(cell));
    });
    if (start < 0) return null;
    const headers = splitCells(lines[start]);
    const rows = [];
    let i = start + 2;
    for (; i < lines.length; i++) {
        if (!lines[i].includes("|")) break;
        const cells = splitCells(lines[i]);
        if (cells.length !== headers.length) return null;
        rows.push(cells);
    }
    if (!rows.length) return null;
    return { before: lines.slice(0, start), headers, rows, after: lines.slice(i) };
}

const NoteCompletionTable = ({ questions = [], answers = {}, onChange, title }) => {
    if (!questions.length) return null;

    return (
        <div className="py-6 space-y-5">
            {questions.map(q => {
                const table = parseTable(q.questionText);
                const lines = String(q.questionText ?? "").split(/\r?\n/);
                return (
                    <div key={q.id ?? q.questionNumber} className="flex justify-center overflow-x-auto">
                        <table className="w-full max-w-6xl border-collapse border-[2.5px] border-[#1a1a12] bg-white rounded-sm">
                            {table ? (
                                <>
                                    <thead>
                                    {(title || table.before.length > 0) && (
                                        <tr>
                                            <th colSpan={table.headers.length} className={`${thClass} font-bold whitespace-pre-wrap`}>
                                                {title && <div>{title}</div>}
                                                {table.before.map((line, i) => <div key={i}>{renderText(line.replace(/^#{1,6}\s+/, ""), q, answers, onChange)}</div>)}
                                            </th>
                                        </tr>
                                    )}
                                    <tr>
                                        {table.headers.map((cell, i) => (
                                            <th key={i} className={thClass}>
                                                <span className="border-b-[2.5px] border-[#e8b13a] pb-0.5 font-bold">{renderText(cell, q, answers, onChange)}</span>
                                            </th>
                                        ))}
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {table.rows.map((row, i) => (
                                        <tr key={i}>
                                            {row.map((cell, j) => <td key={j} className={tdClass}>{renderText(cell, q, answers, onChange)}</td>)}
                                        </tr>
                                    ))}
                                    {table.after.length > 0 && <tr><td colSpan={table.headers.length} className={`${tdClass} whitespace-pre-wrap`}>{renderText(table.after.join("\n"), q, answers, onChange)}</td></tr>}
                                    </tbody>
                                </>
                            ) : (
                                <>
                                    <thead><tr><th className={thClass}>{title ?? "Notes"}</th></tr></thead>
                                    <tbody>
                                    {lines.map((line, i) => line.trim() ? (
                                        <tr key={i}>
                                            <td className={`${tdClass} whitespace-pre-wrap`}>
                                                {renderText(line.replace(/^#{1,6}\s+/, ""), q, answers, onChange)}
                                            </td>
                                        </tr>
                                    ) : null)}
                                    </tbody>
                                </>
                            )}
                        </table>
                    </div>
                );
            })}
        </div>
    );
};

export default NoteCompletionTable;
