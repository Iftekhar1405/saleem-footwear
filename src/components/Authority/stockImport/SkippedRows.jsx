import { Box, Button, Text, VStack } from "@chakra-ui/react";
import { EmptyNote, ReportSection } from "./parts";

const CAUSES = [
  ["no-size", "No size found"],
  ["no-article", "No article number found"],
  ["no-color", "No colour found"],
  ["bad-quantity", "Quantity missing or unreadable"],
];

const SkippedRows = ({ rows, onChangeMatching }) => (
  <ReportSection
    title="Skipped rows"
    count={rows.length}
    accentColor={rows.length > 0 ? "red" : "gray"}
    description={
      rows.length > 0
        ? "These rows change nothing. While any row is skipped, no missing colour is set to zero and no wrong-size stock is removed."
        : undefined
    }
  >
    {rows.length === 0 ? (
      <EmptyNote text="Every row in the file was read." />
    ) : (
      <VStack align="stretch" spacing={4} p={4}>
        {CAUSES.map(([cause, title]) => {
          const matching = rows.filter((row) => row.cause === cause);
          if (matching.length === 0) return null;
          return (
            <Box key={cause}>
              <Text fontSize="sm" fontWeight="600" mb={1}>
                {title} ({matching.length})
              </Text>
              {matching.map((row, index) => (
                <Text key={`${row.lineNo}-${index}`} fontSize="sm" color="gray.700">
                  Row {row.lineNo}: {row.description.trim() || "(blank)"}
                </Text>
              ))}
            </Box>
          );
        })}
        <Button size="sm" variant="outline" alignSelf="flex-start" onClick={onChangeMatching}>
          Change column matching
        </Button>
      </VStack>
    )}
  </ReportSection>
);

export default SkippedRows;
