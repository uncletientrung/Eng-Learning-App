import { isReviewDue, reviewDate, useVocabularyProgress } from "./flashcardProgress";
import { useIdiomProgress } from "./idiomProgress";

export function useDueFolders({ forNotifications = false } = {}) {
  const { progress, loading, error } = useVocabularyProgress();
  const now = new Date();
  const today = reviewDate(now);
  const folders = new Map();
  for (const entry of Object.values(progress)) {
    if (!isReviewDue(entry, now) ||
      (forNotifications && (!entry.lastReviewedAt || entry.lastReviewedAt >= today))) continue;
    const { word } = entry;
    if (!folders.has(word.topicId)) folders.set(word.topicId, {
      id: word.topicId, name: entry.setName, wordCount: entry.wordCount, dueWords: [], signatures: [],
    });
    const folder = folders.get(word.topicId);
    folder.dueWords.push(word);
    folder.signatures.push([word.id, entry.lastReviewedAt, entry.nextReviewAt, entry.status]);
  }
  return { loading, error, folders: [...folders.values()].map(({ signatures, ...folder }) => ({
    ...folder, signature: JSON.stringify(signatures),
  })) };
}

export function useDueIdiomTopics({ forNotifications = false } = {}) {
  const { progress, loading, error } = useIdiomProgress();
  const now = new Date();
  const today = reviewDate(now);
  const topics = new Map();
  for (const entry of Object.values(progress)) {
    if (!isReviewDue(entry, now) ||
      (forNotifications && (!entry.lastReviewedAt || entry.lastReviewedAt >= today))) continue;
    const { idiom } = entry;
    if (!topics.has(idiom.topicId)) topics.set(idiom.topicId, { id: idiom.topicId, name: entry.topicName, idioms: [], signatures: [] });
    const topic = topics.get(idiom.topicId);
    topic.idioms.push(idiom);
    topic.signatures.push([idiom.id, entry.lastReviewedAt, entry.nextReviewAt, entry.status]);
  }
  return { loading, error, topics: [...topics.values()].map(({ signatures, ...topic }) => ({
    ...topic, signature: JSON.stringify(signatures),
  })) };
}

export const dueIdiomTopicLink = (id) => `/vocabulary/flashcard?idiomTopic=${encodeURIComponent(id)}&review=due`;
export const dueFolderLink = (id) => `/vocabulary/flashcard?folder=${encodeURIComponent(id)}&review=due`;

