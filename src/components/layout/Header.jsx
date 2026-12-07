/**
 * Header — the site's single navigation bar (fixed, 70px tall; index.css
 * offsets page content by the same amount).
 *
 * Desktop: logo · primary links · cart · account menu.
 * Mobile:  logo · cart · menu drawer with the same links + account actions.
 */
import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerOverlay,
  Flex,
  HStack,
  IconButton,
  Image,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  Text,
  VStack,
  useDisclosure,
} from "@chakra-ui/react";
import { HamburgerIcon } from "@chakra-ui/icons";
import { FiShoppingCart, FiUser, FiLogOut, FiPackage, FiSettings, FiPlusSquare, FiUserPlus } from "react-icons/fi";
import { URL } from "../../context/url";
import logo from "../images/logo.png";
import IradCredit from "./IradCredit";

export const HEADER_HEIGHT = "70px";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/products", label: "Shop" },
  { to: "/explore", label: "Categories" },
  { to: "/catalog", label: "Catalogue" },
  { to: "/contact-us", label: "Contact" },
];

const ACCENT = "#FF6B6B";

function useCartCount(token) {
  const [count, setCount] = useState(0);
  const refresh = useCallback(async () => {
    if (!token) {
      setCount(0);
      return;
    }
    try {
      const { data } = await axios.get(`${URL}/cart`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCount(data?.data?.items?.length || 0);
    } catch {
      setCount(0);
    }
  }, [token]);

  useEffect(() => {
    refresh();
    window.addEventListener("cart-updated", refresh);
    return () => window.removeEventListener("cart-updated", refresh);
  }, [refresh]);

  return count;
}

function DesktopLink({ to, label, end }) {
  return (
    <NavLink to={to} end={end}>
      {({ isActive }) => (
        <Box
          as="span"
          position="relative"
          px={1}
          py={2}
          fontSize="sm"
          fontWeight="600"
          letterSpacing="0.08em"
          textTransform="uppercase"
          color={isActive ? "white" : "whiteAlpha.800"}
          transition="color 0.2s"
          _hover={{ color: "white" }}
          _after={{
            content: '""',
            position: "absolute",
            left: 0,
            bottom: "2px",
            height: "2px",
            width: isActive ? "100%" : "0%",
            bg: ACCENT,
            borderRadius: "full",
            transition: "width 0.25s ease",
          }}
          sx={{ "&:hover::after": { width: "100%" } }}
        >
          {label}
        </Box>
      )}
    </NavLink>
  );
}

function CartButton({ count }) {
  return (
    <Box position="relative">
      <IconButton
        as={Link}
        to="/cart"
        aria-label={count ? `Cart, ${count} items` : "Cart"}
        icon={<FiShoppingCart size={20} />}
        variant="ghost"
        color="white"
        borderRadius="full"
        _hover={{ bg: "whiteAlpha.200" }}
      />
      {count > 0 && (
        <Badge
          position="absolute"
          top="0"
          right="0"
          transform="translate(25%, -15%)"
          bg={ACCENT}
          color="white"
          borderRadius="full"
          minW="18px"
          h="18px"
          fontSize="10px"
          display="flex"
          alignItems="center"
          justifyContent="center"
          pointerEvents="none"
        >
          {count}
        </Badge>
      )}
    </Box>
  );
}

/** Account actions, shared by the desktop menu and the mobile drawer. */
function accountActions(role) {
  const items = [
    { to: "/profile", label: "My profile", icon: FiUser },
    { to: "/orders", label: "My orders", icon: FiPackage },
  ];
  if (role === "admin" || role === "employee") {
    items.push({ to: "/addproduct", label: "Add product", icon: FiPlusSquare });
  }
  if (role === "admin") {
    items.push({ to: "/admin-dashboard", label: "Admin dashboard", icon: FiSettings });
    items.push({ to: "/register", label: "Register customer", icon: FiUserPlus });
  }
  return items;
}

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const drawer = useDisclosure();
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  const cartCount = useCartCount(token);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the drawer whenever the route changes.
  useEffect(() => {
    drawer.onClose();
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const logout = () => {
    if (!window.confirm("Are you sure you want to log out?")) return;
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    window.dispatchEvent(new Event("cart-updated"));
    navigate("/");
  };

  const actions = accountActions(role);

  return (
    <>
      <Box
        as="header"
        position="fixed"
        top={0}
        left={0}
        right={0}
        h={HEADER_HEIGHT}
        zIndex={1000}
        color="white"
        bg={scrolled ? "rgba(12, 12, 14, 0.92)" : "rgba(12, 12, 14, 0.98)"}
        backdropFilter="saturate(160%) blur(12px)"
        borderBottom="1px solid"
        borderColor="whiteAlpha.100"
        boxShadow={scrolled ? "0 6px 24px rgba(0,0,0,0.35)" : "none"}
        transition="box-shadow 0.25s ease, background 0.25s ease"
      >
        <Flex h="100%" maxW="1280px" mx="auto" px={{ base: 4, md: 6 }} align="center" gap={6}>
          {/* Logo */}
          <Link to="/" aria-label="Salim Footwear home">
            <HStack spacing={3}>
              <Image src={logo} alt="" h={{ base: "34px", md: "40px" }} filter="drop-shadow(0 2px 6px rgba(255,107,107,0.35))" />
              <Box lineHeight="1" display={{ base: "none", sm: "block" }}>
                <Text fontWeight="800" letterSpacing="0.22em" fontSize="sm">SALIM</Text>
                <Text fontWeight="500" letterSpacing="0.32em" fontSize="10px" color="whiteAlpha.700">FOOTWEAR</Text>
              </Box>
            </HStack>
          </Link>

          {/* Primary links */}
          <HStack as="nav" aria-label="Main" spacing={7} ml="auto" display={{ base: "none", lg: "flex" }}>
            {NAV_LINKS.map((l) => (
              <DesktopLink key={l.to} {...l} />
            ))}
          </HStack>

          {/* Actions */}
          <HStack spacing={2} ml={{ base: "auto", lg: 4 }}>
            {token && <CartButton count={cartCount} />}

            {token ? (
              <Menu placement="bottom-end" autoSelect={false}>
                <MenuButton
                  as={IconButton}
                  aria-label="Account"
                  icon={<Avatar size="sm" bg={ACCENT} icon={<FiUser size={16} />} />}
                  variant="ghost"
                  borderRadius="full"
                  _hover={{ bg: "whiteAlpha.200" }}
                  _active={{ bg: "whiteAlpha.200" }}
                  display={{ base: "none", lg: "inline-flex" }}
                />
                <MenuList color="gray.800" py={2} minW="220px" borderRadius="12px" boxShadow="xl">
                  {actions.map(({ to, label, icon: Icon }) => (
                    <MenuItem key={to} as={Link} to={to} icon={<Icon />}>
                      {label}
                    </MenuItem>
                  ))}
                  <MenuDivider />
                  <MenuItem icon={<FiLogOut />} color="red.500" onClick={logout}>
                    Log out
                  </MenuItem>
                </MenuList>
              </Menu>
            ) : (
              <Button
                as={Link}
                to="/login"
                size="sm"
                bg={ACCENT}
                color="white"
                borderRadius="full"
                px={5}
                _hover={{ bg: "#ff5252" }}
                display={{ base: "none", lg: "inline-flex" }}
              >
                Log in
              </Button>
            )}

            <IconButton
              aria-label="Open menu"
              icon={<HamburgerIcon boxSize={5} />}
              variant="ghost"
              color="white"
              borderRadius="full"
              _hover={{ bg: "whiteAlpha.200" }}
              display={{ base: "inline-flex", lg: "none" }}
              onClick={drawer.onOpen}
            />
          </HStack>
        </Flex>
      </Box>

      {/* Mobile drawer */}
      <Drawer isOpen={drawer.isOpen} placement="right" onClose={drawer.onClose} size="xs">
        <DrawerOverlay bg="blackAlpha.600" backdropFilter="blur(4px)" />
        <DrawerContent bg="#0f0f12" color="white">
          <DrawerCloseButton borderRadius="full" mt={2} />
          <DrawerBody pt={14} px={4}>
            <VStack align="stretch" spacing={1} as="nav" aria-label="Mobile">
              {NAV_LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end}>
                  {({ isActive }) => (
                    <Box
                      px={4}
                      py={3}
                      borderRadius="10px"
                      fontWeight="600"
                      bg={isActive ? "whiteAlpha.100" : "transparent"}
                      borderLeft="3px solid"
                      borderColor={isActive ? ACCENT : "transparent"}
                      _hover={{ bg: "whiteAlpha.100" }}
                    >
                      {l.label}
                    </Box>
                  )}
                </NavLink>
              ))}
            </VStack>

            <Divider my={4} borderColor="whiteAlpha.200" />

            {token ? (
              <VStack align="stretch" spacing={1}>
                <Text px={4} fontSize="xs" color="whiteAlpha.600" textTransform="uppercase" letterSpacing="0.1em" mb={1}>
                  Account
                </Text>
                {token && (
                  <Flex as={Link} to="/cart" px={4} py={3} borderRadius="10px" align="center" gap={3} _hover={{ bg: "whiteAlpha.100" }}>
                    <FiShoppingCart /> <Text flex="1">Cart</Text>
                    {cartCount > 0 && <Badge bg={ACCENT} color="white" borderRadius="full">{cartCount}</Badge>}
                  </Flex>
                )}
                {actions.map(({ to, label, icon: Icon }) => (
                  <Flex key={to} as={Link} to={to} px={4} py={3} borderRadius="10px" align="center" gap={3} _hover={{ bg: "whiteAlpha.100" }}>
                    <Icon /> <Text>{label}</Text>
                  </Flex>
                ))}
                <Flex as="button" onClick={logout} px={4} py={3} borderRadius="10px" align="center" gap={3} color="red.300" _hover={{ bg: "whiteAlpha.100" }}>
                  <FiLogOut /> <Text>Log out</Text>
                </Flex>
              </VStack>
            ) : (
              <Button as={Link} to="/login" w="full" bg={ACCENT} color="white" borderRadius="full" _hover={{ bg: "#ff5252" }}>
                Log in
              </Button>
            )}
          </DrawerBody>
          <DrawerFooter justifyContent="center" borderTop="1px solid" borderColor="whiteAlpha.100">
            <IradCredit compact />
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default Header;
