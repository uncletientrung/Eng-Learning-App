import { useEffect, useSyncExternalStore } from "react";
import { getAccessToken, getTokenExpiresAt, subscribeAuth } from "../../../../services/authApi";
import { getIdiomProgress, saveIdiomProgress } from "../../../../services/vocabularyApi";
import { reviewDate } from "./flashcardProgress";

const emptyState = { progress: {}, loading: true, loaded: false, error: "" };
let state = emptyState;
let ownerToken = null;
let pending = null;
let revision = 0;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());
const normalize = (entry) => ({ ...entry, idiom: { ...entry.idiom,
  id: `idiom-${entry.idiom.id}`, idiomId: String(entry.idiom.id), topicId: String(entry.idiom.topicId),
  word: entry.idiom.text, meaning: entry.idiom.meaningVi, example: entry.idiom.exampleEn, type: "Idiom",
} });

subscribeAuth(() => {
  if (ownerToken === getAccessToken()) return;
  ownerToken = null;
  pending = null;
  state = emptyState;
  revision++;
  emit();
});

function snapshot() { return ownerToken === getAccessToken() ? state : emptyState; }
function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }

export async function loadIdiomProgress(force = false) {
  const token = getAccessToken();
  if (!token || getTokenExpiresAt(token) <= Date.now()) return;
  if (ownerToken !== token) { ownerToken = token; state = emptyState; pending = null; revision++; }
  if (pending) return pending;
  if (state.loaded && !force) return;
  const version = revision;
  state = { ...state, loading: true, error: "" };
  emit();
  const request = getIdiomProgress().then((entries) => {
    if (getAccessToken() === token && revision === version) {
      const progress = Object.fromEntries(entries.map(normalize).map((entry) => [entry.idiom.id, entry]));
      state = { progress, loading: false, loaded: true, error: "" };
    }
  }).catch((error) => {
    if (getAccessToken() === token && revision === version) state = { ...state, loading: false, error: error.message };
  }).finally(() => {
    if (pending === request) { pending = null; emit(); }
  });
  pending = request;
  return request;
}

export async function saveIdiomReview(idiomId, status) {
  const token = getAccessToken();
  const entry = normalize(await saveIdiomProgress(idiomId, status));
  if (token !== getAccessToken()) throw new Error("Phiên đăng nhập đã thay đổi. Vui lòng mở lại chủ đề thành ngữ.");
  revision++;
  state = { progress: { ...state.progress, [entry.idiom.id]: entry }, loading: false, loaded: true, error: "" };
  emit();
  return entry;
}

export function useIdiomProgress() {
  const token = useSyncExternalStore(subscribeAuth, getAccessToken, () => null);
  const current = useSyncExternalStore(subscribe, snapshot, () => emptyState);
  useEffect(() => {
    void loadIdiomProgress();
    const refresh = () => { void loadIdiomProgress(true); };
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [token]);
  return current;
}

export function isIdiomReviewDue(entry, now = new Date()) {
  return Boolean(entry?.nextReviewAt && entry.nextReviewAt <= reviewDate(now));
}
