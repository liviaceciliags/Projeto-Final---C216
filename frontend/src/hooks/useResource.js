import { useCallback, useEffect, useState } from "react";
import { request } from "../services/api";

export function useResource(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: revision intentionally invalidates the cached request after a mutation.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    request(path, { signal: controller.signal })
      .then(setData)
      .catch((failure) => {
        if (failure.name !== "AbortError") setError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, revision]);
  return { data, loading, error, reload };
}
