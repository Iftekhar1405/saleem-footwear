/**
 * Products page (/products) — browsable, filterable, paginated catalog.
 *
 * Filters and the page number live in the URL, e.g.
 * /products?category=sports&stock=in&page=2, so a customer can share the
 * exact view as a link.
 */
import { useEffect, useMemo } from "react";
import { Box, Button, Container, Flex, Heading, SimpleGrid, Text } from "@chakra-ui/react";
import { ProductCard, ProductCardSkeleton } from "../components/product/ProductGrid";
import ProductFilters from "../components/product/ProductFilters";
import Pagination from "../components/common/Pagination";
import PhotoZipButton from "../components/common/PhotoZipButton";
import useProductFilters, { toApiParams } from "../hooks/useProductFilters";
import usePaginatedProducts from "../hooks/usePaginatedProducts";

const PAGE_SIZE = 24;
const GRID_COLUMNS = { base: 2, md: 3, lg: 4, xl: 5 };

export default function Products() {
  const isAdmin = localStorage.getItem("role") === "admin";
  const { filters, setFilters, clearFilters, activeCount, page, setPage } = useProductFilters();
  const params = useMemo(() => toApiParams(filters, { isAdmin }), [filters, isAdmin]);
  const { products, total, totalPages, loading, error, reload } = usePaginatedProducts(params, {
    page,
    limit: PAGE_SIZE,
  });

  // A shared link may point past the last page once the catalog changes.
  useEffect(() => {
    if (!loading && totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [loading, page, totalPages, setPage]);

  const heading = filters.brand
    ? `${filters.brand.toUpperCase()}`
    : filters.category
      ? filters.category
      : "All products";

  return (
    <Box bg="gray.50" minH="100vh">
      <Container maxW="8xl" py={{ base: 6, md: 10 }}>
        <Box mb={5}>
          <Text fontSize="xs" fontWeight="700" color="red.500" letterSpacing="0.14em" textTransform="uppercase">
            Shop
          </Text>
          <Heading as="h1" fontSize={{ base: "2xl", md: "3xl" }} fontWeight="800" color="gray.800" textTransform="capitalize">
            {heading}
          </Heading>
        </Box>

        <ProductFilters
          filters={filters}
          setFilters={setFilters}
          clearFilters={clearFilters}
          activeCount={activeCount}
          total={loading ? undefined : total}
          isAdmin={isAdmin}
          actions={<PhotoZipButton params={params} isDisabled={!loading && total === 0} />}
        />

        {error ? (
          <Flex direction="column" align="center" py={20} gap={3}>
            <Text color="red.500" fontWeight="600">Couldn’t load products.</Text>
            <Button size="sm" onClick={reload}>Try again</Button>
          </Flex>
        ) : loading ? (
          <SimpleGrid columns={GRID_COLUMNS} spacing={{ base: 4, md: 6 }}>
            {Array.from({ length: 10 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </SimpleGrid>
        ) : products.length === 0 ? (
          <Flex direction="column" align="center" py={20} gap={3}>
            <Text color="gray.500">No products match these filters.</Text>
            {activeCount > 0 && (
              <Button size="sm" colorScheme="red" variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </Flex>
        ) : (
          <>
            <SimpleGrid columns={GRID_COLUMNS} spacing={{ base: 4, md: 6 }}>
              {products.map((p, i) => (
                <ProductCard key={p._id} product={p} index={i} />
              ))}
            </SimpleGrid>
            <Pagination page={page} totalPages={totalPages} onChange={setPage} total={total} pageSize={PAGE_SIZE} />
          </>
        )}
      </Container>
    </Box>
  );
}
