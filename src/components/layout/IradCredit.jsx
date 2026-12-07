/** "Engineered by iRad Solutions" credit with the studio's logo. */
import { HStack, Image, Link, Text, VStack } from "@chakra-ui/react";
import iradLogo from "../images/irad-logo.png";

export default function IradCredit({ compact = false }) {
  return (
    <Link
      href="https://irad.solutions/"
      isExternal
      aria-label="Engineered by iRad Solutions (opens in a new tab)"
      _hover={{ textDecoration: "none", opacity: 1 }}
      opacity={0.9}
      transition="opacity 0.2s"
    >
      <HStack spacing={2.5}>
        <Image
          src={iradLogo}
          alt="iRad Solutions logo"
          boxSize={compact ? "28px" : "36px"}
          borderRadius="full"
          border="1px solid"
          borderColor="whiteAlpha.300"
        />
        <VStack spacing={0} align="flex-start" lineHeight="1.15">
          <Text fontSize="10px" color="whiteAlpha.600" letterSpacing="0.12em" textTransform="uppercase">
            Engineered by
          </Text>
          <Text fontSize={compact ? "sm" : "md"} fontWeight="700" color="white">
            iRad Solutions
          </Text>
        </VStack>
      </HStack>
    </Link>
  );
}
