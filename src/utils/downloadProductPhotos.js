import axios from "axios";
import JSZip from "jszip";
import { URL } from "../context/url";

const PAGE_LIMIT = 200; // backend max per page
const CONCURRENCY = 6;

const safe = (value, fallback) =>
  String(value ?? "")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ") || fallback;

const extFrom = (url, contentType) => {
  const fromType = contentType?.split("/")[1]?.split(";")[0];
  if (fromType && /^(jpe?g|png|webp|gif|avif)$/i.test(fromType)) {
    return fromType.replace("jpeg", "jpg");
  }
  const m = String(url).split("?")[0].match(/\.(jpe?g|png|webp|gif|avif)$/i);
  return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
};

/** Every product matching the given list params, across all pages. */
async function fetchAllProducts(params, token) {
  const all = [];
  let page = 1;
  let totalPages = 1;
  do {
    const { data } = await axios.get(`${URL}/products`, {
      params: { ...params, page, limit: PAGE_LIMIT },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    all.push(...(data.products || []));
    totalPages = data.totalPages || 1;
    page += 1;
  } while (page <= totalPages);
  return all;
}

const formatGender = (gender) => {
  const cleaned = safe(gender, "");
  if (!cleaned) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
};

/**
 * One entry per unique image URL, grouped into category folders with the
 * gender label in brackets: "<Category> (<Gender>)/<Brand> - <Article> - <colour or main>-n".
 * Colour images are listed first so a photo shared by both lists is named
 * after its colour.
 */
function collectImages(products) {
  const seen = new Set();
  const files = [];
  const usedPaths = new Set();

  for (const product of products) {
    const category = safe(product.category, "Uncategorized");
    const gender = formatGender(product.gender);
    const folder = gender ? `${category} (${gender})` : category;
    const prefix = `${safe(product.brand, "No brand")} - ${safe(product.article, String(product._id))}`;
    const groups = [
      ...Object.entries(product.colors || {}).map(([color, urls]) => [safe(color, "color"), urls]),
      ["main", product.images || []],
    ];
    for (const [label, urls] of groups) {
      (urls || []).forEach((url, i) => {
        if (!url || seen.has(url)) return;
        seen.add(url);
        let base = `${folder}/${prefix} - ${label}-${i + 1}`;
        while (usedPaths.has(base)) base += "_";
        usedPaths.add(base);
        files.push({ url, base });
      });
    }
  }
  return files;
}

/**
 * Builds and downloads a ZIP of the photos of every product matching
 * `params` (the same params the product list uses).
 *
 * @param {object} params
 * @param {{ onProgress?: (p: { done: number, total: number, stage: string }) => void }} [opts]
 * @returns {Promise<{ products: number, images: number, failed: number }>}
 */
export async function downloadProductPhotos(params, { onProgress } = {}) {
  const token = localStorage.getItem("token");
  onProgress?.({ done: 0, total: 0, stage: "Finding products" });
  const products = await fetchAllProducts(params, token);
  const files = collectImages(products);
  if (files.length === 0) return { products: products.length, images: 0, failed: 0 };

  const zip = new JSZip();
  let done = 0;
  let failed = 0;
  let next = 0;

  const worker = async () => {
    while (next < files.length) {
      const file = files[next++];
      try {
        const res = await fetch(file.url);
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        zip.file(`${file.base}.${extFrom(file.url, blob.type)}`, blob);
      } catch {
        failed += 1;
      }
      done += 1;
      onProgress?.({ done, total: files.length, stage: "Downloading photos" });
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker));

  onProgress?.({ done, total: files.length, stage: "Zipping" });
  // Photos are already compressed; STORE keeps zipping fast.
  const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });

  const href = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = `product-photos-${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(href);

  return { products: products.length, images: files.length - failed, failed };
}
