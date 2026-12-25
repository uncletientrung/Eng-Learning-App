import { useCallback, useEffect, useState } from "react";

// Tải danh sách theo bộ lọc. `loading` suy ra từ kết quả hiện có nên không thể kẹt khi bộ lọc không đổi.
export default function useAdminQuery(load, params) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const query = JSON.stringify(params);
  const requestKey = `${version}|${query}`;
  const loading = result?.key !== requestKey;

  useEffect(() => {
    let active = true;
    load(JSON.parse(query))
      .then((data) => { if (active) setResult({ key: requestKey, data, error: "" }); })
      .catch((error) => { if (active) setResult({ key: requestKey, data: null, error: error.message }); });
    return () => { active = false; };
  }, [load, query, requestKey]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { data: result?.data ?? null, error: loading ? "" : result.error, loading, reload };
}
