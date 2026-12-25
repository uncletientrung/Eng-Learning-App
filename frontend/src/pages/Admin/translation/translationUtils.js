export const statusNames = { DRAFT: "Bản nháp", PUBLISHED: "Công khai", HIDDEN: "Đã ẩn" };

// Danh sách chỉ bật/tắt hiển thị; chuyển về bản nháp thì vào trang chi tiết hoặc trang sửa.
export const nextStatus = (status) => (status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED");

export const isGraded = (submission) => submission.score !== null && submission.score !== undefined;
export const isPassed = (submission) => isGraded(submission) && submission.score >= 50;

export { fieldLabelClass, formatDate, infoListClass, longTextClass, pageHeaderClass } from "../../../components/admin/adminUtils";
