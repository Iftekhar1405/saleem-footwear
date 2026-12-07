/** Numbered pagination: ‹ 1 … 4 5 [6] 7 8 … 20 › */
import { Button, Flex, IconButton, Text } from "@chakra-ui/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@chakra-ui/icons";

/** Page numbers to show, with "…" gaps. */
export function pageItems(current, total, siblings = 1) {
  const pages = new Set([1, total]);
  for (let p = current - siblings; p <= current + siblings; p++) {
    if (p >= 1 && p <= total) pages.add(p);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap-" + p);
    out.push(p);
  });
  return out;
}

export default function Pagination({ page, totalPages, onChange, total, pageSize }) {
  if (!totalPages || totalPages <= 1) return null;
  const go = (p) => {
    if (p < 1 || p > totalPages || p === page) return;
    onChange(p);
  };
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <Flex direction="column" align="center" gap={3} mt={10} as="nav" aria-label="Pagination">
      <Flex gap={1.5} align="center" wrap="wrap" justify="center">
        <IconButton
          size="sm"
          variant="outline"
          borderRadius="full"
          aria-label="Previous page"
          icon={<ChevronLeftIcon boxSize={5} />}
          onClick={() => go(page - 1)}
          isDisabled={page <= 1}
          bg="white"
        />
        {pageItems(page, totalPages, 1).map((p) =>
          typeof p === "string" ? (
            <Text key={p} px={1} color="gray.400" aria-hidden>
              …
            </Text>
          ) : (
            <Button
              key={p}
              size="sm"
              minW="36px"
              borderRadius="full"
              onClick={() => go(p)}
              aria-current={p === page ? "page" : undefined}
              bg={p === page ? "red.500" : "white"}
              color={p === page ? "white" : "gray.700"}
              border="1px solid"
              borderColor={p === page ? "red.500" : "gray.200"}
              _hover={{ bg: p === page ? "red.600" : "gray.50" }}
            >
              {p}
            </Button>
          )
        )}
        <IconButton
          size="sm"
          variant="outline"
          borderRadius="full"
          aria-label="Next page"
          icon={<ChevronRightIcon boxSize={5} />}
          onClick={() => go(page + 1)}
          isDisabled={page >= totalPages}
          bg="white"
        />
      </Flex>
      {total ? (
        <Text fontSize="xs" color="gray.500">
          Showing {from}–{to} of {total}
        </Text>
      ) : null}
    </Flex>
  );
}
