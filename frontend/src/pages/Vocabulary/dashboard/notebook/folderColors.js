export const FOLDER_COLORS = ["#e99000", "#4c70aa", "#3d9f87", "#cb529d", "#8c59ce", "#607c2e", "#c56636", "#428da9", "#df9e10"];

export function getFolderColor(folder) {
  if (FOLDER_COLORS.includes(folder.color)) return folder.color;
  let hash = 0;
  for (const character of folder.id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return FOLDER_COLORS[hash % FOLDER_COLORS.length];
}

export function nextFolderColor(folders) {
  const counts = FOLDER_COLORS.map((color) => folders.filter((folder) => getFolderColor(folder) === color).length);
  return FOLDER_COLORS[counts.indexOf(Math.min(...counts))];
}

const folderArtwork = {
  "Môi trường & Sinh thái": ["rgb(196, 155, 255)", "forest"],
  "Khoa học & Công nghệ": ["rgb(159, 211, 239)", "tech"],
  "Xã hội & Văn hóa": ["rgb(191, 230, 195)", "people"],
  "Lịch sử & Khảo cổ học": ["rgb(255, 122, 61)", "ruins"],
  "Kinh tế & Kinh doanh": ["rgb(255, 186, 59)", "business"],
  "Sức khỏe & Y tế": ["rgb(133, 135, 248)", "doctor"],
  "Giáo dục & Tâm lý học": ["rgb(255, 158, 193)", "students"],
  "Đô thị & Kiến trúc": ["rgb(134, 220, 203)", "city"],
  "Truyền thông & Báo chí": ["rgb(196, 155, 255)", "news"],
  "Vấn đề Toàn cầu": ["rgb(159, 211, 239)", "earth"],
  "Nghệ thuật & Giải trí": ["rgb(191, 230, 195)", "concert"],
};

export function getFolderArtwork(folder) {
  const [background, image] = folderArtwork[folder.name] || ["rgb(191, 230, 195)", null];
  return { background, image: folder.imageURL || (image ? `https://media.theieltsdictionary.com/dashboard/vocab-v1/${image}.webp` : null) };
}
