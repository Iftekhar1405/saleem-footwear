import { Badge, Box, Button, Checkbox, Text, VStack, Wrap, WrapItem } from "@chakra-ui/react";
import { useState } from "react";
import { ReportSection } from "./parts";

const NameChoice = ({ entry, group, onSave, isBusy }) => {
  const [picked, setPicked] = useState(group.productIds || []);
  const [notInShop, setNotInShop] = useState(group.productIds?.length === 0);
  const label = `${group.names.join(" / ")} ${entry.number}`.trim();

  const toggle = (id) => {
    setNotInShop(false);
    setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id]);
  };

  const save = () =>
    onSave(
      group.names.map((name) => ({
        kind: "name",
        brand: entry.brand,
        name,
        number: entry.number,
        value: notInShop ? [] : picked,
      }))
    );

  return (
    <Box borderWidth="1px" borderRadius="md" p={3} role="group" aria-label={label}>
      <Text fontSize="sm" fontWeight="600">
        {label}{" "}
        {group.productIds === null && <Badge colorScheme="orange">Not answered</Badge>}
      </Text>
      <Text fontSize="xs" color="gray.600" mb={2}>
        {group.rows.map((row) => `${row.colorCode} ${row.size} (${row.qty})`).join(", ")}
      </Text>
      <Wrap spacing={4} align="center">
        {entry.candidates.map((candidate) => (
          <WrapItem key={candidate.productId}>
            <Checkbox
              isChecked={picked.includes(candidate.productId)}
              isDisabled={isBusy}
              onChange={() => toggle(candidate.productId)}
            >
              {candidate.article}, size {candidate.sizes.join(", ")}
            </Checkbox>
          </WrapItem>
        ))}
        <WrapItem>
          <Checkbox
            isChecked={notInShop}
            isDisabled={isBusy}
            onChange={() => {
              setNotInShop(!notInShop);
              setPicked([]);
            }}
          >
            Not in shop
          </Checkbox>
        </WrapItem>
        <WrapItem>
          <Button
            size="xs"
            colorScheme="orange"
            onClick={save}
            isDisabled={isBusy || (!notInShop && picked.length === 0)}
          >
            Save
          </Button>
        </WrapItem>
      </Wrap>
    </Box>
  );
};

const SharedNumbers = ({ items, onSave, isBusy }) => {
  if (items.length === 0) return null;
  return (
    <ReportSection
      title="Same number, different names"
      count={items.length}
      accentColor="orange"
      description="Choose which shop product each name is, so their stock is not mixed."
    >
      <VStack align="stretch" spacing={3} p={3}>
        {items.flatMap((entry) =>
          entry.names.map((group) => (
            <NameChoice
              key={[entry.brand, entry.number, group.names[0], JSON.stringify(group.productIds)].join("|")}
              entry={entry}
              group={group}
              onSave={onSave}
              isBusy={isBusy}
            />
          ))
        )}
      </VStack>
    </ReportSection>
  );
};

export default SharedNumbers;
