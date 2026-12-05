import { useState, useCallback } from 'react';
import useLoader from './useLoader';

const NO_PAGE = { items: [], total: 0 };

/**
 * Generic paginated-list hook.
 *
 * @param {(page: number) => Promise} fetcher  — stable callback (wrap in useCallback);
 *   a new identity means new filters, and the list starts again from page 1.
 *   Expected response shape: res.data?.data (array) + res.data?.pagination?.total (number).
 * @returns {{ items, total, page, setPage, loading, error, refresh }}
 */
export default function usePaginatedList(fetcher) {
  const [page, setPage] = useState(1);

  // Back to page 1 when the filters change. Adjusted during render rather than
  // in an effect, so the old page is never requested with the new filters.
  const [pagedBy, setPagedBy] = useState({ fetcher });
  if (pagedBy.fetcher !== fetcher) {
    setPagedBy({ fetcher });
    setPage(1);
  }

  const load = useCallback(() => fetcher(page).then((res) => ({
    items: res.data?.data ?? [],
    total: res.data?.pagination?.total ?? 0,
  })), [fetcher, page]);
  const { data, loading, error, reload } = useLoader(load, NO_PAGE);

  return {
    items: data.items,
    total: data.total,
    page,
    setPage,
    loading,
    error: error ? 'Failed to load data.' : null,
    refresh: reload,
  };
}
