import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Image,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
  Spinner,
  Text,
  useToast,
} from "@chakra-ui/react";
import { SearchIcon } from "@chakra-ui/icons";
import { ImagePlus, RotateCcw } from "lucide-react";
import { URL as API_URL } from "../../context/url";

/**
 * Admin page: pick the image shown for each brand in "Shop by brand" on the
 * website and the app. Brands without a custom image fall back to their
 * newest product's photo.
 */
function BrandImages() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyBrand, setBusyBrand] = useState(null);
  const [query, setQuery] = useState("");
  const fileInputs = useRef({});
  const toast = useToast();
  const token = useMemo(() => localStorage.getItem("token"), []);

  const fetchBrands = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API_URL}/products/brand-showcase`);
      setBrands(
        [...(data.brands ?? [])].sort((a, b) =>
          a.brand.localeCompare(b.brand, undefined, { sensitivity: "base" })
        )
      );
    } catch {
      toast({ title: "Failed to load brands", status: "error", duration: 3000, isClosable: true });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  const upload = async (brand, file) => {
    if (!file) return;
    const form = new FormData();
    form.append("image", file);
    setBusyBrand(brand);
    try {
      const { data } = await axios.put(
        `${API_URL}/brand-images/${encodeURIComponent(brand)}`,
        form,
        { headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" } }
      );
      setBrands((prev) =>
        prev.map((b) =>
          b.brand === brand ? { ...b, image: data.image.imageUrl, hasCustomImage: true } : b
        )
      );
      toast({ title: `Image set for ${brand}`, status: "success", duration: 2500, isClosable: true });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err.response?.data?.msg || err.message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setBusyBrand(null);
    }
  };

  const reset = async (brand) => {
    setBusyBrand(brand);
    try {
      await axios.delete(`${API_URL}/brand-images/${encodeURIComponent(brand)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBrands((prev) =>
        prev.map((b) =>
          b.brand === brand ? { ...b, image: b.productImage, hasCustomImage: false } : b
        )
      );
      toast({ title: `${brand} uses its product photo again`, status: "info", duration: 2500, isClosable: true });
    } catch (err) {
      toast({ title: "Reset failed", description: err.message, status: "error", duration: 3000, isClosable: true });
    } finally {
      setBusyBrand(null);
    }
  };

  const visible = brands.filter((b) =>
    b.brand.toLowerCase().includes(query.trim().toLowerCase())
  );
  const customCount = brands.filter((b) => b.hasCustomImage).length;

  return (
    <Box p={{ base: 4, md: 8 }} bg="gray.50" minH="100vh">
      <Flex mb={5} justify="space-between" align={{ base: "stretch", md: "flex-end" }} direction={{ base: "column", md: "row" }} gap={3}>
        <Box>
          <Heading size="lg" color="gray.800" letterSpacing="-0.5px">
            Brand Images
          </Heading>
          <Text color="gray.500" fontSize="sm" mt={1}>
            Shown in &ldquo;Shop by brand&rdquo; on the website and the app. Brands without a custom
            image use their newest product&rsquo;s photo. {customCount} of {brands.length} customised.
          </Text>
        </Box>
        <InputGroup size="sm" maxW={{ md: "260px" }}>
          <InputLeftElement pointerEvents="none">
            <SearchIcon color="gray.400" />
          </InputLeftElement>
          <Input
            placeholder="Search brands"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            bg="white"
            borderRadius="10px"
          />
        </InputGroup>
      </Flex>

      {loading ? (
        <Flex justify="center" py={16}>
          <Spinner color="blue.400" />
        </Flex>
      ) : visible.length === 0 ? (
        <Text color="gray.500" textAlign="center" py={16}>
          No brands found.
        </Text>
      ) : (
        <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing={4}>
          {visible.map((b) => {
            const busy = busyBrand === b.brand;
            return (
              <Box
                key={b.brand}
                bg="white"
                borderRadius="14px"
                border="1px solid"
                borderColor="gray.100"
                overflow="hidden"
                boxShadow="0 1px 4px rgba(0,0,0,0.04)"
              >
                <Box position="relative" bg="gray.100" h="130px">
                  {b.image ? (
                    <Image src={b.image} alt={b.brand} w="100%" h="100%" objectFit="cover" />
                  ) : (
                    <Flex h="100%" align="center" justify="center">
                      <Text fontSize="xs" color="gray.400">No image</Text>
                    </Flex>
                  )}
                  {busy && (
                    <Flex position="absolute" inset={0} bg="whiteAlpha.700" align="center" justify="center">
                      <Spinner size="sm" color="blue.500" />
                    </Flex>
                  )}
                  <Badge
                    position="absolute"
                    top={2}
                    left={2}
                    colorScheme={b.hasCustomImage ? "green" : "gray"}
                    borderRadius="full"
                    px={2}
                    fontSize="10px"
                  >
                    {b.hasCustomImage ? "Custom" : "Product photo"}
                  </Badge>
                </Box>
                <Box p={3}>
                  <Text fontWeight="700" fontSize="sm" color="gray.800" noOfLines={1}>
                    {b.brand}
                  </Text>
                  <Text fontSize="xs" color="gray.400" mb={2}>
                    {b.count} product{b.count === 1 ? "" : "s"}
                  </Text>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    ref={(el) => {
                      fileInputs.current[b.brand] = el;
                    }}
                    onChange={(e) => {
                      upload(b.brand, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <HStack spacing={2}>
                    <Button
                      size="xs"
                      colorScheme="blue"
                      leftIcon={<ImagePlus size={12} />}
                      onClick={() => fileInputs.current[b.brand]?.click()}
                      isDisabled={busy}
                      flex={1}
                    >
                      {b.hasCustomImage ? "Change" : "Set image"}
                    </Button>
                    {b.hasCustomImage && (
                      <Button
                        size="xs"
                        variant="ghost"
                        leftIcon={<RotateCcw size={12} />}
                        onClick={() => reset(b.brand)}
                        isDisabled={busy}
                      >
                        Reset
                      </Button>
                    )}
                  </HStack>
                </Box>
              </Box>
            );
          })}
        </SimpleGrid>
      )}
    </Box>
  );
}

export default BrandImages;
