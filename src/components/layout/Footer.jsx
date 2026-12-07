import {
  Box,
  Container,
  Divider,
  Flex,
  Link,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import packageInfo from "../../../package.json";
import IradCredit from "./IradCredit";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { to: "/products", label: "All products" },
      { to: "/products?stock=in", label: "In stock" },
      { to: "/explore", label: "Categories" },
      { to: "/catalog", label: "Catalogue (PDF)" },
    ],
  },
  {
    title: "Account",
    links: [
      { to: "/orders", label: "My orders" },
      { to: "/cart", label: "Cart" },
      { to: "/profile", label: "Profile" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/contact-us", label: "Contact us" },
      { to: "/terms-and-conditions", label: "Terms & conditions" },
      { to: "/privacy-policy", label: "Privacy policy" },
    ],
  },
];

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <Box as="footer" bg="#0c0c0e" color="whiteAlpha.800" mt="auto" borderTop="1px solid" borderColor="whiteAlpha.100">
      <Container maxW="7xl" pt={{ base: 10, md: 14 }} pb={8}>
        <Flex direction={{ base: "column", md: "row" }} gap={{ base: 10, md: 16 }} justify="space-between">
          <Box maxW="320px">
            <Text fontSize="xl" fontWeight="800" color="white" letterSpacing="0.18em">
              SALIM <Text as="span" color="#FF6B6B">FOOTWEAR</Text>
            </Text>
            <Text mt={3} fontSize="sm" color="whiteAlpha.600" lineHeight="1.7">
              Wholesale footwear for dealers, from our store in Ambikapur, Chhattisgarh.
            </Text>
          </Box>

          <SimpleGrid columns={{ base: 2, sm: 3 }} spacing={{ base: 8, md: 14 }}>
            {COLUMNS.map((col) => (
              <Stack key={col.title} spacing={2.5}>
                <Text fontSize="xs" fontWeight="700" color="white" textTransform="uppercase" letterSpacing="0.12em" mb={1}>
                  {col.title}
                </Text>
                {col.links.map((l) => (
                  <Link
                    key={l.to}
                    as={RouterLink}
                    to={l.to}
                    fontSize="sm"
                    color="whiteAlpha.700"
                    _hover={{ color: "#FF6B6B", textDecoration: "none" }}
                  >
                    {l.label}
                  </Link>
                ))}
              </Stack>
            ))}
          </SimpleGrid>
        </Flex>

        <Divider my={8} borderColor="whiteAlpha.100" />

        <Flex direction={{ base: "column", md: "row" }} align="center" justify="space-between" gap={5}>
          <Text fontSize="xs" color="whiteAlpha.500">
            © {year} Salim Footwear. All rights reserved.
          </Text>
          <IradCredit />
          <Text fontSize="xs" color="whiteAlpha.400" fontFamily="mono">
            v{packageInfo.version}
          </Text>
        </Flex>
      </Container>
    </Box>
  );
};

export default Footer;
