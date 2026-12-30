import { Button, Flex, Text, VStack } from "@chakra-ui/react";
import { ReportSection } from "./parts";

const describe = (item) =>
  item.kind === "color"
    ? `${item.brand}: colour ${item.code} is ${item.value}`
    : `Article ${item.article || "?"}: size ${item.size} is the same product`;

const RememberedChoices = ({ items, onSave, isBusy }) => {
  if (items.length === 0) return null;
  return (
    <ReportSection
      title="Remembered matches used"
      count={items.length}
      description="Choices you made before that this file relied on."
    >
      <VStack align="stretch" spacing={2} p={3}>
        {items.map((item) => (
          <Flex key={describe(item) + (item.productId || "")} justify="space-between" align="center">
            <Text fontSize="sm">{describe(item)}</Text>
            <Button
              size="xs"
              variant="outline"
              isDisabled={isBusy}
              aria-label={`Undo: ${describe(item)}`}
              onClick={() => onSave([{ ...item, value: null }])}
            >
              Undo
            </Button>
          </Flex>
        ))}
      </VStack>
    </ReportSection>
  );
};

export default RememberedChoices;
