// Nội dung câu hỏi ngoài chữ thường còn có: dòng "> " là hướng dẫn, "![](đường dẫn)" là hình,
// các dòng "| a | b |" liền nhau là một bảng.
const IMAGE = /^\s*!\[[^\]]*\]\(([^)\s]+)\)\s*$/;

export function toBlocks(text) {
    const blocks = [];
    String(text ?? "").split(/\r?\n/).forEach(line => {
        const image = line.match(IMAGE);
        if (image) blocks.push({ type: "image", src: image[1] });
        else if (/^\s*\|.*\|\s*$/.test(line)) {
            const cells = line.trim().slice(1, -1).split("|").map(cell => cell.trim());
            const last = blocks.at(-1);
            if (last?.type === "table") last.rows.push(cells);
            else blocks.push({ type: "table", rows: [cells] });
        } else if (/^\s*>/.test(line)) blocks.push({ type: "instruction", text: line.replace(/^\s*>\s*/, "") });
        else blocks.push({ type: "text", text: line });
    });
    return blocks;
}
