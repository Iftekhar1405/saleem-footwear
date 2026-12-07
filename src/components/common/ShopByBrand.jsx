/**
 * ShopByBrand — homepage strip of every brand in the catalog.
 *
 * Brands come from GET /products/brand-showcase, so new brands appear
 * automatically. Each tile links to the shareable filtered products page,
 * e.g. /products?brand=Paragon.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  Box,
  Container,
  Flex,
  Heading,
  IconButton,
  Image,
  Skeleton,
  Text,
} from "@chakra-ui/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@chakra-ui/icons";
import { URL } from "../../context/url";
import columbus from "../images/columbus.png";
import paragon from "../images/paragon.jpg";
import shoefact from "../images/shoefact.jpeg";

// Bundled logos for brands we have artwork for; others use a product photo.
const LOGOS = {
  paragon,
  columbus,
  "shoe factory": shoefact,
  shoefactory: shoefact,
};

const logoFor = (brand) => LOGOS[brand.trim().toLowerCase()] || null;

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

function BrandTile({ item }) {
  const logo = logoFor(item.brand);
  const src = logo || item.image;
  return (
    <Box
      as={Link}
      to={`/products?brand=${encodeURIComponent(item.brand)}`}
      flex="0 0 auto"
      w={{ base: "128px", md: "156px" }}
      bg="white"
      border="1px solid"
      borderColor="gray.100"
      borderRadius="16px"
      p={3}
      textAlign="center"
      scrollSnapAlign="start"
      transition="all 0.2s ease"
      _hover={{ boxShadow: "0 10px 24px rgba(0,0,0,0.08)", transform: "translateY(-3px)", borderColor: "red.100" }}
      _focusVisible={{ outline: "2px solid", outlineColor: "red.400", outlineOffset: "2px" }}
    >
      <Flex h={{ base: "72px", md: "88px" }} align="center" justify="center" mb={2} overflow="hidden" borderRadius="10px" bg="gray.50">
        {src ? (
          <Image
            src={src}
            alt={item.brand}
            maxH="100%"
            maxW="100%"
            objectFit={logo ? "contain" : "cover"}
            w={logo ? "auto" : "100%"}
            h={logo ? "auto" : "100%"}
            loading="lazy"
          />
        ) : (
          <Text fontSize="2xl" fontWeight="800" color="red.500">
            {initials(item.brand)}
          </Text>
        )}
      </Flex>
      <Text fontWeight="700" fontSize="sm" color="gray.800" noOfLines={1} textTransform="uppercase" letterSpacing="0.3px">
        {item.brand}
      </Text>
      <Text fontSize="xs" color="gray.500">
        {item.count} product{item.count === 1 ? "" : "s"}
      </Text>
    </Box>
  );
}

export default function ShopByBrand() {
  const [brands, setBrands] = useState(null);
  const [failed, setFailed] = useState(false);
  const rowRef = useRef(null);

  useEffect(() => {
    let alive = true;
    axios
      .get(`${URL}/products/brand-showcase`)
      .then(({ data }) => alive && setBrands(data.brands || []))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  if (failed || (brands && brands.length === 0)) return null;

  const scrollBy = (dir) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <Box as="section" aria-labelledby="shop-by-brand" bg="gray.50" py={{ base: 6, md: 10 }}>
      <Container maxW="8xl">
        <Flex align="end" justify="space-between" mb={4} gap={3}>
          <Box>
            <Heading id="shop-by-brand" fontSize={{ base: "xl", md: "2xl" }} fontWeight="800" color="gray.800">
              Shop by brand
            </Heading>
            <Text fontSize="sm" color="gray.500" display={{ base: "none", sm: "block" }}>Pick a brand to see its full range.</Text>
          </Box>
          <Flex gap={2} align="center">
            <Text as={Link} to="/products" fontSize="sm" fontWeight="600" color="red.500" mr={2} whiteSpace="nowrap" _hover={{ textDecoration: "underline" }}>
              All products →
            </Text>
            <IconButton display={{ base: "none", md: "inline-flex" }} size="sm" variant="outline" borderRadius="full" aria-label="Scroll brands left" icon={<ChevronLeftIcon />} onClick={() => scrollBy(-1)} />
            <IconButton display={{ base: "none", md: "inline-flex" }} size="sm" variant="outline" borderRadius="full" aria-label="Scroll brands right" icon={<ChevronRightIcon />} onClick={() => scrollBy(1)} />
          </Flex>
        </Flex>

        <Flex
          ref={rowRef}
          gap={{ base: 3, md: 4 }}
          overflowX="auto"
          pb={2}
          scrollSnapType="x mandatory"
          sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
        >
          {brands
            ? brands.map((b) => <BrandTile key={b.brand} item={b} />)
            : Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} flex="0 0 auto" w={{ base: "128px", md: "156px" }} h={{ base: "132px", md: "148px" }} borderRadius="16px" />
              ))}
        </Flex>
      </Container>
    </Box>
  );
}
