/**
 * Catalogue page (/catalog) — the product catalogue PDF with a download option.
 */
import { Box, Button, Container, Flex, Heading, HStack, Text } from "@chakra-ui/react";
import { DownloadIcon, ExternalLinkIcon } from "@chakra-ui/icons";
import PDF from "../components/db/pdf.pdf";

function PDFViewer() {
  return (
    <Box bg="gray.50" minH="calc(100vh - 70px)">
      <Container maxW="7xl" py={{ base: 5, md: 8 }}>
        <Flex justify="space-between" align={{ base: "flex-start", md: "center" }} direction={{ base: "column", md: "row" }} gap={3} mb={4}>
          <Box>
            <Text fontSize="xs" fontWeight="700" color="red.500" letterSpacing="0.14em" textTransform="uppercase">
              Catalogue
            </Text>
            <Heading as="h1" size="lg" color="gray.800">Product catalogue</Heading>
          </Box>
          <HStack spacing={2}>
            <Button as="a" href={PDF} target="_blank" rel="noopener noreferrer" size="sm" variant="outline" leftIcon={<ExternalLinkIcon />} borderRadius="full" bg="white">
              Open in new tab
            </Button>
            <Button as="a" href={PDF} download="Salim-Footwear-Catalogue.pdf" size="sm" colorScheme="red" leftIcon={<DownloadIcon />} borderRadius="full">
              Download PDF
            </Button>
          </HStack>
        </Flex>
        <Box
          as="iframe"
          src={PDF}
          title="Salim Footwear product catalogue"
          w="100%"
          h={{ base: "70vh", md: "calc(100vh - 220px)" }}
          border="1px solid"
          borderColor="gray.200"
          borderRadius="14px"
          bg="white"
          boxShadow="0 4px 16px rgba(0,0,0,0.06)"
        />
      </Container>
    </Box>
  );
}

export default PDFViewer;
