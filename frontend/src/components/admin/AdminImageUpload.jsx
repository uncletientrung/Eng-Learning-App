import { Upload } from "lucide-react";

export default function AdminImageUpload({ imageFile, imageInput, onChange, accept = "image/jpeg,image/png,image/webp", formats = "JPEG, PNG hoặc WebP" }) {
  return (
    <span className="
      admin-upload flex w-full cursor-pointer items-center justify-center gap-2 px-3 py-2 text-center
      focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#4f7cf7]
    ">
      <input
        className="sr-only"
        ref={imageInput}
        type="file"
        accept={accept}
        onChange={onChange}
      />
      <Upload size={17} className="shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-all">
        {imageFile ? `Đổi ảnh: ${imageFile.name}` : `Tải ảnh lên (${formats}; tối đa 5 MB.)`}
      </span>
    </span>
  );
}
