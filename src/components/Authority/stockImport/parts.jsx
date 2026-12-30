import { Badge, Box, Flex, Heading, Stat, StatLabel, StatNumber, Text } from "@chakra-ui/react";

// ─── Summary stat tile ────────────────────────────────────────────────────────

export const SummaryStat = ({ label, value, colorScheme, note }) => (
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

export const ReportSection = ({ title, count, children, accentColor, description, maxH = "360px" }) => (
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

export const EmptyNote = ({ text }) => (
  <Text fontSize="sm" color="gray.500" p={4}>
    {text}
  </Text>
);
