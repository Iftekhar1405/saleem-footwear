/**
 * App — the landing page: search, hero, shop by brand, categories and latest products.
 * Navigation (including admin/employee shortcuts) lives in the global Header.
 */
import { HomeSearch, ShopByBrand, Scroll } from "./components/common";
import { Category, ProductGrid } from "./components/product";
import "./styles/components/style.css";

function App() {
  return (
    <>
      <HomeSearch />
      <Scroll />
      <ShopByBrand />
      <Category />
      <ProductGrid />
    </>
  );
}

export default App;
