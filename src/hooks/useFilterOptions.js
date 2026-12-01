/** Distinct categories / brands / materials / genders for the filter UI. */
import { useEffect, useState } from "react";
import axios from "axios";
import { URL } from "../context/url";

const EMPTY = { categories: [], brands: [], materials: [], genders: [] };
let cache = null;

export default function useFilterOptions() {
  const [options, setOptions] = useState(cache || EMPTY);

  useEffect(() => {
    if (cache) return undefined;
    let alive = true;
    axios
      .get(`${URL}/products/filters`)
      .then(({ data }) => {
        cache = { ...EMPTY, ...data };
        if (alive) setOptions(cache);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return options;
}
