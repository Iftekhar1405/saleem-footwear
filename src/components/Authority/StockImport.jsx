import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertIcon,
  AlertTitle,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Heading,
  Input,
  Progress,
  SimpleGrid,
  Spinner,
  Stat,
  StatLabel,
  StatNumber,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  VStack,
  Wrap,
  WrapItem,
  useToast,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PAIRS_PER_SET } from "../../constants/pricing";
import { URL } from "../../context/url";
import AddProduct from "./AddProduct";
import ProductEditDrawer from "./ProductEditDrawer";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const errorMessage = (err, fallback) =>
  err?.response?.data?.message || err?.response?.data?.msg || fallback;

// Labels a change's `reason` field so a swept colour (cleared to zero for
// being absent from the file on a fully-resolved article) is never
// indistinguishable from a colour the file actually reported a quantity for.
const reasonBadge = (reason) =>
  reason === "sweep"
    ? { label: "Swept to zero", colorScheme: "red" }
    : { label: "Matched row", colorScheme: "blue" };

// Describes the in-stock transition between a change's before/after state.
const stockTransition = (before, after) => {
  const wasIn = Boolean(before?.inStock);
  const isIn = Boolean(after?.inStock);
  if (wasIn && isIn) return { label: "Still in stock", colorScheme: "green" };
  if (wasIn && !isIn) return { label: "Out of stock", colorScheme: "red" };
  if (!wasIn && isIn) return { label: "Back in stock", colorScheme: "green" };
  return { label: "Still out of stock", colorScheme: "gray" };
};

// Turns one backend warning object into a readable title + detail line.
// Warning shapes vary by type, so this is intentionally defensive about
// missing fields rather than assuming every field is always present.
const describeWarning = (warning) => {
  const lineNos = warning.lineNo != null ? [warning.lineNo] : warning.lineNos || [];
  const lineText = lineNos.length ? `Row${lineNos.length > 1 ? "s" : ""} ${lineNos.join(", ")}` : null;

  switch (warning.type) {
    case "negative-quantity":
      return {
        title: "Negative quantity",
        detail: warning.detail || warning.description,
      };
    case "unparseable-row":
      return {
        title: "Unreadable row",
        detail: warning.detail || warning.description,
      };
    case "no-size-overlap":
      return {
        title: "Ambiguous match",
        detail: `Article ${warning.article ?? "?"}, colour ${warning.colorCode ?? "?"}, size ${
          warning.size ?? "?"
        } matched more than one catalog product. ${lineText || ""}`.trim(),
      };
    case "brand-mismatch":
      return {
        title: "Brand mismatch",
        detail: `Article ${warning.article ?? "?"}: file says "${warning.brandGroup ?? "?"}", catalog says "${
          warning.brand ?? "?"
        }". ${lineText || ""}`.trim(),
        productId: warning.productId,
      };
    case "marker-collision":
      return {
        title: "Marker collision",
        detail: `Conflicting descriptions for the same colour across rows: ${
          (warning.descriptions || []).join(" / ")
        }. ${lineText || ""}`.trim(),
        productId: warning.productId,
      };
    default:
      return {
        title: warning.type || "Warning",
        detail: warning.detail || warning.description || JSON.stringify(warning),
      };
  }
};

// ─── Summary stat tile ────────────────────────────────────────────────────────

const SummaryStat = ({ label, value, colorScheme, note }) => (
  <Stat
    bg="gray.50"
    borderWidth="1px"
    borderColor="gray.200"
    borderRadius="md"
    px={4}
    py={3}
  >
    <StatLabel fontSize="xs" color="gray.600">
      {label}
    </StatLabel>
    <StatNumber fontSize="xl" color={colorScheme ? `${colorScheme}.600` : "gray.800"}>
      {value}
    </StatNumber>
    {note && (
      <Text fontSize="2xs" color={colorScheme ? `${colorScheme}.600` : "gray.500"} fontWeight="600">
        {note}
      </Text>
    )}
  </Stat>
);

// ─── Scrollable section wrapper ───────────────────────────────────────────────

const ReportSection = ({ title, count, children, accentColor, description, maxH = "360px" }) => (
  <Box
    borderWidth="1px"
    borderColor={accentColor ? `${accentColor}.200` : "gray.200"}
    borderRadius="md"
    overflow="hidden"
  >
    <Box
      bg={accentColor ? `${accentColor}.50` : "gray.50"}
      px={4}
      py={2}
      borderBottomWidth="1px"
      borderColor={accentColor ? `${accentColor}.200` : "gray.200"}
    >
      <Flex align="center" justify="space-between">
        <Heading size="sm" color={accentColor ? `${accentColor}.700` : "gray.700"}>
          {title}
        </Heading>
        <Badge colorScheme={accentColor || "gray"}>{count}</Badge>
      </Flex>
      {description && (
        <Text fontSize="xs" color={accentColor ? `${accentColor}.700` : "gray.600"} mt={1}>
          {description}
        </Text>
      )}
    </Box>
    {/* Independent scroll region: a long list here never pushes the next
        section, or the page's own scrollbar, out of reach. */}
    <Box maxH={maxH} overflowY="auto">
      {children}
    </Box>
  </Box>
);

// ─── Main component ───────────────────────────────────────────────────────────

const StockImport = () => {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [preview, setPreview] = useState(null);
  const [applied, setApplied] = useState(null);
  const [errorText, setErrorText] = useState(null);

  // ─── Resolution-action state ──────────────────────────────────────────────
  // None of this ever touches `preview`/`setPreview` — the preview the admin
  // is looking at must survive every drawer open/save/close untouched. Only
  // a brand-new preview run (or picking a new file / Start Over) resets it.
  const [resolvedKeys, setResolvedKeys] = useState(() => new Set());
  const [loadingRowKey, setLoadingRowKey] = useState(null);
  const [createDrawer, setCreateDrawer] = useState(null); // { key, article, initialValues } | null
  const [editDrawer, setEditDrawer] = useState(null); // { key, product } | null
  const [duplicateConfirm, setDuplicateConfirm] = useState(null); // { entry, matches } | null
  const cancelRef = useRef(null);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setErrorText(null);
    // A newly chosen file invalidates any preview already on screen — the
    // apply button must stay gated to a preview that matches what it would submit.
    setPreview(null);
    setApplied(null);
    setResolvedKeys(new Set());
    setCreateDrawer(null);
    setEditDrawer(null);
    setDuplicateConfirm(null);
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setApplied(null);
    setErrorText(null);
    setResolvedKeys(new Set());
    setCreateDrawer(null);
    setEditDrawer(null);
    setDuplicateConfirm(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handlePreview = async () => {
    if (!file) return;
    setIsPreviewing(true);
    setErrorText(null);
    setApplied(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await axios.post(`${URL}/stock-import/preview`, formData, {
        headers: {
          ...authHeaders(),
          "Content-Type": "multipart/form-data",
        },
      });
      setPreview(response.data);
      // A freshly-run preview is a new set of rows — any "resolved" marks or
      // open resolution drawers belonged to the previous run's rows.
      setResolvedKeys(new Set());
      setCreateDrawer(null);
      setEditDrawer(null);
      setDuplicateConfirm(null);
    } catch (err) {
      const message = errorMessage(err, "Could not parse this file. Confirm it is the MARG closing-stock .XLS export.");
      setErrorText(message);
      setPreview(null);
      toast({
        title: "Preview failed",
        description: message,
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleApply = async () => {
    if (!file || !preview) return;
    setIsApplying(true);
    setErrorText(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await axios.post(`${URL}/stock-import/apply`, formData, {
        headers: {
          ...authHeaders(),
          "Content-Type": "multipart/form-data",
        },
      });
      setApplied(response.data);
      toast({
        title: "Stock import applied",
        description: `Run ${response.data.runId} completed.`,
        status: "success",
        duration: 5000,
        isClosable: true,
      });
    } catch (err) {
      const message = errorMessage(
        err,
        "Applying the import failed partway through. The catalog may have been partly updated - re-run the preview before trying again so you can see exactly what still needs to change."
      );
      setErrorText(message);
      toast({
        title: "Apply failed",
        description: message,
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsApplying(false);
    }
  };

  const counts = preview?.counts || {};
  const changes = preview?.changes || [];
  const sweep = preview?.sweep || [];
  const unmatchedArticles = preview?.unmatchedArticles || [];
  const unresolvedColors = preview?.unresolvedColors || [];
  const blockedRows = preview?.blockedRows || [];
  const warnings = preview?.warnings || [];
  const unparseableRowCount = counts.unparseableRows ?? 0;
  // The apply endpoint refuses the whole out-of-stock sweep when the file
  // had any unparseable rows (it can't safely gate per-article). The
  // preview is what an admin is approving, so it must say so up front
  // rather than let them approve a sweep that will silently no-op.
  const sweepWillBeSkipped = unparseableRowCount > 0 && sweep.length > 0;

  // ─── Going out of stock ────────────────────────────────────────────────────
  // Two different things leave a colour unsellable, and the admin cares about
  // the outcome, not which backend check produced it, so they share one panel:
  //   · swept   - absent from the file on an otherwise fully-resolved article,
  //               cleared to zero (and skippable, see above)
  //   · low qty - the file did report pairs, but at or below one set's worth,
  //               which the backend writes as inStock:false
  const outOfStockRows = [
    ...sweep.map((s) => ({
      key: `sweep:${s.productId}:${s.color}`,
      article: s.article,
      color: s.color,
      beforeQty: s.before?.qty ?? 0,
      afterQty: 0,
      reason: "sweep",
    })),
    ...changes
      .filter((c) => !c.after?.inStock && (c.after?.qty ?? 0) > 0)
      .map((c) => ({
        key: `low:${c.productId}:${c.color}`,
        article: c.article,
        color: c.color,
        beforeQty: c.before?.qty ?? 0,
        afterQty: c.after?.qty ?? 0,
        reason: "low",
      })),
  ];

  // ─── Resolution-action helpers ────────────────────────────────────────────
  // Stable keys derived from identity the backend already de-duplicates by
  // (article for unmatchedArticles, productId+colorCode for unresolvedColors)
  // — never array index, so they don't shift if the list re-renders.
  const unmatchedKey = (entry) => `unmatched:${entry.article}`;
  const colorRowKey = (entry) => `color:${entry.productId}:${entry.colorCode}`;

  // ─── Workbench grouping ────────────────────────────────────────────────────
  // Regrouped by what the admin must do, not by which backend check produced
  // the row. "Needs you" is the one bucket they work down over the course of
  // a morning, so it's measured against resolvedKeys rather than just read
  // off the raw array lengths.
  const needsYouTotal = unmatchedArticles.length + unresolvedColors.length;
  const needsYouResolved =
    unmatchedArticles.filter((u) => resolvedKeys.has(unmatchedKey(u))).length +
    unresolvedColors.filter((u) => resolvedKeys.has(colorRowKey(u))).length;
  const needsYouRemaining = needsYouTotal - needsYouResolved;
  const needsYouProgress = needsYouTotal ? Math.round((needsYouResolved / needsYouTotal) * 100) : 100;

  // The single size-gap warning carries no productId and is ambiguous
  // between duplicate catalog documents - exactly like a blockedRow - so it
  // belongs with the blocked rows rather than dressed up as an actionable
  // colour problem among the warnings below.
  const sizeGapWarnings = warnings.filter((w) => w.type === "no-size-overlap");
  const otherWarnings = warnings.filter((w) => w.type !== "no-size-overlap");
  const blockedEntries = [
    ...blockedRows.map((b, idx) => ({
      key: `blocked:${b.article}:${b.colorCode}:${b.lineNo}:${idx}`,
      article: b.article,
      colorCode: b.colorCode,
      size: b.size,
      lineNo: b.lineNo,
      note: `Ambiguous across ${
        b.candidateProductIds?.length ?? "multiple"
      } catalog documents for this article — needs the duplicate-document merge before it can be resolved here.`,
    })),
    ...sizeGapWarnings.map((w, idx) => ({
      key: `sizegap:${w.article}:${w.colorCode}:${w.lineNo}:${idx}`,
      article: w.article,
      colorCode: w.colorCode,
      size: w.size,
      lineNo: w.lineNo,
      note: "No catalog document's size range covers this row, and the colour exists on more than one duplicate document for this article — needs the duplicate-document merge before it can be resolved here.",
    })),
  ];

  const openCreateDrawer = (entry) => {
    const colors = [
      ...new Set((entry.fileRows || []).map((r) => r.colorCode).filter(Boolean)),
    ];
    const size = entry.fileRows?.[0]?.size || "";
    // The entry itself carries no brand field (matchRows never retains the
    // row's brandGroup on an unmatched article) — fall back to the file's
    // single brand group when the upload is unambiguous about it, otherwise
    // leave it for the admin to fill in rather than guessing.
    const brand = preview?.brandGroups?.length === 1 ? preview.brandGroups[0] : "";
    setCreateDrawer({
      key: unmatchedKey(entry),
      article: entry.article,
      initialValues: { article: entry.article, brand, colors, size },
    });
  };

  // Review Focus 3: guard against creating a duplicate article. Runs before
  // the create drawer ever opens — a 404 (nothing found) is the only path
  // that opens it directly; anything found makes the admin confirm first.
  const handleCreateClick = async (entry) => {
    const key = unmatchedKey(entry);
    setLoadingRowKey(key);
    try {
      const { data } = await axios.get(`${URL}/products/article`, {
        params: { article: entry.article },
        headers: authHeaders(),
      });
      setDuplicateConfirm({ entry, matches: data.products || [] });
    } catch (err) {
      if (err.response?.status === 404) {
        openCreateDrawer(entry);
      } else {
        toast({
          title: "Could not check for an existing product",
          description: errorMessage(err, "Try again before creating a new product."),
          status: "error",
          duration: 4000,
          isClosable: true,
        });
      }
    } finally {
      setLoadingRowKey(null);
    }
  };

  const confirmCreateAnyway = () => {
    if (!duplicateConfirm) return;
    const { entry } = duplicateConfirm;
    setDuplicateConfirm(null);
    openCreateDrawer(entry);
  };

  // Opens ProductEditDrawer for an unresolved-colour entry, with the ERP
  // colour code pre-added as a new (empty) colour so the admin can supply an
  // image for it or rename an existing colour onto it.
  const handleResolveColorClick = async (entry) => {
    const key = colorRowKey(entry);
    setLoadingRowKey(key);
    try {
      const { data } = await axios.get(`${URL}/products/${entry.productId}`, {
        headers: authHeaders(),
      });
      const product = data.product;
      const colors = { ...(product.colors || {}) };
      if (!(entry.colorCode in colors)) colors[entry.colorCode] = [];
      const colorsStock = product.colorsStock || [];
      const hasStockEntry = colorsStock.some((s) => s.color === entry.colorCode);
      setEditDrawer({
        key,
        product: {
          ...product,
          colors,
          colorsStock: hasStockEntry
            ? colorsStock
            : [...colorsStock, { color: entry.colorCode, inStock: true }],
        },
      });
    } catch (err) {
      toast({
        title: "Could not load product",
        description: errorMessage(err, "Try again."),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setLoadingRowKey(null);
    }
  };

  // Review Focus 2: resolved-marking happens here and only here — inside the
  // save's success branch, after the PATCH has actually returned. A failed
  // save falls into the catch below, which never touches resolvedKeys and
  // never closes the drawer, so the row is left exactly as it was.
  const handleEditDrawerSave = async (edited) => {
    try {
      await axios.patch(`${URL}/products/${edited._id}`, edited, {
        headers: authHeaders(),
      });
      setResolvedKeys((prev) => new Set(prev).add(editDrawer.key));
      setEditDrawer(null);
      toast({ title: "Product updated", status: "success", duration: 2500, isClosable: true });
    } catch (err) {
      toast({
        title: "Failed to save",
        description: errorMessage(err, "The change was not saved. Try again."),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    }
  };

  return (
    <Box maxW="1100px" mx="auto" p={{ base: 4, md: 8 }}>
      <Heading size="lg" mb={1}>
        Closing Stock Import
      </Heading>
      <Text color="gray.600" mb={6}>
        Upload the morning MARG closing-stock export, review exactly what would change, then confirm.
      </Text>

      {errorText && (
        <Alert status="error" borderRadius="md" mb={4}>
          <AlertIcon />
          <Box>
            <AlertTitle>Something went wrong</AlertTitle>
            <AlertDescription>{errorText}</AlertDescription>
          </Box>
        </Alert>
      )}

      {applied ? (
        <AppliedView applied={applied} onStartOver={reset} />
      ) : (
        <VStack align="stretch" spacing={6}>
          {/* ─── Choose file ─── */}
          <Box borderWidth="1px" borderColor="gray.200" borderRadius="md" p={4}>
            <FormControl>
              <FormLabel fontSize="sm">Closing-stock file (.XLS)</FormLabel>
              <HStack>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept=".xls"
                  onChange={handleFileChange}
                  maxW="360px"
                  isDisabled={isPreviewing || isApplying}
                />
                <Button
                  colorScheme="blue"
                  onClick={handlePreview}
                  isDisabled={!file}
                  isLoading={isPreviewing}
                  loadingText="Parsing"
                >
                  {preview ? "Re-preview" : "Preview Import"}
                </Button>
                {(preview || file) && (
                  <Button variant="ghost" onClick={reset} isDisabled={isPreviewing || isApplying}>
                    Start Over
                  </Button>
                )}
              </HStack>
            </FormControl>
          </Box>

          {isPreviewing && (
            <Flex justify="center" py={8}>
              <Spinner size="lg" />
            </Flex>
          )}

          {/* ─── Preview ─── */}
          {preview && (
            <VStack align="stretch" spacing={6}>
              <Box>
                <Text fontSize="sm" color="gray.600" mb={3}>
                  Report date: {preview.reportDate || "unknown"}
                  {preview.brandGroups?.length ? ` · Brands: ${preview.brandGroups.join(", ")}` : ""}
                </Text>

                {/* The one number the admin works down over the course of a
                    morning, called out on its own so progress is legible
                    without reading every row underneath it. */}
                <Box
                  borderWidth="1px"
                  borderColor="orange.200"
                  bg="orange.50"
                  borderRadius="md"
                  px={4}
                  py={3}
                  mb={3}
                >
                  <Flex justify="space-between" align={{ base: "flex-start", sm: "center" }} wrap="wrap" gap={3}>
                    <Box>
                      <Heading size="sm" color="orange.800">
                        Needs you
                      </Heading>
                      <Text fontSize="xs" color="orange.700">
                        Unmatched articles and unresolved colours — the catalog won&apos;t update for these until you act.
                      </Text>
                    </Box>
                    <Box minW="200px">
                      <HStack justify="space-between" mb={1}>
                        <Text fontSize="sm" fontWeight="700" color="orange.800">
                          {needsYouRemaining} remaining
                        </Text>
                        <Text fontSize="xs" color="orange.700">
                          {needsYouResolved} of {needsYouTotal} done
                        </Text>
                      </HStack>
                      <Progress
                        value={needsYouProgress}
                        size="sm"
                        borderRadius="full"
                        colorScheme={needsYouRemaining === 0 ? "green" : "orange"}
                      />
                    </Box>
                  </Flex>
                </Box>

                <SimpleGrid columns={{ base: 2, md: 3, lg: 6 }} spacing={3}>
                  <SummaryStat label="Rows parsed" value={counts.rows ?? 0} />
                  <SummaryStat label="Colour matches" value={counts.matched ?? 0} />
                  <SummaryStat label="Changes" value={changes.length} colorScheme="blue" />
                  <SummaryStat
                    label="Going out of stock"
                    value={outOfStockRows.length}
                    colorScheme={sweepWillBeSkipped ? "orange" : "red"}
                    note={sweepWillBeSkipped ? `${sweep.length} will be skipped` : undefined}
                  />
                  <SummaryStat label="Blocked" value={blockedEntries.length} colorScheme="gray" />
                  <SummaryStat label="Warnings" value={otherWarnings.length} colorScheme="yellow" />
                </SimpleGrid>
              </Box>

              <HStack justify="flex-end">
                <Button
                  colorScheme="red"
                  onClick={handleApply}
                  isDisabled={!preview}
                  isLoading={isApplying}
                  loadingText="Applying"
                >
                  Apply Import
                </Button>
              </HStack>

              <ReportSection
                title="What will change"
                count={changes.length}
                accentColor="blue"
                description="Quantity diffs this file would write to the catalog if you apply now."
              >
                {changes.length === 0 ? (
                  <EmptyNote text="No colour-level changes in this file." />
                ) : (
                  <TableContainer>
                    <Table variant="simple" size="sm">
                      <Thead position="sticky" top={0} bg="white">
                        <Tr>
                          <Th>Article</Th>
                          <Th>Colour</Th>
                          <Th isNumeric>Before Qty</Th>
                          <Th isNumeric>After Qty</Th>
                          <Th>In-stock</Th>
                          <Th>Rows</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        {changes.map((c) => {
                          const transition = stockTransition(c.before, c.after);
                          return (
                            <Tr key={`${c.productId}-${c.color}`}>
                              <Td>{c.article}</Td>
                              <Td>{c.color}</Td>
                              <Td isNumeric>{c.before?.qty ?? 0}</Td>
                              <Td isNumeric fontWeight="600">
                                {c.after?.qty ?? 0}
                              </Td>
                              <Td>
                                <Badge colorScheme={transition.colorScheme}>{transition.label}</Badge>
                              </Td>
                              <Td fontSize="xs" color="gray.500">
                                {c.rows?.join(", ")}
                              </Td>
                            </Tr>
                          );
                        })}
                      </Tbody>
                    </Table>
                  </TableContainer>
                )}
              </ReportSection>

              {/* ─── Needs you ──────────────────────────────────────────────
                  Grouped by what the admin must do (resolve a row), not by
                  which backend check produced it. Unmatched articles and
                  unresolved colours get their own independently scrollable
                  list each, inside one workbench panel so the "needs you"
                  count above has a home to be worked down in. */}
              <Box borderWidth="1px" borderColor="orange.200" borderRadius="md" overflow="hidden">
                <Flex
                  bg="orange.50"
                  px={4}
                  py={2}
                  align="center"
                  justify="space-between"
                  borderBottomWidth="1px"
                  borderColor="orange.200"
                >
                  <Heading size="sm" color="orange.700">
                    Needs you
                  </Heading>
                  <Badge colorScheme="orange">{needsYouRemaining} of {needsYouTotal} remaining</Badge>
                </Flex>
                <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={3} p={3} bg="orange.50">
                  <ReportSection
                    title="Unmatched articles"
                    count={unmatchedArticles.length}
                    accentColor="orange"
                  >
                    {unmatchedArticles.length === 0 ? (
                      <EmptyNote text="Every article in the file matched a catalog product." />
                    ) : (
                      <TableContainer>
                        <Table variant="simple" size="sm">
                          <Thead position="sticky" top={0} bg="white">
                            <Tr>
                              <Th>Article</Th>
                              <Th>Rows</Th>
                              <Th>Suggestions</Th>
                              <Th>Action</Th>
                            </Tr>
                          </Thead>
                          <Tbody>
                            {unmatchedArticles.map((u) => {
                              const key = unmatchedKey(u);
                              const resolved = resolvedKeys.has(key);
                              return (
                                <Tr key={u.article}>
                                  <Td textDecoration={resolved ? "line-through" : "none"} color={resolved ? "gray.400" : "inherit"}>
                                    {u.article}
                                  </Td>
                                  <Td fontSize="xs" color="gray.500">
                                    {u.rows?.join(", ")}
                                  </Td>
                                  <Td>
                                    <SuggestionList items={u.suggestions} />
                                  </Td>
                                  <Td>
                                    {resolved ? (
                                      <Badge colorScheme="green" fontSize="0.65rem">
                                        resolved — re-run to confirm
                                      </Badge>
                                    ) : (
                                      <Button
                                        size="xs"
                                        colorScheme="orange"
                                        variant="outline"
                                        onClick={() => handleCreateClick(u)}
                                        isLoading={loadingRowKey === key}
                                        loadingText="Checking"
                                      >
                                        Create product
                                      </Button>
                                    )}
                                  </Td>
                                </Tr>
                              );
                            })}
                          </Tbody>
                        </Table>
                      </TableContainer>
                    )}
                  </ReportSection>

                  <ReportSection
                    title="Unresolved colours"
                    count={unresolvedColors.length}
                    accentColor="orange"
                    maxH="420px"
                  >
                    {unresolvedColors.length === 0 ? (
                      <EmptyNote text="Every matched article's colours resolved cleanly." />
                    ) : (
                      <TableContainer>
                        <Table variant="simple" size="sm">
                          <Thead position="sticky" top={0} bg="white">
                            <Tr>
                              <Th>Article</Th>
                              <Th>Colour code</Th>
                              <Th>Suggestions</Th>
                              <Th>Rows</Th>
                              <Th>Product</Th>
                              <Th>Action</Th>
                            </Tr>
                          </Thead>
                          <Tbody>
                            {unresolvedColors.map((u, idx) => {
                              const key = colorRowKey(u);
                              const resolved = resolvedKeys.has(key);
                              return (
                                <Tr key={`${u.productId}-${u.colorCode}-${idx}`}>
                                  <Td textDecoration={resolved ? "line-through" : "none"} color={resolved ? "gray.400" : "inherit"}>
                                    {u.article}
                                  </Td>
                                  <Td textDecoration={resolved ? "line-through" : "none"} color={resolved ? "gray.400" : "inherit"}>
                                    {u.colorCode}
                                  </Td>
                                  <Td>
                                    <SuggestionList items={u.suggestions} />
                                  </Td>
                                  <Td fontSize="xs" color="gray.500">
                                    {u.rows?.join(", ")}
                                  </Td>
                                  <Td>
                                    {u.productId ? (
                                      <Link to={`/product/${u.productId}`} target="_blank" rel="noopener noreferrer">
                                        <Text as="span" color="blue.500" textDecoration="underline" fontSize="sm">
                                          View product
                                        </Text>
                                      </Link>
                                    ) : (
                                      "—"
                                    )}
                                  </Td>
                                  <Td>
                                    {resolved ? (
                                      <Badge colorScheme="green" fontSize="0.65rem">
                                        resolved — re-run to confirm
                                      </Badge>
                                    ) : (
                                      <Button
                                        size="xs"
                                        colorScheme="purple"
                                        variant="outline"
                                        isDisabled={!u.productId}
                                        onClick={() => handleResolveColorClick(u)}
                                        isLoading={loadingRowKey === key}
                                        loadingText="Loading"
                                      >
                                        Resolve colour
                                      </Button>
                                    )}
                                  </Td>
                                </Tr>
                              );
                            })}
                          </Tbody>
                        </Table>
                      </TableContainer>
                    )}
                  </ReportSection>
                </SimpleGrid>
              </Box>

              <ReportSection
                title="Going out of stock"
                count={outOfStockRows.length}
                accentColor={sweepWillBeSkipped ? "orange" : "red"}
                description={`Colours that won't be sellable after you apply: absent from this file on an otherwise fully-resolved article (cleared to zero), or down to ${PAIRS_PER_SET} pairs or fewer — under one full set.`}
              >
                {sweepWillBeSkipped && (
                  <Alert status="warning" fontSize="sm">
                    <AlertIcon />
                    {unparseableRowCount} row{unparseableRowCount === 1 ? "" : "s"} in this file
                    could not be parsed, so the sweep will be skipped if you apply now — the{" "}
                    {sweep.length} &quot;absent from file&quot; colour{sweep.length === 1 ? "" : "s"}{" "}
                    below will not be cleared. Low-stock colours are unaffected and still go out of
                    stock.
                  </Alert>
                )}
                {outOfStockRows.length === 0 ? (
                  <EmptyNote text="No colours are going out of stock." />
                ) : (
                  <TableContainer>
                    <Table variant="simple" size="sm">
                      <Thead position="sticky" top={0} bg="red.50">
                        <Tr>
                          <Th>Article</Th>
                          <Th>Colour</Th>
                          <Th isNumeric>Before Qty</Th>
                          <Th isNumeric>After Qty</Th>
                          <Th>Why</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        {outOfStockRows.map((row) => (
                          <Tr key={row.key} bg="red.50">
                            <Td>{row.article}</Td>
                            <Td>{row.color}</Td>
                            <Td isNumeric>{row.beforeQty}</Td>
                            <Td isNumeric>{row.afterQty}</Td>
                            <Td>
                              {row.reason === "sweep" ? (
                                <Badge colorScheme="red">Absent from file</Badge>
                              ) : (
                                <Badge colorScheme="orange">
                                  Under a set (≤ {PAIRS_PER_SET} pairs)
                                </Badge>
                              )}
                            </Td>
                          </Tr>
                        ))}
                      </Tbody>
                    </Table>
                  </TableContainer>
                )}
              </ReportSection>

              <ReportSection
                title="Blocked"
                count={blockedEntries.length}
                accentColor="gray"
                description="Can't be fixed from this screen — each is ambiguous between duplicate catalog documents for the article, and stays blocked until those documents are merged. No action is offered here."
              >
                {blockedEntries.length === 0 ? (
                  <EmptyNote text="No rows are blocked on duplicate catalog documents." />
                ) : (
                  <TableContainer>
                    <Table variant="simple" size="sm">
                      <Thead position="sticky" top={0} bg="white">
                        <Tr>
                          <Th>Article</Th>
                          <Th>Colour code</Th>
                          <Th>Size</Th>
                          <Th>Row</Th>
                          <Th>Note</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        {blockedEntries.map((b) => (
                          <Tr key={b.key}>
                            <Td>{b.article}</Td>
                            <Td>{b.colorCode}</Td>
                            <Td>{b.size}</Td>
                            <Td fontSize="xs" color="gray.500">
                              {b.lineNo}
                            </Td>
                            <Td fontSize="xs" color="gray.500">
                              {b.note}
                            </Td>
                          </Tr>
                        ))}
                      </Tbody>
                    </Table>
                  </TableContainer>
                )}
              </ReportSection>

              <ReportSection title="Warnings" count={otherWarnings.length} accentColor="yellow">
                {otherWarnings.length === 0 ? (
                  <EmptyNote text="No warnings for this file." />
                ) : (
                  <VStack align="stretch" spacing={0} divider={<Divider />} p={3}>
                    {otherWarnings.map((w, idx) => {
                      const described = describeWarning(w);
                      return (
                        <Box key={idx} py={2}>
                          <HStack spacing={2} mb={1}>
                            <Badge colorScheme="yellow">{described.title}</Badge>
                            {described.productId && (
                              <Link to={`/product/${described.productId}`} target="_blank" rel="noopener noreferrer">
                                <Text as="span" color="blue.500" textDecoration="underline" fontSize="xs">
                                  View product
                                </Text>
                              </Link>
                            )}
                          </HStack>
                          <Text fontSize="sm" color="gray.700">
                            {described.detail}
                          </Text>
                        </Box>
                      );
                    })}
                  </VStack>
                )}
              </ReportSection>
            </VStack>
          )}
        </VStack>
      )}

      {/* ─── Resolution drawers / dialogs ───────────────────────────────────
          Each is only ever rendered while its state is set, so closing it
          (onClose / Cancel / a successful save) unmounts it completely —
          belt-and-braces against stale form state, on top of AddProduct's
          and ProductEditDrawer's own resets. None of this reaches setPreview;
          the preview above is untouched by opening, saving in, or closing
          any of these. */}

      {createDrawer && (
        <Drawer
          isOpen
          onClose={() => setCreateDrawer(null)}
          size="full"
          placement="right"
          closeOnOverlayClick={false}
          closeOnEsc={false}
        >
          <DrawerOverlay />
          <DrawerContent>
            <DrawerCloseButton />
            <DrawerHeader borderBottomWidth="1px">
              Create product — {createDrawer.article}
            </DrawerHeader>
            <DrawerBody bg="gray.50">
              <AddProduct
                initialValues={createDrawer.initialValues}
                embedded
                onCreated={() => {
                  // Success path only — AddProduct calls onCreated right
                  // after its POST resolves, never on a failed save.
                  setResolvedKeys((prev) => new Set(prev).add(createDrawer.key));
                  setCreateDrawer(null);
                }}
              />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      )}

      {editDrawer && (
        <ProductEditDrawer
          product={editDrawer.product}
          isOpen
          onClose={() => setEditDrawer(null)}
          onSave={handleEditDrawerSave}
        />
      )}

      <AlertDialog
        isOpen={!!duplicateConfirm}
        leastDestructiveRef={cancelRef}
        onClose={() => setDuplicateConfirm(null)}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Possible existing product
            </AlertDialogHeader>
            <AlertDialogBody>
              <Text mb={2}>
                A search for article &quot;{duplicateConfirm?.entry.article}&quot; found{" "}
                {duplicateConfirm?.matches.length || 0} catalog product
                {(duplicateConfirm?.matches.length || 0) === 1
                  ? " that contains or looks like it"
                  : "s that contain or look like it"}{" "}
                — a loose text match, not necessarily an exact one. Review the list before
                assuming any of these is really a clash:
              </Text>
              <VStack align="stretch" spacing={1} mb={1}>
                {(duplicateConfirm?.matches || []).slice(0, 5).map((p) => (
                  <Text key={p._id} fontSize="sm" color="gray.700">
                    {p.article} — {p.brand || "no brand"} ({p._id})
                  </Text>
                ))}
              </VStack>
              {(duplicateConfirm?.matches.length || 0) > 5 && (
                <Text fontSize="xs" color="gray.500" mb={2}>
                  Showing 5 of {duplicateConfirm.matches.length}.
                </Text>
              )}
              <Text fontSize="sm" color="gray.600">
                Creating a new product anyway adds a second document for this article, which
                feeds the exact duplicate-document problem that blocks rows from being resolved.
                Only continue if this is genuinely a different product.
              </Text>
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={() => setDuplicateConfirm(null)}>
                Cancel
              </Button>
              <Button colorScheme="orange" onClick={confirmCreateAnyway} ml={3}>
                Create anyway
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};

// ─── Small shared bits ────────────────────────────────────────────────────────

const EmptyNote = ({ text }) => (
  <Text fontSize="sm" color="gray.500" p={4}>
    {text}
  </Text>
);

const SuggestionList = ({ items }) => {
  if (!items || items.length === 0) {
    return (
      <Text fontSize="xs" color="gray.400">
        none
      </Text>
    );
  }
  return (
    <Wrap spacing={1}>
      {items.map((s, idx) => (
        <WrapItem key={idx}>
          <Badge variant="subtle" colorScheme="purple" fontSize="0.65rem">
            {s}
          </Badge>
        </WrapItem>
      ))}
    </Wrap>
  );
};

// ─── Applied (post-confirm) view ──────────────────────────────────────────────

const AppliedView = ({ applied, onStartOver }) => {
  const counts = applied.counts || {};
  const changes = applied.changes || [];
  const warnings = applied.warnings || [];

  return (
    <VStack align="stretch" spacing={6}>
      <Alert status="success" borderRadius="md">
        <AlertIcon />
        <Box>
          <AlertTitle>Import applied</AlertTitle>
          <AlertDescription>
            Run <b>{applied.runId}</b> completed. {changes.length} colour change
            {changes.length === 1 ? "" : "s"} were written to the catalog.
          </AlertDescription>
        </Box>
      </Alert>

      {applied.sweepSkipped && (
        <Alert status="warning" borderRadius="md">
          <AlertIcon />
          <Box>
            <AlertTitle>Out-of-stock sweep skipped</AlertTitle>
            <AlertDescription>
              The file contained rows that could not be parsed, so the out-of-stock sweep was
              refused for this run. No colours were cleared to zero for being absent from the
              file — only the changes listed below were written.
            </AlertDescription>
          </Box>
        </Alert>
      )}

      <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
        <SummaryStat label="Rows parsed" value={counts.rows ?? 0} />
        <SummaryStat label="Colours changed" value={changes.length} colorScheme="blue" />
        <SummaryStat
          label="Colours swept to zero"
          value={counts.swept ?? 0}
          colorScheme={counts.swept ? "red" : "gray"}
        />
        <SummaryStat label="Warnings" value={warnings.length} colorScheme="yellow" />
      </SimpleGrid>

      <ReportSection title="Changes written" count={changes.length} accentColor="blue">
        {changes.length === 0 ? (
          <EmptyNote text="No colour-level changes were written." />
        ) : (
          <TableContainer>
            <Table variant="simple" size="sm">
              <Thead position="sticky" top={0} bg="white">
                <Tr>
                  <Th>Article</Th>
                  <Th>Colour</Th>
                  <Th isNumeric>Before Qty</Th>
                  <Th isNumeric>After Qty</Th>
                  <Th>In-stock</Th>
                  <Th>Reason</Th>
                </Tr>
              </Thead>
              <Tbody>
                {changes.map((c) => {
                  const transition = stockTransition(c.before, c.after);
                  const reason = reasonBadge(c.reason);
                  return (
                    <Tr key={`${c.productId}-${c.color}`}>
                      <Td>{c.article}</Td>
                      <Td>{c.color}</Td>
                      <Td isNumeric>{c.before?.qty ?? 0}</Td>
                      <Td isNumeric fontWeight="600">
                        {c.after?.qty ?? 0}
                      </Td>
                      <Td>
                        <Badge colorScheme={transition.colorScheme}>{transition.label}</Badge>
                      </Td>
                      <Td>
                        <Badge colorScheme={reason.colorScheme}>{reason.label}</Badge>
                      </Td>
                    </Tr>
                  );
                })}
              </Tbody>
            </Table>
          </TableContainer>
        )}
      </ReportSection>

      <HStack justify="flex-end">
        <Button colorScheme="blue" onClick={onStartOver}>
          Start New Import
        </Button>
      </HStack>
    </VStack>
  );
};

export default StockImport;
