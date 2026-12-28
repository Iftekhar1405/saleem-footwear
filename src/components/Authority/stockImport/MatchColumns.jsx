import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Heading,
  Radio,
  RadioGroup,
  Select,
  SimpleGrid,
  Spinner,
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
} from "@chakra-ui/react";
import { useState } from "react";

const FIELDS = [
  ["article", "Article"],
  ["color", "Colour"],
  ["size", "Size"],
  ["qty", "Quantity"],
];

const isSet = (column) => column !== null && column !== undefined;

const MatchColumns = ({
  inspection,
  settings,
  onChange,
  remember,
  onRememberChange,
  onContinue,
  isUpdating,
  isBusy,
}) => {
  // Headings for brands the shop does not sell; their rows match nothing.
  const [notSold, setNotSold] = useState(() => new Set(inspection.notSold));

  const { sheets, headers, headerChoices, headings, shopBrands, sample } = inspection;
  const { columns } = settings;

  const setHeading = (heading, change) =>
    onChange({
      ...settings,
      headings: {
        ...settings.headings,
        [heading]: { ...settings.headings[heading], ...change },
      },
    });

  const toggleBrand = (heading, brand) => {
    const { brands } = settings.headings[heading];
    setHeading(heading, {
      brands: brands.includes(brand) ? brands.filter((b) => b !== brand) : [...brands, brand],
    });
  };

  const toggleNotSold = (heading) => {
    const next = new Set(notSold);
    if (next.has(heading)) next.delete(heading);
    else next.add(heading);
    setNotSold(next);
    if (next.has(heading)) setHeading(heading, { brands: [] });
  };

  const columnsReady = FIELDS.every(([field]) => isSet(columns[field]));
  const brandsReady =
    headings.length > 0 &&
    headings.every((h) => notSold.has(h) || settings.headings[h]?.brands.length > 0);
  const canContinue = columnsReady && brandsReady && !isUpdating && inspection.readCount > 0;

  return (
    <Box borderWidth="1px" borderColor="blue.200" borderRadius="md" overflow="hidden">
      <Box bg="blue.50" px={4} py={3}>
        <Heading size="sm" color="blue.800">
          Match columns
        </Heading>
        <Text fontSize="sm" color="blue.700">
          Check which column holds each detail. The sample below updates as you change it.
        </Text>
      </Box>

      <VStack align="stretch" spacing={5} p={4}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
          <FormControl>
            <FormLabel fontSize="sm">Sheet</FormLabel>
            <Select
              size="sm"
              value={settings.sheet}
              isDisabled={isBusy}
              onChange={(e) => onChange({ sheet: e.target.value })}
            >
              {sheets.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">Header row</FormLabel>
            <Select
              size="sm"
              value={settings.headerRow}
              isDisabled={isBusy}
              onChange={(e) =>
                onChange({ sheet: settings.sheet, headerRow: Number(e.target.value) })
              }
            >
              {headerChoices.map(({ index, text }) => (
                <option key={index} value={index}>
                  {index + 1}: {text.slice(0, 70)}
                </option>
              ))}
            </Select>
          </FormControl>
        </SimpleGrid>

        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={4}>
          {FIELDS.map(([field, label]) => (
            <FormControl key={field} isRequired isInvalid={!isSet(columns[field])}>
              <FormLabel fontSize="sm">{label}</FormLabel>
              <Select
                size="sm"
                placeholder="Choose a column"
                value={columns[field] ?? ""}
                isDisabled={isBusy}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    columns: {
                      ...columns,
                      [field]: e.target.value === "" ? null : Number(e.target.value),
                    },
                  })
                }
              >
                {headers.map((header, index) => (
                  <option key={index} value={index}>
                    {header || `Column ${index + 1}`}
                  </option>
                ))}
              </Select>
            </FormControl>
          ))}
        </SimpleGrid>

        {headings
          .filter((heading) => settings.headings[heading])
          .map((heading) => {
            const { brands, articleMode } = settings.headings[heading];
            const name = heading || "Whole file (no brand heading)";
            return (
              <Box key={heading} borderWidth="1px" borderRadius="md" p={3}>
                <Text fontWeight="600" mb={2}>
                  {name}
                </Text>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  <Box role="group" aria-label={`Shop brands for ${name}`}>
                    <Text fontSize="sm" mb={1}>
                      Which shop brand is this?
                    </Text>
                    <Wrap spacing={4}>
                      {shopBrands.map((brand) => (
                        <WrapItem key={brand}>
                          <Checkbox
                            isChecked={brands.includes(brand)}
                            isDisabled={isBusy || notSold.has(heading)}
                            onChange={() => toggleBrand(heading, brand)}
                          >
                            {brand}
                          </Checkbox>
                        </WrapItem>
                      ))}
                      <WrapItem>
                        <Checkbox
                          isChecked={notSold.has(heading)}
                          isDisabled={isBusy}
                          onChange={() => toggleNotSold(heading)}
                        >
                          Not in my shop
                        </Checkbox>
                      </WrapItem>
                    </Wrap>
                  </Box>
                  <Box>
                    <Text fontSize="sm" mb={1}>
                      How does your shop write these articles?
                    </Text>
                    <RadioGroup
                      value={articleMode}
                      isDisabled={isBusy}
                      onChange={(value) => setHeading(heading, { articleMode: value })}
                    >
                      <HStack spacing={5}>
                        <Radio value="number">Number only</Radio>
                        <Radio value="name-number">Name + number</Radio>
                      </HStack>
                    </RadioGroup>
                  </Box>
                </SimpleGrid>
              </Box>
            );
          })}

        <Box>
          <Flex align="center" gap={3} mb={2} wrap="wrap">
            <Text fontSize="sm" fontWeight="600" aria-live="polite">
              {inspection.readCount} of {inspection.rowCount} rows read · {inspection.matchedRows}{" "}
              have an article in your shop
            </Text>
            {isUpdating && <Spinner size="sm" />}
          </Flex>
          {sample.length > 0 && (
            <TableContainer borderWidth="1px" borderRadius="md" opacity={isUpdating ? 0.5 : 1}>
              <Table size="sm">
                <Thead bg="gray.50">
                  <Tr>
                    <Th>In the file</Th>
                    <Th>Article</Th>
                    <Th>Colour</Th>
                    <Th>Size</Th>
                    <Th isNumeric>Quantity</Th>
                    <Th>Shop</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {sample.map((row, index) => (
                    <Tr key={`${row.lineNo}-${index}`} bg={row.error ? "red.50" : undefined}>
                      <Td>{row.description}</Td>
                      {row.error ? (
                        <Td colSpan={5} color="red.700">
                          {row.error}
                        </Td>
                      ) : (
                        <>
                          <Td>{row.article}</Td>
                          <Td>{row.colorCode}</Td>
                          <Td>{row.size}</Td>
                          <Td isNumeric>{row.qty}</Td>
                          <Td>
                            <Badge colorScheme={row.inShop ? "green" : "gray"}>
                              {row.inShop ? "In shop" : "Not found"}
                            </Badge>
                          </Td>
                        </>
                      )}
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          )}
        </Box>

        <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
          <Checkbox
            isChecked={remember}
            isDisabled={isBusy}
            onChange={(e) => onRememberChange(e.target.checked)}
          >
            Remember for this heading
          </Checkbox>
          <HStack>
            {!canContinue && !isUpdating && (
              <Text fontSize="sm" color="gray.600">
                {!columnsReady
                  ? "Choose a column for every detail."
                  : inspection.readCount === 0
                    ? "No rows can be read with these columns."
                    : "Choose a shop brand."}
              </Text>
            )}
            <Button
              colorScheme="blue"
              onClick={onContinue}
              isDisabled={!canContinue}
              isLoading={isBusy}
              loadingText="Checking"
            >
              Continue
            </Button>
          </HStack>
        </Flex>
      </VStack>
    </Box>
  );
};

export default MatchColumns;
