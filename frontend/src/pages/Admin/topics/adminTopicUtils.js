export const TOPIC_MODULES = [
  { value: "WRITING", label: "Writing" },
  { value: "SPEAKING", label: "Speaking" },
  { value: "VOCABULARY", label: "Vocabulary" },
  { value: "IDIOM", label: "Idioms" },
];

export function moduleLabel(moduleType) {
  return TOPIC_MODULES.find((module) => module.value === moduleType)?.label || moduleType;
}

const usageLabels = [
  ["writing", "Đề Writing"],
  ["speaking", "Đề Speaking"],
  ["vocabulary", "Từ vựng"],
  ["idioms", "Thành ngữ"],
  ["reading", "Đề Reading"],
  ["listening", "Đề Listening"],
  ["translation", "Đề Translation"],
];

export function getUsageParts(usage) {
  return usageLabels
    .map(([key, label]) => ({ key, label, count: usage?.[key] ?? 0 }))
    .filter((part) => part.count > 0);
}

export function getUsageTotal(usage) {
  return usageLabels.reduce((total, [key]) => total + (usage?.[key] ?? 0), 0);
}

export const topicButtonClass = {
  primary: "admin-button is-primary",
  outline: "admin-button",
  danger: "admin-button is-danger",
};

export const topicFieldClass = "admin-field";
