/**
 * Fetch one page of GET /products for the given query params.
 * Page-based (no infinite scroll): callers render a <Pagination> and change
 * `page`. Responses from stale requests are ignored.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { URL } from "../context/url";

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function usePaginatedProducts(params, { page = 1, limit = 24 } = {}) {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const key = JSON.stringify(params);
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    axios
      .get(`${URL}/products`, {
        params: { ...JSON.parse(key), page, limit },
        headers: authHeaders(),
      })
      .then(({ data }) => {
        if (id !== requestId.current) return;
        setProducts(data.products || []);
        setTotal(data.totalProducts ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setError(false);
      })
      .catch(() => {
        if (id === requestId.current) setError(true);
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, [key, page, limit, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { products, setProducts, total, setTotal, totalPages, loading, error, reload };
}
