import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Heading,
  Input,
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
import { URL } from "../../context/url";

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

const ReportSection = ({ title, count, children, accentColor }) => (
  <Box
    borderWidth="1px"
    borderColor={accentColor ? `${accentColor}.200` : "gray.200"}
    borderRadius="md"
    overflow="hidden"
  >
    <Flex
      bg={accentColor ? `${accentColor}.50` : "gray.50"}
      px={4}
      py={2}
      align="center"
      justify="space-between"
      borderBottomWidth="1px"
      borderColor={accentColor ? `${accentColor}.200` : "gray.200"}
    >
      <Heading size="sm" color={accentColor ? `${accentColor}.700` : "gray.700"}>
        {title}
      </Heading>
      <Badge colorScheme={accentColor || "gray"}>{count}</Badge>
    </Flex>
    <Box maxH="360px" overflowY="auto">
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

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setErrorText(null);
    // A newly chosen file invalidates any preview already on screen — the
    // apply button must stay gated to a preview that matches what it would submit.
    setPreview(null);
    setApplied(null);
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setApplied(null);
    setErrorText(null);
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
  const warnings = preview?.warnings || [];
  const unparseableRowCount = counts.unparseableRows ?? 0;
  // The apply endpoint refuses the whole out-of-stock sweep when the file
  // had any unparseable rows (it can't safely gate per-article). The
  // preview is what an admin is approving, so it must say so up front
  // rather than let them approve a sweep that will silently no-op.
  const sweepWillBeSkipped = unparseableRowCount > 0 && sweep.length > 0;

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
                <Text fontSize="sm" color="gray.600" mb={2}>
                  Report date: {preview.reportDate || "unknown"}
                  {preview.brandGroups?.length ? ` · Brands: ${preview.brandGroups.join(", ")}` : ""}
                </Text>
                <SimpleGrid columns={{ base: 2, md: 3, lg: 6 }} spacing={3}>
                  <SummaryStat label="Rows parsed" value={counts.rows ?? 0} />
                  <SummaryStat label="Products matched" value={counts.matched ?? 0} />
                  <SummaryStat label="Colours changing" value={changes.length} colorScheme="blue" />
                  <SummaryStat
                    label="Going out of stock"
                    value={sweep.length}
                    colorScheme={sweepWillBeSkipped ? "orange" : "red"}
                    note={sweepWillBeSkipped ? "Will be skipped" : undefined}
                  />
                  <SummaryStat label="Unmatched articles" value={unmatchedArticles.length} colorScheme="orange" />
                  <SummaryStat label="Unresolved colours" value={unresolvedColors.length} colorScheme="orange" />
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

              <ReportSection title="Changes" count={changes.length} accentColor="blue">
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

              <ReportSection
                title="Going out of stock"
                count={sweep.length}
                accentColor={sweepWillBeSkipped ? "orange" : "red"}
              >
                {sweepWillBeSkipped && (
                  <Alert status="warning" fontSize="sm">
                    <AlertIcon />
                    {unparseableRowCount} row{unparseableRowCount === 1 ? "" : "s"} in this file
                    could not be parsed, so this sweep will be skipped if you apply now — none of
                    the colours below will actually be cleared.
                  </Alert>
                )}
                {sweep.length === 0 ? (
                  <EmptyNote text="No colours are being swept out of stock." />
                ) : (
                  <TableContainer>
                    <Table variant="simple" size="sm">
                      <Thead position="sticky" top={0} bg="red.50">
                        <Tr>
                          <Th>Article</Th>
                          <Th>Colour</Th>
                          <Th isNumeric>Before Qty</Th>
                          <Th>After</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        {sweep.map((s) => (
                          <Tr key={`${s.productId}-${s.color}`} bg="red.50">
                            <Td>{s.article}</Td>
                            <Td>{s.color}</Td>
                            <Td isNumeric>{s.before?.qty ?? 0}</Td>
                            <Td>
                              <Badge colorScheme="red">Out of stock (qty 0)</Badge>
                            </Td>
                          </Tr>
                        ))}
                      </Tbody>
                    </Table>
                  </TableContainer>
                )}
              </ReportSection>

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
                        </Tr>
                      </Thead>
                      <Tbody>
                        {unmatchedArticles.map((u) => (
                          <Tr key={u.article}>
                            <Td>{u.article}</Td>
                            <Td fontSize="xs" color="gray.500">
                              {u.rows?.join(", ")}
                            </Td>
                            <Td>
                              <SuggestionList items={u.suggestions} />
                            </Td>
                          </Tr>
                        ))}
                      </Tbody>
                    </Table>
                  </TableContainer>
                )}
              </ReportSection>

              <ReportSection
                title="Unresolved colours"
                count={unresolvedColors.length}
                accentColor="orange"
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
                        </Tr>
                      </Thead>
                      <Tbody>
                        {unresolvedColors.map((u, idx) => (
                          <Tr key={`${u.productId}-${u.colorCode}-${idx}`}>
                            <Td>{u.article}</Td>
                            <Td>{u.colorCode}</Td>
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
                          </Tr>
                        ))}
                      </Tbody>
                    </Table>
                  </TableContainer>
                )}
              </ReportSection>

              <ReportSection title="Warnings" count={warnings.length} accentColor="yellow">
                {warnings.length === 0 ? (
                  <EmptyNote text="No warnings for this file." />
                ) : (
                  <VStack align="stretch" spacing={0} divider={<Divider />} p={3}>
                    {warnings.map((w, idx) => {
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
