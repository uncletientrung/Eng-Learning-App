import GapInput from "./GapInput";
import {Fragment} from "react";

const thClass = "px-4 py-2.5 text-left text-sm border-[2px] border-[rgba(26,26,18,0.28)]";
const tdClass = "px-5 py-3 text-[15px] border-[2px] border-[rgba(26,26,18,0.28)] align-top";


function renderText(text, question, answers, onChange) {
    return String(text ?? "")
        .split(/(\[1\])/g)
        .map((piece, index) => {
            if (piece !== "[1]") return piece;

            return (
                <GapInput
                    key={index}
                    qid={Number(question.questionNumber)}
                    answers={answers}
                    onChange={onChange}
                />
            );
        });
}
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

const NoteCompletionTable = ({
                                 questions = [],
                                 answers = {},
                                 onChange,
                                 title
                             }) => {
    if (!questions.length) return null;

    const items = questions.map(q => ({
        question: q,
        table: parseTable(q.questionText),
        lines: String(q.questionText ?? "").split(/\r?\n/)
    }));

    const columnCount = Math.max(
        1,
        ...items.map(item => item.table?.headers.length ?? 1)
    );

    return (
        <div className="py-6 space-y-5">
            <div className="flex justify-center overflow-x-auto">

                <table className="w-full max-w-6xl border-collapse border-[2.5px] border-[#1a1a12] bg-white rounded-sm">

                    {/* TIÊU ĐỀ CHUNG */}
                    <thead>
                    <tr>
                        <th
                            colSpan={columnCount}
                            className={thClass}
                        >
                            {title ?? "Notes"}
                        </th>
                    </tr>
                    </thead>

                    <tbody>
                    {items.map(({ question: q, table, lines }) => (
                        <Fragment key={q.id ?? q.questionNumber}>

                            {table ? (
                                <>
                                    {/* NỘI DUNG TRƯỚC BẢNG */}
                                    {table.before.map((line, i) => (
                                        <tr key={`before-${i}`}>
                                            <td
                                                colSpan={columnCount}
                                                className={`${tdClass} font-bold whitespace-pre-wrap`}
                                            >
                                                {renderText(
                                                    line.replace(/^#{1,6}\s*/, ""),
                                                    q,
                                                    answers,
                                                    onChange
                                                )}
                                            </td>
                                        </tr>
                                    ))}

                                    {/* TIÊU ĐỀ CỘT */}
                                    <tr>
                                        {table.headers.map((cell, i) => (
                                            <th
                                                key={i}
                                                className={thClass}
                                                colSpan={
                                                    i === table.headers.length - 1
                                                        ? columnCount - table.headers.length + 1
                                                        : 1
                                                }
                                            >
                                                    <span className="border-b-[2.5px] border-[#e8b13a] pb-0.5 font-bold">
                                                        {renderText(
                                                            cell,
                                                            q,
                                                            answers,
                                                            onChange
                                                        )}
                                                    </span>
                                            </th>
                                        ))}
                                    </tr>

                                    {/* CÁC HÀNG TRONG BẢNG */}
                                    {table.rows.map((row, i) => (
                                        <tr key={`row-${i}`}>
                                            {row.map((cell, j) => (
                                                <td
                                                    key={j}
                                                    className={tdClass}
                                                    colSpan={
                                                        j === row.length - 1
                                                            ? columnCount - row.length + 1
                                                            : 1
                                                    }
                                                >
                                                    {renderText(
                                                        cell,
                                                        q,
                                                        answers,
                                                        onChange
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}

                                    {/* NỘI DUNG SAU BẢNG */}
                                    {table.after.length > 0 && (
                                        <tr>
                                            <td
                                                colSpan={columnCount}
                                                className={`${tdClass} whitespace-pre-wrap`}
                                            >
                                                {renderText(
                                                    table.after.join("\n"),
                                                    q,
                                                    answers,
                                                    onChange
                                                )}
                                            </td>
                                        </tr>
                                    )}
                                </>
                            ) : (
                                /* NOTE DẠNG VĂN BẢN */
                                lines.map((line, i) =>
                                    line.trim() ? (
                                        <tr key={`line-${i}`}>
                                            <td
                                                colSpan={columnCount}
                                                className={`${tdClass} whitespace-pre-wrap ${
                                                    /^#{1,6}/.test(line.trim())
                                                        ? "font-bold"
                                                        : ""
                                                }`}
                                            >
                                                {renderText(
                                                    line.replace(/^#{1,6}\s*/, ""),
                                                    q,
                                                    answers,
                                                    onChange
                                                )}
                                            </td>
                                        </tr>
                                    ) : null
                                )
                            )}

                        </Fragment>
                    ))}
                    </tbody>

                </table>
            </div>
        </div>
    );
};

export default NoteCompletionTable;