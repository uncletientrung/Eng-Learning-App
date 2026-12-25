import { getImageUrl } from "../../utils/imageUtils";

export function getAdminImageSrc(imageUrl) {
  if (!imageUrl) return null;
  if (/^(https?:)?\/\//i.test(imageUrl) || imageUrl.startsWith("/")) return imageUrl;
  return getImageUrl(imageUrl) || imageUrl;
}

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

export function formatDate(value) {
  const date = new Date(value ?? NaN);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

export const pageHeaderClass = `
  mb-[22px] flex items-start justify-between gap-4
  max-[760px]:mb-4 max-[760px]:items-stretch max-[760px]:flex-col
`;
export const infoListClass = `
  m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-[14px] gap-y-2
  text-[14px] max-[760px]:grid-cols-1 max-[760px]:gap-y-[3px]
  [&_dt]:text-(--am-muted) [&_dd]:m-0 [&_dd]:min-w-0
  [&_dd]:[overflow-wrap:anywhere] [&_dd]:font-extrabold
`;
export const longTextClass = "whitespace-pre-wrap break-words text-[15px] leading-[1.75] text-(--am-ink)";
export const fieldLabelClass = "grid content-start gap-[6px] text-[14px] font-extrabold text-(--am-ink)";
