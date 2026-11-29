import {
  DeleteIcon,
  EditIcon,
  SearchIcon,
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
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  Spinner,
  Text,
  Tooltip,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { URL } from "../../context/url";
import ProductEditDrawer, { swatchColor } from "./ProductEditDrawer";

// ─── Data fetching hook ───────────────────────────────────────────────────────

const useFetchData = (url, limit = 20) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const pageRef = useRef(1);

  const fetchData = useCallback(
    async (page) => {
      if (loading || !hasMore) return;
      setLoading(true);
      try {
        const response = await axios.get(url, {
          params: { page, limit },
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (response.data.products.length === 0) {
          setHasMore(false);
        } else {
          setData((prev) => [...prev, ...response.data.products]);
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [url, limit]
  );

  useEffect(() => {
    setData([]);
    pageRef.current = 1;
    setHasMore(true);
    fetchData(pageRef.current);
  }, [url]);

  const handleScroll = useCallback(() => {
    if (document.documentElement.scrollHeight <= window.innerHeight) return;
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (window.scrollY >= scrollableHeight - 200 && window.scrollY > 0 && !loading && hasMore) {
      pageRef.current += 1;
      fetchData(pageRef.current);
    }
  }, [loading, hasMore, fetchData]);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  return { data, loading, error };
};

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
            {colors.slice(0, 9).map((c) => (
              <Tooltip key={c} label={c} placement="top" hasArrow>
                <Box
                  w="14px"
                  h="14px"
                  borderRadius="full"
                  backgroundColor={swatchColor(c)}
                  border="2px solid white"
                  boxShadow="0 0 0 1px rgba(0,0,0,0.12)"
                  cursor="default"
                  flexShrink={0}
                />
              </Tooltip>
            ))}
            {colors.length > 9 && (
              <Text fontSize="10px" color="gray.400" fontWeight="600">
                +{colors.length - 9}
              </Text>
            )}
          </HStack>
        )}

        <Box mt="auto" pt={2} borderTop="1px solid" borderColor="gray.50">
          <Text fontWeight="800" color="gray.900" fontSize="lg">
            ₹{product.price?.toLocaleString("en-IN")}
          </Text>
        </Box>
      </Box>
    </Box>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const ProductGridAuth = () => {
  const { data: products, loading, error } = useFetchData(`${URL}/products`);
  const [productList, setProductList] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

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

  useEffect(() => {
    setProductList(products);
  }, [products]);

  // Server-side search across the full catalog (debounced) — the old client
  // filter only saw the infinitely-scrolled pages, so it missed products that
  // weren't loaded yet.
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await axios.get(`${URL}/products`, {
          params: { search: q, limit: 100 },
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setSearchResults(data.products || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const trimmedSearch = searchQuery.trim();
  const displayed = trimmedSearch ? searchResults : productList;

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
      const applyUpdate = (list) =>
        list.map((p) => (p._id === edited._id ? data.data : p));
      setProductList(applyUpdate);
      setSearchResults(applyUpdate);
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
      const removeDeleted = (list) => list.filter((p) => p._id !== deletingId);
      setProductList(removeDeleted);
      setSearchResults(removeDeleted);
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

  if (loading && products.length === 0) {
    return (
      <Flex justify="center" align="center" minH="60vh">
        <VStack spacing={3}>
          <Spinner size="xl" color="blue.500" thickness="3px" />
          <Text color="gray.400" fontSize="sm">Loading products…</Text>
        </VStack>
      </Flex>
    );
  }

  if (error && products.length === 0) {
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
      <Flex justify="space-between" align="flex-start" mb={7} flexWrap="wrap" gap={4}>
        <Box>
          <Text fontSize="2xl" fontWeight="800" color="gray.800" letterSpacing="-0.5px">
            Product Catalog
          </Text>
          <Text color="gray.400" fontSize="sm" mt={0.5}>
            {displayed.length} product{displayed.length !== 1 ? "s" : ""}
            {trimmedSearch ? " match your search" : " total"}
          </Text>
        </Box>
        <InputGroup maxW="300px" size="sm">
          <InputLeftElement color="gray.400" pointerEvents="none">
            <SearchIcon />
          </InputLeftElement>
          <Input
            placeholder="Search article, brand, category…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="10px"
            _focus={{ borderColor: "blue.400", boxShadow: "0 0 0 1px var(--chakra-colors-blue-400)" }}
          />
        </InputGroup>
      </Flex>

      {/* Loading more / searching */}
      {((loading && productList.length > 0) || searching) && (
        <Flex justify="center" mb={5}>
          <Spinner size="sm" color="blue.400" />
        </Flex>
      )}

      {/* Grid */}
      {displayed.length > 0 ? (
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
        !loading &&
        !searching && (
          <Flex justify="center" align="center" minH="40vh">
            <Text color="gray.400" fontSize="sm">
              {trimmedSearch ? "No products match your search." : "No products found."}
            </Text>
          </Flex>
        )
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
