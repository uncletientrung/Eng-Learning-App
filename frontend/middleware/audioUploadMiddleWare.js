import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export default function audioUploadMiddleware() {
    return {
        name: "audio-upload-middleware",

        configureServer(server) {
            server.middlewares.use(
                "/api/upload-audio",
                async (req, res) => {

                    res.setHeader(
                        "Content-Type",
                        "application/json"
                    );

                    if (req.method !== "POST") {
                        res.statusCode = 405;
                        return res.end(JSON.stringify({
                            message: "Method not allowed"
                        }));
                    }

                    // Chỉ nhận request từ chính Vite localhost
                    if (
                        req.headers.origin !==
                        `http://${req.headers.host}`
                    ) {
                        res.statusCode = 403;
                        return res.end(JSON.stringify({
                            message: "Origin không hợp lệ"
                        }));
                    }

                    try {
                        const url = new URL(
                            req.url,
                            "http://localhost"
                        );

                        const originalName =
                            url.searchParams.get("filename") || "";

                        const extension = path.extname(
                            originalName
                        ).toLowerCase();

                        const allowed = [
                            ".mp3", ".wav", ".m4a", ".ogg"
                        ];

                        if (!allowed.includes(extension)) {
                            res.statusCode = 400;
                            return res.end(JSON.stringify({
                                message: "File không hợp lệ"
                            }));
                        }

                        const maxSize = 50 * 1024 * 1024;
                        const length = Number(
                            req.headers["content-length"]
                        );

                        if (
                            !Number.isInteger(length) ||
                            length <= 0 ||
                            length > maxSize
                        ) {
                            res.statusCode = 400;
                            return res.end(JSON.stringify({
                                message: "File rỗng hoặc vượt quá 50MB"
                            }));
                        }

                        // Đọc dữ liệu binary
                        const chunks = [];

                        for await (const chunk of req) {
                            chunks.push(chunk);
                        }

                        const buffer = Buffer.concat(chunks);

                        if (buffer.length !== length) {
                            throw new Error("File không đầy đủ");
                        }

                        // Tạo thư mục audio
                        const folder = path.join(
                            server.config.publicDir,
                            "audio"
                        );

                        await fs.mkdir(folder, {
                            recursive: true
                        });

                        // Tạo tên file duy nhất
                        const fileName =
                            `${randomUUID()}${extension}`;

                        const filePath = path.join(
                            folder,
                            fileName
                        );

                        // Lưu file vào public/audio
                        await fs.writeFile(filePath, buffer, {
                            flag: "wx"
                        });

                        res.statusCode = 200;

                        return res.end(JSON.stringify({
                            audioUrl: `/audio/${fileName}`
                        }));

                    } catch (error) {

                        console.error(error);

                        res.statusCode = 500;

                        return res.end(JSON.stringify({
                            message: "Không thể lưu file audio"
                        }));
                    }
                }
            );
        }
    };
}