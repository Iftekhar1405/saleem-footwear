/**
 * App — the landing page: hero, shop by brand, categories and latest products.
 * Navigation (including admin/employee shortcuts) lives in the global Header.
 */
import { ShopByBrand, Scroll } from "./components/common";
import { Category, ProductGrid } from "./components/product";
import "./styles/components/style.css";

function App() {
  return (
    <>
      <Scroll />
      <ShopByBrand />
      <Category />
      <ProductGrid />
    </>
  );
}

export default App;
