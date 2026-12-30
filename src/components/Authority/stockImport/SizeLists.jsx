import {
  Badge,
  Button,
  Flex,
  Table,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react";
import { ReportSection } from "./parts";

const ListTable = ({ headings, children }) => (
  <TableContainer>
    <Table size="sm">
      <Thead position="sticky" top={0} bg="white" zIndex={1}>
        <Tr>
          {headings.map((heading) => (
            <Th key={heading}>{heading}</Th>
          ))}
        </Tr>
      </Thead>
      <Tbody>{children}</Tbody>
    </Table>
  </TableContainer>
);

/** One entry per key, collecting the items that share it. */
const groupBy = (items, keyOf) => {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.entries()];
};

const listColors = (items) =>
  items.map((item) => `${item.colorCode} (${item.qty})`).join(", ");

export const CloseSizes = ({ items, onSave, isBusy }) => {
  if (items.length === 0) return null;
  const groups = groupBy(items, (item) => `${item.productId}|${item.fileSize}`);
  const toChoice = ([, [item]]) => ({
    kind: "closeSize",
    productId: item.productId,
    size: item.fileSize,
    value: true,
  });
  return (
    <ReportSection
      title="Close sizes"
      count={items.length}
      accentColor="orange"
      description="The file's size is slightly different from the product's. Nothing changes until you confirm they are the same product."
    >
      <Flex justify="flex-end" p={2}>
        <Button
          size="xs"
          colorScheme="orange"
          isDisabled={isBusy}
          onClick={() => onSave(groups.map(toChoice))}
        >
          Confirm all
        </Button>
      </Flex>
      <ListTable headings={["Article", "Size in file", "Size in shop", "Colours", "Action"]}>
        {groups.map((group) => {
          const [key, rows] = group;
          return (
            <Tr key={key}>
              <Td>{rows[0].article}</Td>
              <Td>{rows[0].fileSize}</Td>
              <Td>{rows[0].productSizes.join(", ")}</Td>
              <Td whiteSpace="normal">{listColors(rows)}</Td>
              <Td>
                <Button
                  size="xs"
                  colorScheme="orange"
                  variant="outline"
                  isDisabled={isBusy}
                  onClick={() => onSave([toChoice(group)])}
                >
                  Confirm
                </Button>
              </Td>
            </Tr>
          );
        })}
      </ListTable>
    </ReportSection>
  );
};

export const SizeNotInShop = ({ items, onCreate, resolvedKeys }) => {
  if (items.length === 0) return null;
  const groups = groupBy(items, (item) =>
    ["size", item.brandGroup ?? "", item.article, item.size].join(":")
  );
  return (
    <ReportSection
      title="Size not in shop"
      count={items.length}
      accentColor="gray"
      description="Your shop has the article but not this size, so this stock is not added to any product."
    >
      <ListTable headings={["Article", "Size in file", "Sizes in shop", "Colours", "Action"]}>
        {groups.map(([key, rows]) => (
          <Tr key={key}>
            <Td>{rows[0].article}</Td>
            <Td>{rows[0].size}</Td>
            <Td>{rows[0].shopSizes.join(", ")}</Td>
            <Td whiteSpace="normal">{listColors(rows)}</Td>
            <Td>
              {resolvedKeys.has(key) ? (
                <Badge colorScheme="green" fontSize="0.65rem">
                  created — re-run to confirm
                </Badge>
              ) : (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    onCreate({
                      key,
                      article: rows[0].article,
                      size: rows[0].size,
                      brandGroup: rows[0].brandGroup,
                      colors: [...new Set(rows.map((row) => row.colorCode))],
                    })
                  }
                >
                  Create product
                </Button>
              )}
            </Td>
          </Tr>
        ))}
      </ListTable>
    </ReportSection>
  );
};

const removedSizes = ({ before, after }) => {
  const kept = new Set(after.sizes.map((entry) => entry.size));
  return before.sizes
    .filter((entry) => !kept.has(entry.size))
    .map((entry) => `${entry.size} (${entry.qty})`)
    .join(", ");
};

export const WrongSizeStock = ({ items }) => {
  if (items.length === 0) return null;
  return (
    <ReportSection
      title="Wrong-size stock to remove"
      count={items.length}
      accentColor="purple"
      description="Earlier imports put these sizes on a product of a different size. Applying removes them and keeps the right sizes."
    >
      <ListTable headings={["Article", "Colour", "Sizes removed", "Before", "After"]}>
        {items.map((item) => (
          <Tr key={`${item.productId}-${item.color}`}>
            <Td>{item.article}</Td>
            <Td>{item.color}</Td>
            <Td>{removedSizes(item)}</Td>
            <Td>{item.before.qty}</Td>
            <Td fontWeight="600">{item.after.qty}</Td>
          </Tr>
        ))}
      </ListTable>
    </ReportSection>
  );
};
