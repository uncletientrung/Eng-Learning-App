export async function uploadTestImage(file, type) {
    if (!file) return null;

    const response = await fetch(
        `/api/upload-image?filename=${encodeURIComponent(file.name)}&type=${encodeURIComponent(type)}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/octet-stream"
            },
            body: file
        }
    );

    const data = await response.json();

    if (!response.ok || !data.imageUrl) {
        throw new Error(
            data.message || "Upload hình ảnh thất bại"
        );
    }

    return data.imageUrl;
}