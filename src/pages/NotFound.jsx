/** 404 / route-error page, shown inside the normal site layout. */
import { Link, useRouteError } from "react-router-dom";
import { Button, Flex, Heading, HStack, Text } from "@chakra-ui/react";

export default function NotFound() {
  const error = useRouteError();
  const isCrash = error && !(error.status === 404);

  return (
    <Flex direction="column" align="center" justify="center" textAlign="center" minH="60vh" px={6} py={16} gap={4}>
      <Text fontSize="6xl" fontWeight="900" color="red.400" lineHeight="1">
        {isCrash ? "Oops" : "404"}
      </Text>
      <Heading size="md" color="gray.800">
        {isCrash ? "Something went wrong on this page" : "We couldn’t find that page"}
      </Heading>
      <Text color="gray.500" maxW="420px">
        {isCrash
          ? "Please try again. If it keeps happening, contact us."
          : "The link may be old or mistyped. Try browsing our products instead."}
      </Text>
      <HStack spacing={3} pt={2}>
        <Button as={Link} to="/products" colorScheme="red" borderRadius="full">
          Browse products
        </Button>
        <Button as={Link} to="/" variant="outline" borderRadius="full">
          Go home
        </Button>
      </HStack>
    </Flex>
  );
}
