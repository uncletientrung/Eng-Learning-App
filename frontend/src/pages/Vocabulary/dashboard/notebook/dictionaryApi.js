export const partsOfSpeech = [
  { value: "n", label: "Danh từ", aliases: ["noun", "danh từ"] },
  { value: "v", label: "Động từ", aliases: ["verb", "động từ"] },
  { value: "adj", label: "Tính từ", aliases: ["adjective", "a", "tính từ"] },
  { value: "adv", label: "Trạng từ", aliases: ["adverb", "trạng từ", "phó từ"] },
  { value: "pron", label: "Đại từ", aliases: ["pronoun", "đại từ"] },
  { value: "prep", label: "Giới từ", aliases: ["preposition", "giới từ"] },
  { value: "conj", label: "Liên từ", aliases: ["conjunction", "liên từ"] },
  { value: "det", label: "Từ hạn định", aliases: ["determiner", "từ hạn định"] },
  { value: "interj", label: "Thán từ", aliases: ["interjection", "exclamation", "thán từ", "cảm thán từ"] },
  { value: "art", label: "Mạo từ", aliases: ["article", "mạo từ"] },
  { value: "num", label: "Số từ", aliases: ["numeral", "number", "số từ"] },
  { value: "phr", label: "Cụm từ", aliases: ["phrase", "cụm từ"] },
  { value: "aux", label: "Trợ động từ", aliases: ["auxiliary", "auxiliary verb", "modal verb", "trợ động từ"] },
  { value: "abbr", label: "Từ viết tắt", aliases: ["abbreviation", "từ viết tắt"] },
];

export const normalizePartOfSpeech = (value = "") => (value || "").split("/").map((item) => {
  const normalized = item.trim().toLowerCase().replace(/\.$/, "");
  return partsOfSpeech.find((part) => part.value === normalized || part.aliases.includes(normalized))?.value || item.trim();
}).filter(Boolean).join("/");

export const partOfSpeechLabel = (value) => normalizePartOfSpeech(value).split("/")
  .map((item) => partsOfSpeech.find((part) => part.value === item)?.label || item).join(" / ") || "—";

const cache = new Map();
const pending = new Map();
const notFoundCache = new Map();
const CACHE_KEY = "vocabulary-dictionary-cache-minhqnd-en-vi-v3";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const NOT_FOUND_TTL_MS = 20_000;
const MAX_CACHE_ENTRIES = 100;
const MAX_PERSISTED_CHARACTERS = 750_000;
export const DICTIONARY_TIMEOUT_MS = 6000;
export const DICTIONARY_DEBOUNCE_MS = 600;
let cacheLoaded = false;
let serviceUnavailable = null;

// Production can point this to its own deployed proxy. Vite's proxy exists in
// development/preview only; a static production build keeps the public endpoint.
const configuredBase = import.meta.env?.VITE_DICTIONARY_API_BASE_URL?.trim();
const dictionaryBase = (configuredBase || (import.meta.env?.DEV ? "/api/vocabulary/dictionary" : "https://dict.minhqnd.com/api/v1/lookup")).replace(/\/+$/, "");
const normalize = (query) => query.trim().replace(/\s+/g, " ").toLowerCase();

// Audio paths belong to the dictionary service, not the frontend's origin.
const dictionaryOrigin = configuredBase && /^https?:\/\//i.test(configuredBase)
  ? new URL(configuredBase).origin : "https://dict.minhqnd.com";

export function getDictionaryAudioUrl(word, audio) {
  if (typeof audio === "string" && audio.trim()) {
    try {
      const url = new URL(audio.trim(), dictionaryOrigin);
      if (["https:", "http:"].includes(url.protocol)) return url.href;
    } catch { /* Use the same TTS endpoint for words saved without audio. */ }
  }
  return `${dictionaryOrigin}/api/v1/tts?${new URLSearchParams({ word: word.trim(), lang: "en" })}`;
}

function loadCache() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
    if (!Array.isArray(saved)) return;
    for (const item of saved.slice(-MAX_CACHE_ENTRIES)) {
      if (!Array.isArray(item) || item.length !== 2) continue;
      const [word, entry] = item;
      if (typeof word !== "string" || !entry || !Number.isFinite(entry.expiresAt) || entry.expiresAt <= Date.now()) continue;
      if (!Array.isArray(entry.options) || !entry.options.length || !entry.options.every((option) => option && ["id", "word", "type", "meaning"].every((key) => typeof option[key] === "string"))) continue;
      cache.set(normalize(word), entry);
    }
  } catch { /* Dictionary caching must not depend on storage availability. */ }
}

function persistCache() {
  try {
    const entries = [...cache].filter(([, entry]) => entry.expiresAt > Date.now());
    let serialized = JSON.stringify(entries);
    while (serialized.length > MAX_PERSISTED_CHARACTERS && entries.length) {
      entries.shift();
      serialized = JSON.stringify(entries);
    }
    localStorage.setItem(CACHE_KEY, serialized);
  } catch { /* The in-memory cache remains available if storage is full. */ }
}

export function getCachedDictionaryWord(query) {
  loadCache();
  const word = normalize(query);
  const entry = cache.get(word);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) { cache.delete(word); return null; }
  cache.delete(word);
  cache.set(word, entry);
  return entry.options;
}

function remember(word, options) {
  cache.delete(word);
  cache.set(word, { options, expiresAt: Date.now() + CACHE_TTL_MS });
  while (cache.size > MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
  notFoundCache.delete(word);
  persistCache();
}

function abortError() {
  return new DOMException("Dictionary lookup cancelled", "AbortError");
}

function makeRequest(word) {
  const controller = new AbortController();
  const request = { controller, consumers: 0, settled: false, abortTimer: null, promise: null };
  let timedOut = false;
  const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, DICTIONARY_TIMEOUT_MS);
  request.promise = (async () => {
    try {
      const params = new URLSearchParams({ word, lang: "en", def_lang: "vi" });
      const response = await fetch(`${dictionaryBase}?${params}`, { signal: controller.signal, headers: { Accept: "application/json" } });
      if (response.status === 402) {
        const error = new Error("Nguồn từ điển đang tạm ngừng cung cấp dịch vụ. Vui lòng thử lại sau.");
        serviceUnavailable = { error, expiresAt: Date.now() + 60_000 };
        throw error;
      }
      if (response.status === 404) {
        const error = new Error("Không tìm thấy từ này. Bạn kiểm tra lại chính tả nhé.");
        notFoundCache.set(word, { error, expiresAt: Date.now() + NOT_FOUND_TTL_MS });
        while (notFoundCache.size > MAX_CACHE_ENTRIES) notFoundCache.delete(notFoundCache.keys().next().value);
        throw error;
      }
      if (response.status === 429) throw new Error("Từ điển đang nhận nhiều yêu cầu. Vui lòng thử lại sau một chút.");
      if (response.status === 504 || response.status === 502) throw new Error("Từ điển phản hồi chậm hoặc chưa kết nối được. Vui lòng thử lại.");
      if (!response.ok) throw new Error("Từ điển tạm thời chưa phản hồi. Vui lòng thử lại.");
      const data = await response.json();
      if (data?.exists === false) {
        const error = new Error("Không tìm thấy từ này. Bạn kiểm tra lại chính tả nhé.");
        notFoundCache.set(word, { error, expiresAt: Date.now() + NOT_FOUND_TTL_MS });
        while (notFoundCache.size > MAX_CACHE_ENTRIES) notFoundCache.delete(notFoundCache.keys().next().value);
        throw error;
      }
      const options = parseDictionaryEntries(data, word);
      if (!options.length) throw new Error("Từ này chưa có định nghĩa để chọn.");
      remember(word, options);
      return options;
    } catch (error) {
      if (timedOut) throw new Error("Tra từ quá 6 giây. Vui lòng thử lại.", { cause: error });
      if (controller.signal.aborted) throw abortError();
      if (error instanceof TypeError) throw new Error("Không kết nối được từ điển. Kiểm tra kết nối mạng rồi thử lại.", { cause: error });
      throw error;
    } finally {
      clearTimeout(timeout);
      clearTimeout(request.abortTimer);
      request.settled = true;
      if (pending.get(word) === request) pending.delete(word);
    }
  })();
  pending.set(word, request);
  return request;
}

function consumeRequest(word, request, signal) {
  clearTimeout(request.abortTimer);
  request.consumers++;
  return new Promise((resolve, reject) => {
    let done = false;
    const release = () => {
      signal?.removeEventListener("abort", onAbort);
      request.consumers--;
      if (request.consumers === 0 && !request.settled) {
        // A short grace period lets StrictMode/re-entering rows reuse the request.
        request.abortTimer = setTimeout(() => {
          if (request.consumers === 0 && !request.settled) {
            if (pending.get(word) === request) pending.delete(word);
            request.controller.abort();
          }
        }, 100);
      }
    };
    const complete = (callback, value) => {
      if (done) return;
      done = true;
      release();
      callback(value);
    };
    const onAbort = () => complete(reject, abortError());
    signal?.addEventListener("abort", onAbort, { once: true });
    request.promise.then((options) => complete(resolve, options), (error) => complete(reject, error));
    if (signal?.aborted) onAbort();
  });
}

export function parseDictionaryEntries(entries, query) {
  if (!entries || entries.exists !== true || !Array.isArray(entries.results)) return [];
  const options = [];
  const seen = new Set();
  const word = typeof entries.word === "string" && entries.word.trim() ? entries.word.trim() : query;
  entries.results.forEach((entry, entryIndex) => {
    if (!entry || entry.lang_code !== "en") return;
    const phonetic = (Array.isArray(entry.pronunciations) ? entry.pronunciations : []).find((item) => typeof item?.ipa === "string" && item.ipa.trim())?.ipa.trim() || "";
    (Array.isArray(entry.meanings) ? entry.meanings : []).forEach((item, meaningIndex) => {
      if (!item || item.definition_lang !== "vi" || typeof item.pos !== "string" || !item.pos.trim() || typeof item.definition !== "string" || !item.definition.trim()) return;
      const type = item.pos.trim();
      const definition = item.definition.trim();
      const key = JSON.stringify([type.toLowerCase(), definition.replace(/\s+/g, " ").toLowerCase()]);
      if (seen.has(key)) return;
      seen.add(key);
      options.push({
        id: `${entryIndex}-${meaningIndex}`,
        word,
        type,
        meaning: definition,
        example: typeof item.example === "string" ? item.example.trim() : "",
        phonetic,
        audio: getDictionaryAudioUrl(word, entry.audio),
        source: typeof item.source === "string" ? item.source.trim() : "",
        sourceUrl: "",
      });
    });
  });
  return options;
}

export async function lookupDictionaryWord(query, signal, { retry = false } = {}) {
  if (signal?.aborted) throw abortError();
  const word = normalize(query);
  if (!word) return [];
  const cached = getCachedDictionaryWord(word);
  if (cached) return cached;
  if (!retry && serviceUnavailable?.expiresAt > Date.now()) throw serviceUnavailable.error;
  if (retry) notFoundCache.delete(word);
  const notFound = notFoundCache.get(word);
  if (notFound?.expiresAt > Date.now()) throw notFound.error;
  notFoundCache.delete(word);
  return consumeRequest(word, pending.get(word) || makeRequest(word), signal);
}
