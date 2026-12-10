import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export default function imageUploadMiddleware() {
    return {
        name: "image-upload-middleware",

        configureServer(server) {
            server.middlewares.use(
                "/api/upload-image",
                async (req, res) => {
                    res.setHeader("Content-Type", "application/json");

                    const respond = (status, data) => {
                        res.statusCode = status;
                        res.end(JSON.stringify(data));
                    };

                    if (req.method !== "POST") {
                        return respond(405, {
                            message: "Method not allowed"
                        });
                    }

                    if (
                        req.headers.origin !==
                        `http://${req.headers.host}`
                    ) {
                        return respond(403, {
                            message: "Origin không hợp lệ"
                        });
                    }

                    try {
                        const url = new URL(
                            req.url,
                            "http://localhost"
                        );

                        const originalName =
                            url.searchParams.get("filename") || "";

                        const type =
                            url.searchParams.get("type");

                        if (!["listening", "reading"].includes(type)) {
                            return respond(400, {
                                message: "Loại đề không hợp lệ"
                            });
                        }

                        const extension = path.extname(
                            originalName
                        ).toLowerCase();

                        const allowed = [
                            ".jpg", ".jpeg", ".png", ".webp"
                        ];

                        if (!allowed.includes(extension)) {
                            return respond(400, {
                                message: "File ảnh không hợp lệ"
                            });
                        }

                        const maxSize = 5 * 1024 * 1024;
                        const chunks = [];
                        let size = 0;

                        for await (const chunk of req) {
                            size += chunk.length;

                            if (size > maxSize) {
                                return respond(413, {
                                    message: "Ảnh vượt quá 5MB"
                                });
                            }

                            chunks.push(chunk);
                        }

                        const buffer = Buffer.concat(chunks);

                        if (!buffer.length) {
                            return respond(400, {
                                message: "File ảnh rỗng"
                            });
                        }

                        const isPng = buffer.subarray(0, 8)
                            .equals(Buffer.from("89504e470d0a1a0a", "hex"));

                        const isJpeg = buffer.subarray(0, 3)
                            .equals(Buffer.from("ffd8ff", "hex"));

                        const isWebp =
                            buffer.toString("ascii", 0, 4) === "RIFF" &&
                            buffer.toString("ascii", 8, 12) === "WEBP";

                        const valid =
                            (extension === ".png" && isPng) ||
                            ([".jpg", ".jpeg"].includes(extension) && isJpeg) ||
                            (extension === ".webp" && isWebp);

                        if (!valid) {
                            return respond(400, {
                                message: "Nội dung file ảnh không hợp lệ"
                            });
                        }

                        const folder = path.join(
                            server.config.publicDir,
                            "images",
                            type
                        );

                        await fs.mkdir(folder, {
                            recursive: true
                        });

                        const fileName =
                            `${randomUUID()}${extension}`;

                        await fs.writeFile(
                            path.join(folder, fileName),
                            buffer,
                            { flag: "wx" }
                        );

                        return respond(200, {
                            imageUrl: `/images/${type}/${fileName}`
                        });

                    } catch (error) {
                        console.error(error);

                        return respond(500, {
                            message: "Không thể lưu hình ảnh"
                        });
                    }
                }
            );
        }
    };
}