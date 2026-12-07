/**
 * ProductFilters — URL-driven filter bar shared by the public /products page
 * and the admin catalog (/edit-products).
 *
 * Every change is written to the query string (see useProductFilters), so the
 * current view can be shared with "Copy link".
 */
import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  ButtonGroup,
  Collapse,
  Flex,
  HStack,
  Input,
  InputGroup,
  InputLeftElement,
  NumberInput,
  NumberInputField,
  Select,
  SimpleGrid,
  Tag,
  TagCloseButton,
  TagLabel,
  Text,
  Wrap,
  WrapItem,
  useToast,
} from "@chakra-ui/react";
import { SearchIcon, LinkIcon, ChevronDownIcon, ChevronUpIcon } from "@chakra-ui/icons";
import useFilterOptions from "../../hooks/useFilterOptions";
import { SORT_OPTIONS, STOCK_OPTIONS } from "../../hooks/useProductFilters";

const LABELS = {
  search: "Search",
  category: "Category",
  stock: "Stock",
  gender: "Gender",
  brand: "Brand",
  material: "Material",
  minPrice: "Min ₹",
  maxPrice: "Max ₹",
  minQty: "Min qty",
  maxQty: "Max qty",
};

const QTY_PRESETS = [
  { label: "Zero qty", minQty: "", maxQty: "0" },
  { label: "Low (1–10)", minQty: "1", maxQty: "10" },
  { label: "Healthy (>10)", minQty: "11", maxQty: "" },
];

/** Case-insensitive match so ?brand=paragon still selects "PARAGON". */
function matchOption(list, value) {
  if (!value) return "";
  return list.find((o) => o.toLowerCase() === value.toLowerCase()) || value;
}

function chipValue(key, value, options) {
  if (key === "stock") return STOCK_OPTIONS.find((o) => o.value === value)?.label || value;
  if (key === "gender") return options.genders.find((g) => g.id === value)?.label || value;
  return value;
}

/** Number field that only commits on blur / Enter, so typing doesn't spam the URL. */
function CommitNumber({ value, onCommit, placeholder }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    if (draft !== value) onCommit(draft);
  };
  return (
    <NumberInput
      size="sm"
      min={0}
      value={draft}
      onChange={(v) => setDraft(v)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && commit()}
    >
      <NumberInputField placeholder={placeholder} bg="white" borderRadius="8px" />
    </NumberInput>
  );
}

export default function ProductFilters({
  filters,
  setFilters,
  clearFilters,
  activeCount,
  total,
  isAdmin = false,
  actions = null,
}) {
  const options = useFilterOptions();
  const toast = useToast();
  const hasAdvanced = Boolean(
    filters.gender ||
      filters.material ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.minQty ||
      filters.maxQty
  );
  const [showMore, setShowMore] = useState(hasAdvanced);

  // Debounced search box -> URL
  const [searchDraft, setSearchDraft] = useState(filters.search);
  useEffect(() => setSearchDraft(filters.search), [filters.search]);
  useEffect(() => {
    if (searchDraft === filters.search) return undefined;
    const t = setTimeout(() => setFilters({ search: searchDraft }), 350);
    return () => clearTimeout(t);
  }, [searchDraft]); // eslint-disable-line react-hooks/exhaustive-deps

  const copyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied", description: "Anyone with this link sees the same filters.", status: "success", duration: 2500 });
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  const sortOptions = SORT_OPTIONS.filter((s) => isAdmin || !s.adminOnly);
  const chips = Object.keys(LABELS)
    .filter((k) => filters[k])
    .filter((k) => isAdmin || !["minQty", "maxQty"].includes(k));

  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="gray.100"
      borderRadius="16px"
      boxShadow="0 1px 4px rgba(0,0,0,0.05)"
      p={{ base: 3, md: 4 }}
      mb={6}
    >
      {/* Primary row */}
      <Flex gap={3} wrap="wrap" align="center">
        <InputGroup size="sm" flex="1 1 220px" maxW={{ md: "300px" }}>
          <InputLeftElement pointerEvents="none" color="gray.400">
            <SearchIcon />
          </InputLeftElement>
          <Input
            placeholder="Search article, brand, category…"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            borderRadius="8px"
          />
        </InputGroup>

        <Select
          size="sm"
          flex="1 1 160px"
          maxW={{ md: "200px" }}
          borderRadius="8px"
          placeholder="All categories"
          value={filters.category}
          onChange={(e) => setFilters({ category: e.target.value })}
          aria-label="Category"
        >
          {options.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>

        <Select
          size="sm"
          flex="1 1 150px"
          maxW={{ md: "180px" }}
          borderRadius="8px"
          placeholder="All brands"
          value={matchOption(options.brands, filters.brand)}
          onChange={(e) => setFilters({ brand: e.target.value })}
          aria-label="Brand"
        >
          {options.brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </Select>

        <ButtonGroup size="sm" isAttached variant="outline" role="radiogroup" aria-label="Stock status">
          {STOCK_OPTIONS.map((o) => {
            const active = filters.stock === o.value;
            return (
              <Button
                key={o.value || "all"}
                role="radio"
                aria-checked={active}
                onClick={() => setFilters({ stock: o.value })}
                bg={active ? "red.500" : "white"}
                color={active ? "white" : "gray.600"}
                borderColor={active ? "red.500" : "gray.200"}
                _hover={{ bg: active ? "red.600" : "gray.50" }}
              >
                {o.label}
              </Button>
            );
          })}
        </ButtonGroup>

        <Select
          size="sm"
          flex="1 1 170px"
          maxW={{ md: "210px" }}
          borderRadius="8px"
          value={filters.sort || "newest"}
          onChange={(e) => setFilters({ sort: e.target.value === "newest" ? "" : e.target.value })}
          aria-label="Sort"
        >
          {sortOptions.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => setShowMore((v) => !v)}
          rightIcon={showMore ? <ChevronUpIcon /> : <ChevronDownIcon />}
        >
          More filters
        </Button>

        <HStack spacing={2} ml={{ base: 0, lg: "auto" }}>
          <Button size="sm" leftIcon={<LinkIcon />} variant="outline" onClick={copyLink}>
            Copy link
          </Button>
          {actions}
        </HStack>
      </Flex>

      {/* Advanced filters */}
      <Collapse in={showMore} animateOpacity>
        <SimpleGrid columns={{ base: 1, sm: 2, md: isAdmin ? 4 : 3 }} spacing={3} mt={4}>
          <Box>
            <Text fontSize="xs" color="gray.500" mb={1}>Gender</Text>
            <Select size="sm" borderRadius="8px" placeholder="Any" value={filters.gender} onChange={(e) => setFilters({ gender: e.target.value })}>
              {options.genders.map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </Select>
          </Box>
          <Box>
            <Text fontSize="xs" color="gray.500" mb={1}>Material</Text>
            <Select size="sm" borderRadius="8px" placeholder="Any" value={filters.material} onChange={(e) => setFilters({ material: e.target.value })}>
              {options.materials.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
          </Box>
          <Box>
            <Text fontSize="xs" color="gray.500" mb={1}>Price (₹)</Text>
            <HStack>
              <CommitNumber placeholder="Min" value={filters.minPrice} onCommit={(v) => setFilters({ minPrice: v })} />
              <CommitNumber placeholder="Max" value={filters.maxPrice} onCommit={(v) => setFilters({ maxPrice: v })} />
            </HStack>
          </Box>

          {isAdmin && (
            <Box gridColumn={{ md: "span 2" }}>
              <Text fontSize="xs" color="gray.500" mb={1}>Total stock quantity (pairs)</Text>
              <HStack flexWrap="wrap" spacing={2}>
                <Box w="90px">
                  <CommitNumber placeholder="Min" value={filters.minQty} onCommit={(v) => setFilters({ minQty: v })} />
                </Box>
                <Box w="90px">
                  <CommitNumber placeholder="Max" value={filters.maxQty} onCommit={(v) => setFilters({ maxQty: v })} />
                </Box>
                {QTY_PRESETS.map((p) => {
                  const active = filters.minQty === p.minQty && filters.maxQty === p.maxQty;
                  return (
                    <Button
                      key={p.label}
                      size="xs"
                      variant={active ? "solid" : "outline"}
                      colorScheme={active ? "red" : "gray"}
                      onClick={() => setFilters(active ? { minQty: "", maxQty: "" } : { minQty: p.minQty, maxQty: p.maxQty })}
                    >
                      {p.label}
                    </Button>
                  );
                })}
              </HStack>
            </Box>
          )}
        </SimpleGrid>
      </Collapse>

      {/* Result count + active chips */}
      <Flex mt={3} align="center" gap={3} wrap="wrap">
        <Text fontSize="sm" color="gray.500">
          {typeof total === "number" ? `${total} product${total === 1 ? "" : "s"}` : ""}
        </Text>
        {chips.length > 0 && (
          <Wrap spacing={2}>
            {chips.map((k) => (
              <WrapItem key={k}>
                <Tag size="sm" borderRadius="full" variant="subtle" colorScheme="red">
                  <TagLabel>
                    {LABELS[k]}: {chipValue(k, filters[k], options)}
                  </TagLabel>
                  <TagCloseButton aria-label={`Remove ${LABELS[k]} filter`} onClick={() => setFilters({ [k]: "" })} />
                </Tag>
              </WrapItem>
            ))}
            {activeCount > 1 && (
              <WrapItem>
                <Button size="xs" variant="link" colorScheme="red" onClick={clearFilters}>
                  Clear all
                </Button>
              </WrapItem>
            )}
          </Wrap>
        )}
      </Flex>
    </Box>
  );
}
