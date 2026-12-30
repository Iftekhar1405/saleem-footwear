import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  Box,
  VStack,
  HStack,
  Text,
  Heading,
  Button,
  Grid,
  GridItem,
  useToast,
  useDisclosure,
  Badge,
  Input,
  InputGroup,
  InputLeftElement,
  Flex,
  Divider,
  AlertDialog,
  AlertDialogOverlay,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogBody,
  AlertDialogFooter,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { Trash2, UserX, UserCheck, Search, Phone, MapPin, KeyRound } from "lucide-react";
import { URL } from "../../context/url";
import { ConfirmDialog } from "../common";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { delayChildren: 0.1, staggerChildren: 0.07 },
  },
};

const itemVariants = {
  hidden: { y: 16, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.35 } },
};

function AllCustomers() {
  const [customers, setCustomers] = useState([]);
  const [originalCustomers, setOriginalCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [pinResetTarget, setPinResetTarget] = useState(null);
  const [isResettingPin, setIsResettingPin] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = useRef();

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${URL}/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCustomers(response.data.users);
        setOriginalCustomers(response.data.users);
      } catch {
        toast({
          title: "Error",
          description: "Failed to fetch customers",
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      }
    };

    fetchCustomers();
  }, [toast]);

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchTerm(value);

    if (!value) {
      setCustomers(originalCustomers);
      return;
    }

    const filtered = originalCustomers.filter((c) =>
      c.phone?.toLowerCase().includes(value.toLowerCase())
    );
    setCustomers(filtered);
  };

  const handleBlockCustomer = async (customerId, isBlocked) => {
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `${URL}/customers/${customerId}/block`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = customers.map((c) =>
        c._id === customerId ? { ...c, isBlocked: !isBlocked } : c
      );
      setCustomers(updated);
      setOriginalCustomers(updated);
      toast({
        title: isBlocked ? "Customer Unblocked" : "Customer Blocked",
        status: "success",
        duration: 2000,
        isClosable: true,
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to update customer status",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleDeleteCustomer = async (customerId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${URL}/users/${customerId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCustomers((prev) => prev.filter((c) => c._id !== customerId));
      setOriginalCustomers((prev) => prev.filter((c) => c._id !== customerId));
      toast({
        title: "Dealer Deleted",
        status: "success",
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to delete dealer",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const runPendingAction = async () => {
    if (!pendingAction) return;
    setActionLoading(true);
    try {
      if (pendingAction.kind === "delete") {
        await handleDeleteCustomer(pendingAction.customer._id);
      } else if (pendingAction.kind === "block") {
        await handleBlockCustomer(
          pendingAction.customer._id,
          pendingAction.customer.isBlocked
        );
      }
    } finally {
      setActionLoading(false);
      setPendingAction(null);
    }
  };

  const handleOpenResetPin = (customer) => {
    setPinResetTarget(customer);
    onOpen();
  };

  const handleCloseResetPin = () => {
    onClose();
    setPinResetTarget(null);
  };

  const handleResetPin = async () => {
    if (!pinResetTarget) return;
    setIsResettingPin(true);
    try {
      const token = localStorage.getItem("token");
      await axios.patch(
        `${URL}/users/${pinResetTarget._id}/reset-pin`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast({
        title: "PIN reset to 966900",
        status: "success",
        duration: 2500,
        isClosable: true,
      });
      handleCloseResetPin();
    } catch (error) {
      toast({
        title: "Error",
        description: error.response?.data?.msg || "Failed to reset PIN",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsResettingPin(false);
    }
  };

  return (
    <Box p={{ base: 4, md: 8 }} bg="gray.50" minH="100vh">
      <VStack spacing={6} align="stretch">
        <Box>
          <Heading size="lg" color="gray.800">
            Customer Management
          </Heading>
          <Text color="gray.500" mt={1} fontSize="sm">
            {customers.length} registered dealer{customers.length !== 1 ? "s" : ""}
          </Text>
        </Box>

        <InputGroup maxW="420px">
          <InputLeftElement pointerEvents="none" color="gray.400">
            <Search size={16} />
          </InputLeftElement>
          <Input
            placeholder="Search by phone number"
            value={searchTerm}
            onChange={handleSearch}
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            _focus={{ borderColor: "blue.400", boxShadow: "0 0 0 1px var(--chakra-colors-blue-400)" }}
          />
        </InputGroup>

        {customers.length === 0 ? (
          <Box
            bg="white"
            border="1px solid"
            borderColor="gray.100"
            borderRadius="xl"
            p={10}
            textAlign="center"
          >
            <Text color="gray.400" fontSize="sm">
              {searchTerm ? "No customers match your search." : "No customers yet."}
            </Text>
          </Box>
        ) : (
          <Grid
            as={motion.div}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            templateColumns={{ base: "1fr", md: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }}
            gap={5}
          >
            {customers.map((customer) => (
              <GridItem as={motion.div} variants={itemVariants} key={customer._id}>
                <Box
                  bg="white"
                  border="1px solid"
                  borderColor="gray.100"
                  borderRadius="16px"
                  p={5}
                  boxShadow="0 1px 4px rgba(0,0,0,0.04)"
                  transition="box-shadow 0.2s"
                  _hover={{ boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }}
                  h="100%"
                >
                  <VStack align="stretch" spacing={3}>
                    <HStack justify="space-between" align="flex-start">
                      <Box>
                        <Heading size="sm" color="gray.800" lineHeight="1.3">
                          {customer.name}
                        </Heading>
                        {customer.shopName && (
                          <Text fontSize="xs" color="gray.500" mt={0.5}>
                            {customer.shopName}
                          </Text>
                        )}
                      </Box>
                      {customer.isBlocked && (
                        <Badge colorScheme="red" fontSize="10px">Blocked</Badge>
                      )}
                    </HStack>

                    <Divider borderColor="gray.100" />

                    <VStack align="stretch" spacing={1.5}>
                      <HStack spacing={2} color="gray.500">
                        <Phone size={13} />
                        <Text fontSize="sm">{customer.phone}</Text>
                      </HStack>
                      {customer.address && (
                        <HStack spacing={2} color="gray.500" align="flex-start">
                          <MapPin size={13} style={{ marginTop: 3, flexShrink: 0 }} />
                          <Text fontSize="sm" noOfLines={1}>{customer.address}</Text>
                        </HStack>
                      )}
                    </VStack>

                    <Flex justify="flex-end" gap={1} pt={1}>
                      <Button
                        variant="ghost"
                        size="sm"
                        colorScheme="purple"
                        onClick={() => handleOpenResetPin(customer)}
                        px={2}
                        title="Reset PIN"
                      >
                        <KeyRound size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        disabled
                        size="sm"
                        colorScheme={customer.isBlocked ? "green" : "orange"}
                        onClick={() => setPendingAction({ kind: "block", customer })}
                        px={2}
                        title={customer.isBlocked ? "Unblock dealer" : "Block dealer"}
                      >
                        {customer.isBlocked ? <UserCheck size={16} /> : <UserX size={16} />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        colorScheme="red"
                        onClick={() => setPendingAction({ kind: "delete", customer })}
                        px={2}
                        title="Delete dealer"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </Flex>
                  </VStack>
                </Box>
              </GridItem>
            ))}
          </Grid>
        )}
      </VStack>

      <ConfirmDialog
        isOpen={!!pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={runPendingAction}
        isLoading={actionLoading}
        title={
          pendingAction?.kind === "delete"
            ? "Delete dealer"
            : pendingAction?.customer?.isBlocked
              ? "Unblock dealer"
              : "Block dealer"
        }
        confirmLabel={
          pendingAction?.kind === "delete"
            ? "Delete"
            : pendingAction?.customer?.isBlocked
              ? "Unblock"
              : "Block"
        }
        confirmColorScheme={
          pendingAction?.kind === "delete"
            ? "red"
            : pendingAction?.customer?.isBlocked
              ? "green"
              : "orange"
        }
        body={
          pendingAction?.kind === "delete"
            ? `Permanently delete ${pendingAction?.customer?.name || "this dealer"}? They will lose access and their cart will be cleared. Past orders are kept in order history. This cannot be undone.`
            : pendingAction?.customer?.isBlocked
              ? `Unblock ${pendingAction?.customer?.name || "this dealer"}? They will be able to log in and order again.`
              : `Block ${pendingAction?.customer?.name || "this dealer"}? They will not be able to log in until unblocked.`
        }
      />

      <AlertDialog
        isOpen={isOpen}
        leastDestructiveRef={cancelRef}
        onClose={handleCloseResetPin}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Reset PIN
            </AlertDialogHeader>

            <AlertDialogBody>
              Reset this dealer&apos;s PIN to 966900?
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={handleCloseResetPin}>
                Cancel
              </Button>
              <Button
                colorScheme="purple"
                onClick={handleResetPin}
                isLoading={isResettingPin}
                ml={3}
              >
                Reset PIN
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}

export default AllCustomers;
