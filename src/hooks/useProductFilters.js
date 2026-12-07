/**
 * Product filters that live in the URL query string, so a filtered view can be
 * shared as a link and survives refresh / back-forward navigation.
 *
 *   /products?category=sports&stock=in&sort=price-asc
 *
 * Admin-only keys (minQty, maxQty, qty-* sorts) are still read from the URL,
 * but the API ignores them for non-admins.
 */
import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

export const FILTER_KEYS = [
  "search",
  "category",
  "stock",
  "gender",
  "brand",
  "material",
  "minPrice",
  "maxPrice",
  "minQty",
  "maxQty",
  "sort",
];

export const ADMIN_ONLY_KEYS = ["minQty", "maxQty"];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first", sortBy: "createdAt", sortOrder: "desc" },
  { value: "oldest", label: "Oldest first", sortBy: "createdAt", sortOrder: "asc" },
  { value: "price-asc", label: "Price: low to high", sortBy: "price", sortOrder: "asc" },
  { value: "price-desc", label: "Price: high to low", sortBy: "price", sortOrder: "desc" },
  { value: "article-asc", label: "Article A–Z", sortBy: "article", sortOrder: "asc" },
  { value: "qty-desc", label: "Stock qty: high to low", sortBy: "stockQty", sortOrder: "desc", adminOnly: true },
  { value: "qty-asc", label: "Stock qty: low to high", sortBy: "stockQty", sortOrder: "asc", adminOnly: true },
];

export const STOCK_OPTIONS = [
  { value: "", label: "All" },
  { value: "in", label: "In stock" },
  { value: "out", label: "Out of stock" },
];

/** Convert URL filters into GET /products query params. */
export function toApiParams(filters, { isAdmin = false } = {}) {
  const params = {};
  for (const key of FILTER_KEYS) {
    if (key === "sort") continue;
    if (!isAdmin && ADMIN_ONLY_KEYS.includes(key)) continue;
    const v = filters[key];
    if (v !== undefined && v !== null && String(v).trim() !== "") params[key] = String(v).trim();
  }
  const sort = SORT_OPTIONS.find((s) => s.value === filters.sort);
  if (sort && (isAdmin || !sort.adminOnly)) {
    params.sortBy = sort.sortBy;
    params.sortOrder = sort.sortOrder;
  }
  return params;
}

export default function useProductFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => {
    const out = {};
    for (const key of FILTER_KEYS) out[key] = searchParams.get(key) || "";
    return out;
  }, [searchParams]);

  const page = Math.max(parseInt(searchParams.get("page"), 10) || 1, 1);

  /**
   * Set one or more keys; empty values are removed from the URL. Any filter
   * change jumps back to page 1.
   */
  const setFilters = useCallback(
    (patch) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("page");
          for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === null || String(value).trim() === "") next.delete(key);
            else next.set(key, String(value));
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const clearFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        FILTER_KEYS.forEach((k) => next.delete(k));
        next.delete("page");
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  /** Go to a page (pushes history so Back returns to the previous page). */
  const setPage = useCallback(
    (p) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (p > 1) next.set("page", String(p));
        else next.delete("page");
        return next;
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [setSearchParams]
  );

  const activeCount = FILTER_KEYS.filter((k) => k !== "sort" && filters[k]).length;

  return { filters, setFilters, clearFilters, activeCount, page, setPage };
}
