/**
 * Products page (/products) — browsable, filterable catalog.
 *
 * Filters live in the URL, e.g. /products?category=sports&stock=in, so a
 * customer can share the exact filtered view as a link.
 */
import React, { useMemo } from "react";
import {
  Box,
  Button,
  Container,
  Flex,
  Grid,
  Heading,
  Spinner,
  Text,
  useBreakpointValue,
} from "@chakra-ui/react";
import { ProductCard, ProductCardSkeleton } from "../components/product/ProductGrid";
import ProductFilters from "../components/product/ProductFilters";
import useProductFilters, { toApiParams } from "../hooks/useProductFilters";
import usePaginatedProducts from "../hooks/usePaginatedProducts";

export default function Products() {
  const isAdmin = localStorage.getItem("role") === "admin";
  const { filters, setFilters, clearFilters, activeCount } = useProductFilters();
  const params = useMemo(() => toApiParams(filters, { isAdmin }), [filters, isAdmin]);
  const { products, total, loading, loadingMore, error, hasMore } = usePaginatedProducts(params);

  const columns =
    useBreakpointValue({
      base: "repeat(2, 1fr)",
      md: "repeat(3, 1fr)",
      lg: "repeat(4, 1fr)",
      xl: "repeat(5, 1fr)",
    }) || "repeat(2, 1fr)";

  return (
    <Box bg="gray.50" minH="100vh">
      <Container maxW="8xl" py={{ base: 6, md: 10 }}>
        <Heading
          as="h1"
          fontSize={{ base: "2xl", md: "3xl" }}
          fontWeight="800"
          color="red.600"
          textTransform="uppercase"
          letterSpacing="tight"
          mb={5}
        >
          Our Products
        </Heading>

        <ProductFilters
          filters={filters}
          setFilters={setFilters}
          clearFilters={clearFilters}
          activeCount={activeCount}
          total={loading ? undefined : total}
          isAdmin={isAdmin}
        />

        {error && products.length === 0 ? (
          <Flex direction="column" align="center" py={20} gap={3}>
            <Text color="red.500" fontWeight="600">Couldn’t load products.</Text>
            <Button size="sm" onClick={() => window.location.reload()}>Retry</Button>
          </Flex>
        ) : loading ? (
          <Grid templateColumns={columns} gap={{ base: 4, md: 6 }}>
            {Array.from({ length: 8 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </Grid>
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
            <Grid templateColumns={columns} gap={{ base: 4, md: 6 }}>
              {products.map((p, i) => (
                <ProductCard key={p._id} product={p} index={i} />
              ))}
            </Grid>
            {loadingMore && (
              <Flex justify="center" py={8}>
                <Spinner color="red.500" />
              </Flex>
            )}
            {!hasMore && (
              <Text textAlign="center" color="gray.400" fontSize="sm" mt={8}>
                That’s everything for this view.
              </Text>
            )}
          </>
        )}
      </Container>
    </Box>
  );
}
