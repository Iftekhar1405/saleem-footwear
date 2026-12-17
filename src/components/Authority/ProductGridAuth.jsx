import {
  DeleteIcon,
  DownloadIcon,
  EditIcon,
} from "@chakra-ui/icons";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Image,
  SimpleGrid,
  Spinner,
  Text,
  Tooltip,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { URL } from "../../context/url";
import { CUSTOMER_MIN_STOCK } from "../../constants/stock";
import { downloadProductPhotos } from "../../utils/downloadProductPhotos";
import ProductEditDrawer, { swatchColor } from "./ProductEditDrawer";
import ProductFilters from "../product/ProductFilters";
import useProductFilters, { toApiParams } from "../../hooks/useProductFilters";
import usePaginatedProducts from "../../hooks/usePaginatedProducts";
import Pagination from "../common/Pagination";

const PAGE_SIZE = 24;

// ─── Product Card ─────────────────────────────────────────────────────────────

const ProductCard = ({ product, onEdit, onDelete }) => {
  const colors = Object.keys(product.colors || {});

  return (
    <Box
      borderRadius="16px"
      overflow="hidden"
      bg="white"
      border="1px solid"
      borderColor="gray.100"
      boxShadow="0 1px 4px rgba(0,0,0,0.06)"
      transition="all 0.22s ease"
      _hover={{ boxShadow: "0 10px 28px rgba(0,0,0,0.1)", transform: "translateY(-4px)" }}
      role="group"
      display="flex"
      flexDir="column"
      h="100%"
    >
      {/* Image */}
      <Box position="relative" h="200px" flexShrink={0} bg="gray.100">
        <Image
          src={product.images?.[0]}
          alt={product.article}
          objectFit="cover"
          w="100%"
          h="100%"
          fallbackSrc="https://via.placeholder.com/300x200?text=No+Image"
        />
        {/* Gradient overlay on hover */}
        <Box
          position="absolute"
          inset={0}
          bgGradient="linear(to-t, blackAlpha.500 0%, transparent 55%)"
          opacity={0}
          _groupHover={{ opacity: 1 }}
          transition="opacity 0.22s"
        />
        {/* Action buttons */}
        <HStack
          position="absolute"
          top={3}
          right={3}
          spacing={2}
          opacity={0}
          _groupHover={{ opacity: 1 }}
          transition="opacity 0.22s"
        >
          <Tooltip label="Edit" placement="left">
            <IconButton
              icon={<EditIcon />}
              onClick={() => onEdit(product)}
              size="sm"
              bg="white"
              color="gray.700"
              _hover={{ bg: "blue.50", color: "blue.600" }}
              borderRadius="full"
              aria-label="Edit product"
              shadow="md"
            />
          </Tooltip>
          <Tooltip label="Delete" placement="left">
            <IconButton
              icon={<DeleteIcon />}
              onClick={() => onDelete(product._id)}
              size="sm"
              bg="white"
              color="gray.700"
              _hover={{ bg: "red.500", color: "white" }}
              borderRadius="full"
              aria-label="Delete product"
              shadow="md"
            />
          </Tooltip>
        </HStack>
        {/* Stock badge */}
        {!product.inStock && (
          <Badge
            position="absolute"
            bottom={3}
            left={3}
            colorScheme="red"
            borderRadius="full"
            px={2}
            fontSize="xs"
          >
            Out of Stock
          </Badge>
        )}
      </Box>

      {/* Body */}
      <Box p={4} flex={1} display="flex" flexDir="column">
        <Text fontSize="xs" color="gray.400" fontFamily="mono" letterSpacing="0.5px" mb={0.5}>
          {product.brand}
        </Text>
        <Text fontWeight="700" color="gray.800" fontSize="md" noOfLines={1} mb={2}>
          {product.article}
        </Text>

        <HStack spacing={1.5} mb={3} flexWrap="wrap">
          <Badge colorScheme="purple" borderRadius="full" px={2} fontSize="10px" fontWeight="600">
            {product.gender}
          </Badge>
          {product.category && (
            <Badge colorScheme="blue" borderRadius="full" px={2} fontSize="10px" fontWeight="600">
              {product.category}
            </Badge>
          )}
          {product.material && (
            <Badge colorScheme="gray" borderRadius="full" px={2} fontSize="10px" fontWeight="600">
              {product.material}
            </Badge>
          )}
        </HStack>

        {/* Color swatches */}
        {colors.length > 0 && (
          <HStack spacing={1} mb={3} flexWrap="wrap">
            {colors.slice(0, 9).map((c) => {
              const stock = product.colorsStock?.find((cs) => cs.color === c);
              const qty = typeof stock?.qty === "number" ? stock.qty : null;
              const hidden = stock?.inStock === false;
              const label = qty === null
                ? c
                : `${c} · ${qty} pcs${hidden ? " · out of stock for customers" : ""}`;
              return (
              <Tooltip key={c} label={label} placement="top" hasArrow>
                <Box
                  w="14px"
                  h="14px"
                  borderRadius="full"
                  backgroundColor={swatchColor(c)}
                  border="2px solid white"
                  boxShadow={hidden ? "0 0 0 2px #E53E3E" : "0 0 0 1px rgba(0,0,0,0.12)"}
                  opacity={hidden ? 0.55 : 1}
                  cursor="default"
                  flexShrink={0}
                />
              </Tooltip>
              );
            })}
            {colors.length > 9 && (
              <Text fontSize="10px" color="gray.400" fontWeight="600">
                +{colors.length - 9}
              </Text>
            )}
          </HStack>
        )}

        <Flex mt="auto" pt={2} borderTop="1px solid" borderColor="gray.50" justify="space-between" align="center">
          <Text fontWeight="800" color="gray.900" fontSize="lg">
            ₹{product.price?.toLocaleString("en-IN")}
          </Text>
          {typeof product.totalQty === "number" && (
            <Tooltip
              label={`Total pairs across all colours. Colours with ${CUSTOMER_MIN_STOCK} or fewer pairs show as out of stock to customers.`}
              placement="top"
              hasArrow
            >
              <Badge
                colorScheme={product.totalQty <= CUSTOMER_MIN_STOCK ? "red" : product.totalQty <= 10 ? "orange" : "green"}
                borderRadius="full"
                px={2}
                fontSize="11px"
              >
                {product.totalQty} pcs
              </Badge>
            </Tooltip>
          )}
        </Flex>
      </Box>
    </Box>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const ProductGridAuth = () => {
  const { filters, setFilters, clearFilters, activeCount, page, setPage } = useProductFilters();
  const params = useMemo(() => toApiParams(filters, { isAdmin: true }), [filters]);
  const {
    products: displayed,
    setProducts,
    total,
    setTotal,
    totalPages,
    loading,
    error,
  } = usePaginatedProducts(params, { page, limit: PAGE_SIZE });
  useEffect(() => {
    if (!loading && totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [loading, page, totalPages, setPage]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [photoProgress, setPhotoProgress] = useState(null);

  const {
    isOpen: isDrawerOpen,
    onOpen: openDrawer,
    onClose: closeDrawer,
  } = useDisclosure();
  const {
    isOpen: isDeleteOpen,
    onOpen: openDelete,
    onClose: closeDelete,
  } = useDisclosure();
  const [deletingId, setDeletingId] = useState(null);
  const cancelRef = useRef();
  const toast = useToast();

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await axios.get(`${URL}/products/export`, {
        params,
        responseType: "blob",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const href = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = href;
      a.download = `products-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(href);
    } catch (err) {
      toast({
        title: "Export failed",
        description: err.response?.status === 401 ? "Please sign in again." : err.message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPhotos = async () => {
    setPhotoProgress({ done: 0, total: 0, stage: "Finding products" });
    try {
      const result = await downloadProductPhotos(params, { onProgress: setPhotoProgress });
      toast({
        title: result.images
          ? `Downloaded ${result.images} photo${result.images === 1 ? "" : "s"} from ${result.products} product${result.products === 1 ? "" : "s"}`
          : "No photos to download",
        description: result.failed ? `${result.failed} photo(s) could not be fetched and were skipped.` : undefined,
        status: result.failed ? "warning" : result.images ? "success" : "info",
        duration: 4000,
        isClosable: true,
      });
    } catch (err) {
      toast({
        title: "Photo download failed",
        description: err.response?.status === 401 ? "Please sign in again." : err.message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setPhotoProgress(null);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    openDrawer();
  };

  const handleDelete = (id) => {
    setDeletingId(id);
    openDelete();
  };

  const handleSave = async (edited) => {
    try {
      const token = localStorage.getItem("token");
      const { data } = await axios.patch(
        `${URL}/products/${edited._id}`,
        edited,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const prev = displayed.find((p) => p._id === edited._id);
      const updated = { ...data.data, totalQty: prev?.totalQty };
      setProducts((list) => list.map((p) => (p._id === edited._id ? updated : p)));
      closeDrawer();
      toast({
        title: "Product updated",
        status: "success",
        duration: 2500,
        isClosable: true,
      });
    } catch (err) {
      toast({
        title: "Failed to save",
        description: err.response?.data?.message || err.message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const confirmDelete = async () => {
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${URL}/products/${deletingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProducts((list) => list.filter((p) => p._id !== deletingId));
      setTotal((t) => Math.max(t - 1, 0));
      toast({ title: "Product deleted", status: "success", duration: 2500, isClosable: true });
      setDeletingId(null);
      closeDelete();
    } catch (err) {
      toast({
        title: "Failed to delete",
        description: err.response?.data?.message || err.message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  if (loading && displayed.length === 0 && activeCount === 0) {
    return (
      <Flex justify="center" align="center" minH="60vh">
        <VStack spacing={3}>
          <Spinner size="xl" color="blue.500" thickness="3px" />
          <Text color="gray.400" fontSize="sm">Loading products…</Text>
        </VStack>
      </Flex>
    );
  }

  if (error && displayed.length === 0) {
    return (
      <Flex justify="center" align="center" minH="60vh">
        <VStack spacing={3}>
          <Text color="red.500" fontWeight="600">Failed to load products</Text>
          <Button size="sm" onClick={() => window.location.reload()} colorScheme="blue" borderRadius="lg">
            Retry
          </Button>
        </VStack>
      </Flex>
    );
  }

  return (
    <Box p={{ base: 4, md: 8 }} bg="gray.50" minH="100vh">
      {/* Header */}
      <Box mb={5}>
        <Text fontSize="2xl" fontWeight="800" color="gray.800" letterSpacing="-0.5px">
          Product Catalog
        </Text>
        <Text color="gray.400" fontSize="sm" mt={0.5}>
          Filter by category, stock status and quantity. Export sheet and Photos (ZIP) cover every matching product.
        </Text>
      </Box>

      <ProductFilters
        filters={filters}
        setFilters={setFilters}
        clearFilters={clearFilters}
        activeCount={activeCount}
        total={loading ? undefined : total}
        isAdmin
        actions={
          <HStack spacing={2}>
            <Button
              size="sm"
              colorScheme="green"
              leftIcon={<DownloadIcon />}
              onClick={handleExport}
              isLoading={exporting}
              loadingText="Exporting"
              isDisabled={!loading && total === 0}
            >
              Export sheet
            </Button>
            <Tooltip label="Download the photos of every product matching these filters as a ZIP" hasArrow>
              <Button
                size="sm"
                colorScheme="blue"
                variant="outline"
                leftIcon={<DownloadIcon />}
                onClick={handleDownloadPhotos}
                isLoading={!!photoProgress}
                loadingText={
                  photoProgress?.total
                    ? `${photoProgress.stage} ${photoProgress.done}/${photoProgress.total}`
                    : photoProgress?.stage
                }
                isDisabled={!loading && total === 0}
              >
                Photos (ZIP)
              </Button>
            </Tooltip>
          </HStack>
        }
      />

      {loading && (
        <Flex justify="center" mb={5}>
          <Spinner size="sm" color="blue.400" />
        </Flex>
      )}

      {/* Grid */}
      {!loading && displayed.length > 0 ? (
        <SimpleGrid columns={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing={5}>
          {displayed.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </SimpleGrid>
      ) : (
        !loading && (
          <Flex justify="center" align="center" minH="40vh">
            <Text color="gray.400" fontSize="sm">
              {activeCount > 0 ? "No products match these filters." : "No products found."}
            </Text>
          </Flex>
        )
      )}

      {!loading && (
        <Pagination page={page} totalPages={totalPages} onChange={setPage} total={total} pageSize={PAGE_SIZE} />
      )}

      {/* Edit Drawer */}
      <ProductEditDrawer
        product={editingProduct}
        isOpen={isDrawerOpen}
        onClose={closeDrawer}
        onSave={handleSave}
      />

      {/* Delete Confirm Dialog */}
      <AlertDialog
        isOpen={isDeleteOpen}
        leastDestructiveRef={cancelRef}
        onClose={closeDelete}
      >
        <AlertDialogOverlay backdropFilter="blur(2px)">
          <AlertDialogContent borderRadius="16px" mx={4}>
            <AlertDialogHeader fontSize="md" fontWeight="700" pt={5}>
              Delete Product
            </AlertDialogHeader>
            <AlertDialogBody fontSize="sm" color="gray.500">
              This action cannot be undone. The product will be permanently removed.
            </AlertDialogBody>
            <AlertDialogFooter gap={2} pb={5}>
              <Button ref={cancelRef} onClick={closeDelete} size="sm" borderRadius="10px" variant="ghost">
                Cancel
              </Button>
              <Button colorScheme="red" onClick={confirmDelete} size="sm" borderRadius="10px">
                Delete Product
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};

export default ProductGridAuth;
