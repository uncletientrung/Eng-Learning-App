export const IELTS_CRITERIA = {
  TASK_ACHIEVEMENT: { name: "Task Achievement", meaning: "Mức độ hoàn thành yêu cầu đề" },
  TASK_RESPONSE: { name: "Task Response", meaning: "Mức độ trả lời đúng yêu cầu đề" },
  COHERENCE_COHESION: { name: "Coherence & Cohesion", meaning: "Tính mạch lạc và liên kết" },
  LEXICAL_RESOURCE: { name: "Lexical Resource", meaning: "Vốn từ vựng" },
  FLUENCY_COHERENCE: { name: "Fluency & Coherence", meaning: "Độ trôi chảy và mạch lạc" },
  PRONUNCIATION: { name: "Pronunciation", meaning: "Phát âm" },
  GRAMMAR: { name: "Grammatical Range & Accuracy", meaning: "Độ đa dạng và chính xác của ngữ pháp" },
  GRAMMAR_ACCURACY: { name: "Grammatical Range & Accuracy", meaning: "Độ đa dạng và chính xác của ngữ pháp" },
};

export function getIeltsCriterion(code) {
  return IELTS_CRITERIA[code] ?? { name: code.replaceAll("_", " "), meaning: "" };
}
