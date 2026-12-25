import { useCallback, useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { listUrl } from "../../../components/admin/useUrlState";

export { partsOfSpeech, normalizePartOfSpeech, partOfSpeechLabel } from "../../Vocabulary/dashboard/notebook/dictionaryApi";

export function useAdminVocabularyData(load, key, scope = key) {
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const requestKey = `${key}:${revision}`;
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    Promise.resolve().then(() => load(controller.signal)).then(
      (data) => { if (active) setResult({ key: requestKey, scope, data }); },
      (error) => {
        if (active && error.name !== "AbortError") setResult((previous) => ({
          key: requestKey, scope, error, data: previous?.scope === scope ? previous.data : undefined,
        }));
      },
    );
    return () => { active = false; controller.abort(); };
  }, [load, requestKey, scope]);
  const data = result?.scope === scope ? result.data : undefined;
  const current = result?.key === requestKey && result?.scope === scope ? result : null;
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  return { data, error: current?.error, loading: !current && !data, refreshing: !current && !!data, reload };
}

const sortColumns = {
  sets: ["id", "name", "description", "wordCount"],
  words: ["id", "word", "phonetic", "meaning", "example"],
  idiomTopics: ["id", "name", "description", "idiomCount"],
  idioms: ["id", "text", "phonetic", "meaningVi", "exampleEn"],
};

export function useAdminVocabularyQuery(kind = "sets") {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const number = Number(params.get("page"));
  const page = Number.isSafeInteger(number) && number > 0 && number <= 2147483647 ? number : 1;
  const size = Number(params.get("pageSize"));
  const pageSize = [10, 20, 50].includes(size) ? size : 10;
  const search = (params.get("search") || "").slice(0, 255);
  const partOfSpeech = (params.get("partOfSpeech") || "").slice(0, 255);
  const isActive = ["true", "false"].includes(params.get("isActive")) ? params.get("isActive") : "";
  const sortBy = sortColumns[kind].includes(params.get("sortBy")) ? params.get("sortBy") : "";
  // Chưa chọn cột thì để trống, server tự xếp mới thêm lên đầu.
  const sortDirection = !sortBy ? "" : params.get("sortDirection") === "desc" ? "desc" : "asc";
  const update = (changes) => setParams((previous) => {
    const next = new URLSearchParams(previous);
    Object.entries(changes).forEach(([name, value]) => {
      if (value === "" || value === null) next.delete(name);
      else next.set(name, String(value));
    });
    return next;
  }, { state: location.state });
  const sort = (column) => update({
    sortBy: column,
    sortDirection: sortBy === column && sortDirection === "asc" ? "desc" : "asc",
    page: 1,
  });
  return { page, pageSize, search, partOfSpeech, isActive, sortBy, sortDirection, sort, update };
}

function returnToWithin(base, value, fallback) {
  return typeof value === "string" && (value === base || value.startsWith(`${base}/`) || value.startsWith(`${base}?`)) ? value : fallback;
}

export const vocabularyReturnTo = (value, fallback = listUrl("/admin/vocabulary")) => returnToWithin("/admin/vocabulary", value, fallback);
export const idiomsReturnTo = (value, fallback = listUrl("/admin/idioms")) => returnToWithin("/admin/idioms", value, fallback);

export const vocabularyFieldClass = "grid content-start gap-[6px] font-extrabold";
