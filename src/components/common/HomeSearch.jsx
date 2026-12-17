import { useState } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Landing-page search: searches article, brand and category by sending the
 * shopper to the product list with ?search=<term>.
 */
const HomeSearch = () => {
  const [term, setTerm] = useState("");
  const navigate = useNavigate();

  const submit = (event) => {
    event.preventDefault();
    const q = term.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
  };

  return (
    <div className="px-4 pt-4 pb-2 sm:pt-6">
      <form
        role="search"
        onSubmit={submit}
        className="mx-auto flex max-w-2xl items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 pl-4 shadow-sm focus-within:border-red-400 focus-within:ring-2 focus-within:ring-red-100"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5 shrink-0 text-slate-400"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
            clipRule="evenodd"
          />
        </svg>
        <label htmlFor="home-search" className="sr-only">
          Search products
        </label>
        <input
          id="home-search"
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search by article, brand or category"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none sm:text-base"
          autoComplete="off"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-red-500 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          Search
        </button>
      </form>
    </div>
  );
};

export default HomeSearch;
