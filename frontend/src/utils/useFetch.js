import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api/client';

/** GET `path` whenever it changes. Pass null to skip. Returns { data, loading, error, reload }. */
export default function useFetch(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .get(path)
      .then((r) => !cancelled && setData(r.data))
      .catch((e) => !cancelled && setError(errMsg(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload };
}
