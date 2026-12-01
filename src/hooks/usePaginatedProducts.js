/**
 * Infinite-scroll fetch of GET /products for a given set of query params.
 * Resets and refetches from page 1 whenever the params change, and ignores
 * responses from stale requests (e.g. a filter changed mid-flight).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { URL } from "../context/url";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function usePaginatedProducts(params, { limit = 20 } = {}) {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const key = JSON.stringify(params);
  const requestId = useRef(0);
  const pageRef = useRef(1);
  const busyRef = useRef(false);

  const fetchPage = useCallback(
    async (page) => {
      const id = requestId.current;
      busyRef.current = true;
      if (page === 1) setLoading(true);
      else setLoadingMore(true);
      try {
        const { data } = await axios.get(`${URL}/products`, {
          params: { ...JSON.parse(key), page, limit },
          headers: authHeaders(),
        });
        if (id !== requestId.current) return; // params changed meanwhile
        const batch = data.products || [];
        setProducts((prev) => (page === 1 ? batch : [...prev, ...batch]));
        setTotal(data.totalProducts ?? 0);
        setHasMore(page < (data.totalPages ?? 1));
        setError(false);
      } catch {
        if (id === requestId.current) setError(true);
      } finally {
        if (id === requestId.current) {
          busyRef.current = false;
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [key, limit]
  );

  // Reset on param change.
  useEffect(() => {
    requestId.current += 1;
    pageRef.current = 1;
    setHasMore(true);
    fetchPage(1);
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (busyRef.current || !hasMore) return;
    pageRef.current += 1;
    fetchPage(pageRef.current);
  }, [hasMore, fetchPage]);

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable > 0 && window.scrollY >= scrollable - 400) loadMore();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [loadMore]);

  return { products, setProducts, total, setTotal, loading, loadingMore, error, hasMore, loadMore };
}
