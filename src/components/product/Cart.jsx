/**
 * Cart page. Quantities are in sets (1 set = "Pair of 6"); every price shown
 * comes from the backend cart (line price = per-pair price x 6 x sets), so the
 * website, the app and placed orders always agree.
 */
import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  IconButton,
  Image,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Spinner,
  Text,
  VStack,
  useDisclosure,
  useToast,
} from "@chakra-ui/react";
import { AddIcon, DeleteIcon, MinusIcon } from "@chakra-ui/icons";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { URL } from "../../context/url";
import { SET_LABEL, formatINR, formatSets, pairsForSets, setPrice } from "../../constants/pricing";

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

const Cart = () => {
  const [cart, setCart] = useState(null); // backend cart document
  const [busyId, setBusyId] = useState(null);
  const [placing, setPlacing] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const toast = useToast();
  const navigate = useNavigate();

  const applyCart = (data) => {
    setCart(data || { items: [], totalPrice: 0, totalItems: 0 });
    window.dispatchEvent(new Event("cart-updated"));
  };

  const fetchCart = useCallback(async () => {
    try {
      const { data } = await axios.get(`${URL}/cart`, { headers: authHeaders() });
      setCart(data.data);
    } catch {
      setCart({ items: [], totalPrice: 0, totalItems: 0 });
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const setQuantity = async (itemId, sets) => {
    if (sets < 1) return;
    setBusyId(itemId);
    try {
      const { data } = await axios.patch(`${URL}/cart/${itemId}`, { quantity: sets }, { headers: authHeaders() });
      applyCart(data.data);
    } catch {
      toast({ title: "Couldn't update quantity", status: "error", duration: 3000 });
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (itemId) => {
    setBusyId(itemId);
    try {
      const { data } = await axios.delete(`${URL}/cart/${itemId}`, { headers: authHeaders() });
      applyCart(data.data);
    } catch {
      toast({ title: "Couldn't remove item", status: "error", duration: 3000 });
    } finally {
      setBusyId(null);
    }
  };

  const whatsappMessage = (order) => {
    const orderId = order?._id ?? "";
    const adminUrl = orderId
      ? `https://salimfootwear.com/pending-orders?orderId=${encodeURIComponent(orderId)}`
      : "https://salimfootwear.com/pending-orders";
    const items = (order?.items?.length ? order.items : cart.items)
      .map((item, i) => {
        const p = item.productId || {};
        const sizes = (item.itemSet || []).map((s) => `    - Size: ${s.size}`).join("\n");
        return `Item ${i + 1}:
  • Brand: ${p.brand ?? "N/A"}
  • Article: ${p.article ?? "N/A"}
  • Color: ${item.color}
  • Quantity: ${formatSets(item.quantity)}${sizes ? `\n  • Sizes:\n${sizes}` : ""}`;
      })
      .join("\n\n");
    const totalSets = order?.totalItems ?? cart.totalItems;

    return encodeURIComponent(`🛒 *New Order Placed!*

📦 *Items:*
${items}

💰 *Order total:* ${formatINR(order?.totalPrice ?? cart.totalPrice)}
📊 *Total:* ${formatSets(totalSets)}

🆔 *Order ID:* \`${orderId}\`

🔗 *Admin order:* ${adminUrl}

Please proceed to process the order. ✅`);
  };

  const confirmOrder = async () => {
    onClose();
    setPlacing(true);
    try {
      const { data } = await axios.post(`${URL}/order`, {}, { headers: authHeaders() });
      const order = data.data;
      toast({
        title: "Order placed",
        description: `Your order of ${formatINR(order?.totalPrice)} has been placed.`,
        status: "success",
        duration: 5000,
        isClosable: true,
      });
      window.open(`https://wa.me/917024191093?text=${whatsappMessage(order)}`, "_blank");
      applyCart({ items: [], totalPrice: 0, totalItems: 0 });
      navigate("/order-summary", { state: { order } });
    } catch {
      toast({ title: "Order failed", description: "Please try again.", status: "error", duration: 5000, isClosable: true });
    } finally {
      setPlacing(false);
    }
  };

  if (!cart) {
    return (
      <Flex justify="center" align="center" minH="50vh">
        <Spinner color="red.500" />
      </Flex>
    );
  }

  const items = cart.items || [];

  return (
    <Box bg="gray.50" minH="calc(100vh - 70px)">
      <Container maxW="5xl" py={{ base: 6, md: 10 }}>
        <Heading size="lg" color="gray.800" mb={1}>Your cart</Heading>
        <Text color="gray.500" fontSize="sm" mb={6}>
          You order in sets — 1 set = {SET_LABEL} (6 pairs). Prices are per pair.
        </Text>

        {items.length === 0 ? (
          <Flex direction="column" align="center" bg="white" borderRadius="16px" py={16} gap={3} border="1px solid" borderColor="gray.100">
            <Text color="gray.500">Your cart is empty.</Text>
            <Button as={Link} to="/products" colorScheme="red" borderRadius="full">Browse products</Button>
          </Flex>
        ) : (
          <Flex gap={6} direction={{ base: "column", lg: "row" }} align="flex-start">
            <VStack flex="1" spacing={4} align="stretch" w="100%">
              {items.map((item) => {
                const p = item.productId || {};
                const busy = busyId === item._id;
                return (
                  <Flex key={item._id} bg="white" p={4} borderRadius="16px" border="1px solid" borderColor="gray.100" gap={4} align="center" opacity={busy ? 0.6 : 1}>
                    <Image src={p.images?.[0]} alt={`${p.brand ?? ""} ${p.article ?? ""}`} boxSize={{ base: "72px", md: "96px" }} objectFit="contain" bg="gray.50" borderRadius="12px" />
                    <Box flex="1" minW={0}>
                      <Text fontSize="xs" color="gray.500" textTransform="uppercase">{p.brand}</Text>
                      <Text fontWeight="700" color="gray.800" noOfLines={1}>{p.article}</Text>
                      <HStack spacing={2} mt={1} flexWrap="wrap">
                        <Badge borderRadius="full" colorScheme="gray">{item.color}</Badge>
                        {item.itemSet?.[0]?.size && <Badge borderRadius="full" colorScheme="purple">Size {item.itemSet[0].size}</Badge>}
                      </HStack>
                      <Text fontSize="sm" color="gray.500" mt={1}>
                        {formatINR(p.price)} / pair · {formatINR(setPrice(p.price))} / set
                      </Text>
                    </Box>
                    <VStack spacing={2} align="flex-end">
                      <Text fontWeight="800" color="gray.900">{formatINR(item.price)}</Text>
                      <HStack spacing={1}>
                        <IconButton size="xs" icon={<MinusIcon />} aria-label="One set less" onClick={() => setQuantity(item._id, item.quantity - 1)} isDisabled={busy || item.quantity <= 1} />
                        <Text minW="28px" textAlign="center" fontWeight="700">{item.quantity}</Text>
                        <IconButton size="xs" icon={<AddIcon />} aria-label="One set more" onClick={() => setQuantity(item._id, item.quantity + 1)} isDisabled={busy} />
                      </HStack>
                      <Text fontSize="xs" color="gray.500">{item.quantity} × {SET_LABEL} = {pairsForSets(item.quantity)} pairs</Text>
                      <Button size="xs" variant="ghost" colorScheme="red" leftIcon={<DeleteIcon />} onClick={() => removeItem(item._id)} isDisabled={busy}>
                        Remove
                      </Button>
                    </VStack>
                  </Flex>
                );
              })}
            </VStack>

            <Box w={{ base: "100%", lg: "320px" }} bg="white" p={5} borderRadius="16px" border="1px solid" borderColor="gray.100" position={{ lg: "sticky" }} top={{ lg: "90px" }}>
              <Text fontWeight="700" mb={3}>Order summary</Text>
              <Flex justify="space-between" fontSize="sm" color="gray.600" mb={1}>
                <Text>Sets</Text>
                <Text>{cart.totalItems} × {SET_LABEL}</Text>
              </Flex>
              <Flex justify="space-between" fontSize="sm" color="gray.600" mb={3}>
                <Text>Total pairs</Text>
                <Text>{pairsForSets(cart.totalItems)}</Text>
              </Flex>
              <Flex justify="space-between" fontWeight="800" fontSize="lg" borderTop="1px solid" borderColor="gray.100" pt={3}>
                <Text>Total</Text>
                <Text>{formatINR(cart.totalPrice)}</Text>
              </Flex>
              <Button mt={5} w="100%" colorScheme="red" borderRadius="full" onClick={onOpen} isLoading={placing}>
                Place order
              </Button>
            </Box>
          </Flex>
        )}

        <Modal isOpen={isOpen} onClose={onClose} isCentered>
          <ModalOverlay />
          <ModalContent mx={4} borderRadius="16px">
            <ModalHeader>Confirm order</ModalHeader>
            <ModalBody>
              <Text>
                Place an order for {formatSets(cart.totalItems)} worth <b>{formatINR(cart.totalPrice)}</b>?
              </Text>
            </ModalBody>
            <ModalFooter gap={2}>
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button colorScheme="red" onClick={confirmOrder}>Confirm</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Container>
    </Box>
  );
};

export default Cart;
