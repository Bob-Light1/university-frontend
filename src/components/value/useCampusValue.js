/**
 * @file useCampusValue.js
 * @description Loads the value report of a campus for a period. A new campus,
 * period or retry starts a new request; an answer that arrives for a previous
 * one is dropped.
 */
import { useCallback, useEffect, useState } from 'react';
import { getCampusValue } from '../../services/campusValueService';

/**
 * @param {string|null} campusId
 * @param {string} period
 * @returns {{ report: object|null, loading: boolean, error: number|boolean, retry: () => void }}
 *   `error` is the HTTP status when there is one (403: not this manager's campus).
 */
export default function useCampusValue(campusId, period) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: null, report: null, error: false });
  const key = campusId ? `${campusId}:${period}:${attempt}` : null;

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    getCampusValue(campusId, period).then(
      (report) => { if (!cancelled) setResult({ key, report, error: false }); },
      (error) => { if (!cancelled) setResult({ key, report: null, error: error.response?.status ?? true }); },
    );
    return () => { cancelled = true; };
  }, [key, campusId, period]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const settled = result.key === key;
  return {
    report: settled ? result.report : null,
    loading: Boolean(key) && !settled,
    error: settled ? result.error : false,
    retry,
  };
}
