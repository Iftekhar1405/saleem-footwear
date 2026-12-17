import {
  AddIcon,
  CloseIcon,
  DeleteIcon,
} from "@chakra-ui/icons";
import {
  Badge,
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  FormControl,
  FormLabel,
  HStack,
  IconButton,
  Image,
  Input,
  Select,
  SimpleGrid,
  Spinner,
  Switch,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  Textarea,
  useToast,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import React, { useEffect, useRef, useState } from "react";
import { URL } from "../../context/url";

// ─── Color swatch helper ──────────────────────────────────────────────────────

const COLOR_MAP = {
  red: "#FC8181", blue: "#63B3ED", green: "#68D391", black: "#2D3748",
  white: "#EDF2F7", yellow: "#F6E05E", brown: "#975A16", grey: "#A0AEC0",
  gray: "#A0AEC0", pink: "#F687B3", purple: "#B794F4", orange: "#F6AD55",
  navy: "#2A4365", beige: "#F0D9B5", cream: "#FFFDE7", tan: "#C8A97E",
  maroon: "#702459", gold: "#D69E2E", silver: "#CBD5E0", khaki: "#BDB76B",
};

export const swatchColor = (name) => COLOR_MAP[name?.toLowerCase()?.trim()] ?? "#CBD5E0";

// ─── Reusable image thumbnail grid ───────────────────────────────────────────

export const ImageGrid = ({ images, onRemove }) => {
  if (!images || images.length === 0) return null;
  return (
    <SimpleGrid columns={{ base: 3, md: 4 }} spacing={2} mb={3}>
      {images.map((url, i) => (
        <Box
          key={i}
          position="relative"
          role="group"
          borderRadius="10px"
          overflow="hidden"
          border="1px solid"
          borderColor="gray.100"
        >
          <Image
            src={url}
            alt=""
            width="100%"
            height="80px"
            objectFit="cover"
            fallbackSrc="https://via.placeholder.com/120x80?text=..."
          />
          <IconButton
            icon={<CloseIcon boxSize="7px" />}
            size="xs"
            colorScheme="red"
            aria-label="Remove image"
            position="absolute"
            top="4px"
            right="4px"
            opacity={0}
            _groupHover={{ opacity: 1 }}
            transition="opacity 0.15s"
            onClick={() => onRemove(i)}
            borderRadius="full"
          />
        </Box>
      ))}
    </SimpleGrid>
  );
};

// ─── Edit Drawer ──────────────────────────────────────────────────────────────

const ProductEditDrawer = ({ product, isOpen, onClose, onSave }) => {
  const [edited, setEdited] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const primaryFileRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    if (product) {
      setEdited({
        ...product,
        colorsStock: product.colorsStock || [],
        itemSet: (product.itemSet || []).map((set) => ({ ...set })),
      });
    }
  }, [product]);

  if (!edited) return null;

  const setField = (name, value, asNumber = false) =>
    setEdited((prev) => ({ ...prev, [name]: asNumber ? Number(value) : value }));

  const uploadImages = async (files, colorKey = null) => {
    if (!files?.length) return;
    setIsUploading(true);
    const form = new FormData();
    Array.from(files).forEach((f) => form.append("images", f));
    try {
      const { data } = await axios.post(`${URL}/upload-img-test`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const urls = data.images;
      if (colorKey === null) {
        setEdited((prev) => ({ ...prev, images: [...(prev.images || []), ...urls] }));
      } else {
        setEdited((prev) => ({
          ...prev,
          colors: { ...prev.colors, [colorKey]: [...(prev.colors[colorKey] || []), ...urls] },
        }));
      }
      toast({
        title: `${urls.length} image${urls.length > 1 ? "s" : ""} uploaded`,
        status: "success",
        duration: 2000,
        isClosable: true,
      });
    } catch {
      toast({ title: "Upload failed", status: "error", duration: 3000, isClosable: true });
    } finally {
      setIsUploading(false);
    }
  };

  const removePrimaryImage = (i) =>
    setEdited((prev) => ({ ...prev, images: prev.images.filter((_, idx) => idx !== i) }));

  const removeColorImage = (color, i) =>
    setEdited((prev) => ({
      ...prev,
      colors: { ...prev.colors, [color]: prev.colors[color].filter((_, idx) => idx !== i) },
    }));

  const addColor = () => {
    const name = `Color ${Object.keys(edited.colors || {}).length + 1}`;
    setEdited((prev) => ({
      ...prev,
      colors: { ...prev.colors, [name]: [] },
      colorsStock: [...(prev.colorsStock || []), { color: name, inStock: true }],
    }));
  };

  const renameColor = (oldName, newName) => {
    setEdited((prev) => {
      // Rebuild the colors object preserving insertion order so the renamed
      // key stays in place (avoids the list reordering while typing).
      //
      // newName can already exist (e.g. renaming one colour onto another to
      // merge them, or onto a pre-added placeholder). A plain assignment
      // loop would let whichever key is visited last in Object.keys() order
      // silently win and discard the other colour's images. Instead: when
      // there's a genuine collision, keep whichever image list is non-empty
      // (or merge both, de-duplicated, if both have images) so a rename
      // never destroys catalog images.
      const collision = newName !== oldName && Object.prototype.hasOwnProperty.call(prev.colors, newName);
      const oldImages = prev.colors[oldName] || [];
      const mergedImages = collision
        ? [...new Set([...(prev.colors[newName] || []), ...oldImages])]
        : oldImages;

      // Single pass, writing the merged result at oldName's original slot
      // (not appended at the end) so the row being renamed doesn't jump to
      // the bottom of the list on every keystroke — the behaviour the
      // original comment above was guarding.
      const colors = {};
      Object.keys(prev.colors).forEach((key) => {
        if (key === oldName) {
          colors[newName] = mergedImages;
          return;
        }
        if (collision && key === newName) return; // merged in at oldName's slot above
        colors[key] = prev.colors[key];
      });

      // Same collision risk on colorsStock: rename then de-duplicate by
      // colour name so two entries can never both claim `newName` — keep a
      // colour in-stock if either source entry was.
      const renamedStock = (prev.colorsStock || []).map((s) =>
        s.color === oldName ? { ...s, color: newName } : s
      );
      const colorsStock = [];
      const stockIndexByColor = new Map();
      for (const entry of renamedStock) {
        if (stockIndexByColor.has(entry.color)) {
          const existing = colorsStock[stockIndexByColor.get(entry.color)];
          existing.inStock = existing.inStock || entry.inStock;
        } else {
          stockIndexByColor.set(entry.color, colorsStock.length);
          colorsStock.push({ ...entry });
        }
      }

      return { ...prev, colors, colorsStock };
    });
  };

  const toggleColorStock = (colorName, inStock) =>
    setEdited((prev) => ({
      ...prev,
      colorsStock: (prev.colorsStock || []).map((s) =>
        s.color === colorName ? { ...s, inStock } : s
      ),
    }));

  const removeColor = (colorName) =>
    setEdited((prev) => {
      const colors = { ...prev.colors };
      delete colors[colorName];
      return {
        ...prev,
        colors,
        colorsStock: (prev.colorsStock || []).filter((s) => s.color !== colorName),
      };
    });

  const colorInStock = (name) =>
    (edited.colorsStock || []).find((s) => s.color === name)?.inStock ?? true;

  // ── Size sets (itemSet) ──
  const updateSet = (index, field, value) =>
    setEdited((prev) => ({
      ...prev,
      itemSet: (prev.itemSet || []).map((set, i) =>
        i === index ? { ...set, [field]: value } : set
      ),
    }));

  const addSet = () =>
    setEdited((prev) => ({
      ...prev,
      itemSet: [...(prev.itemSet || []), { size: "", lengths: "" }],
    }));

  const removeSet = (index) =>
    setEdited((prev) => ({
      ...prev,
      itemSet: (prev.itemSet || []).filter((_, i) => i !== index),
    }));

  const handleSave = async () => {
    // Drop untouched blank rows, then require every remaining row to be complete.
    const itemSet = (edited.itemSet || [])
      .map((set) => ({
        size: String(set.size ?? "").trim(),
        lengths: set.lengths === "" || set.lengths == null ? NaN : Number(set.lengths),
      }))
      .filter((set) => set.size || !Number.isNaN(set.lengths));

    const invalid = itemSet.some(
      (set) => !set.size || !Number.isFinite(set.lengths) || set.lengths <= 0
    );
    if (itemSet.length === 0 || invalid) {
      toast({
        title: itemSet.length === 0 ? "Add at least one size set" : "Check the size sets",
        description: "Every size set needs a size (e.g. 6X10) and a length greater than 0.",
        status: "warning",
        duration: 3500,
        isClosable: true,
      });
      return;
    }

    setIsSaving(true);
    await onSave({ ...edited, itemSet });
    setIsSaving(false);
  };

  const colorKeys = Object.keys(edited.colors || {});

  return (
    <Drawer isOpen={isOpen} onClose={onClose} size="lg" placement="right">
      <DrawerOverlay backdropFilter="blur(3px)" bg="blackAlpha.400" />
      <DrawerContent borderLeftRadius="20px" overflow="hidden">
        <DrawerCloseButton mt={2} />

        <DrawerHeader borderBottomWidth="1px" borderColor="gray.100" pb={4} pt={5}>
          <HStack spacing={3}>
            {product?.images?.[0] && (
              <Image
                src={product.images[0]}
                alt=""
                w="40px"
                h="40px"
                objectFit="cover"
                borderRadius="10px"
                flexShrink={0}
              />
            )}
            <Box>
              <Text fontSize="md" fontWeight="700" color="gray.800" lineHeight="1.2">
                {edited.article}
              </Text>
              <Text fontSize="xs" color="gray.400" mt={0.5}>
                {edited.brand}
              </Text>
            </Box>
          </HStack>
        </DrawerHeader>

        <DrawerBody p={0} overflowY="auto">
          <Tabs variant="line" colorScheme="blue" isLazy>
            <TabList
              px={6}
              borderBottomWidth="1px"
              borderColor="gray.100"
              position="sticky"
              top={0}
              bg="white"
              zIndex={1}
            >
              <Tab fontSize="sm" fontWeight="500" py={3}>
                Details
              </Tab>
              <Tab fontSize="sm" fontWeight="500" py={3}>
                Images
                {(edited.images?.length ?? 0) > 0 && (
                  <Badge ml={2} colorScheme="blue" borderRadius="full" fontSize="10px">
                    {edited.images.length}
                  </Badge>
                )}
              </Tab>
              <Tab fontSize="sm" fontWeight="500" py={3}>
                Colors
                {colorKeys.length > 0 && (
                  <Badge ml={2} colorScheme="purple" borderRadius="full" fontSize="10px">
                    {colorKeys.length}
                  </Badge>
                )}
              </Tab>
            </TabList>

            <TabPanels>
              {/* ── DETAILS ── */}
              <TabPanel p={6}>
                <VStack spacing={5} align="stretch">
                  <SimpleGrid columns={2} spacing={4}>
                    <FormControl>
                      <FormLabel fontSize="xs" color="gray.500" fontWeight="600" mb={1} textTransform="uppercase" letterSpacing="0.5px">
                        Article / SKU
                      </FormLabel>
                      <Input
                        value={edited.article || ""}
                        onChange={(e) => setField("article", e.target.value)}
                        size="sm"
                        borderRadius="10px"
                        bg="gray.50"
                        border="1px solid"
                        borderColor="gray.200"
                        _focus={{ bg: "white", borderColor: "blue.400" }}
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="xs" color="gray.500" fontWeight="600" mb={1} textTransform="uppercase" letterSpacing="0.5px">
                        Brand
                      </FormLabel>
                      <Input
                        value={edited.brand || ""}
                        onChange={(e) => setField("brand", e.target.value)}
                        size="sm"
                        borderRadius="10px"
                        bg="gray.50"
                        border="1px solid"
                        borderColor="gray.200"
                        _focus={{ bg: "white", borderColor: "blue.400" }}
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="xs" color="gray.500" fontWeight="600" mb={1} textTransform="uppercase" letterSpacing="0.5px">
                        Price (₹)
                      </FormLabel>
                      <Input
                        type="number"
                        value={edited.price || ""}
                        onChange={(e) => setField("price", e.target.value, true)}
                        size="sm"
                        borderRadius="10px"
                        bg="gray.50"
                        border="1px solid"
                        borderColor="gray.200"
                        _focus={{ bg: "white", borderColor: "blue.400" }}
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="xs" color="gray.500" fontWeight="600" mb={1} textTransform="uppercase" letterSpacing="0.5px">
                        Gender
                      </FormLabel>
                      <Select
                        value={edited.gender || ""}
                        onChange={(e) => setField("gender", e.target.value)}
                        size="sm"
                        borderRadius="10px"
                        bg="gray.50"
                        border="1px solid"
                        borderColor="gray.200"
                        _focus={{ bg: "white", borderColor: "blue.400" }}
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="unisex">Unisex</option>
                        <option value="kids">Kids</option>
                      </Select>
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="xs" color="gray.500" fontWeight="600" mb={1} textTransform="uppercase" letterSpacing="0.5px">
                        Category
                      </FormLabel>
                      <Input
                        value={edited.category || ""}
                        onChange={(e) => setField("category", e.target.value)}
                        size="sm"
                        borderRadius="10px"
                        bg="gray.50"
                        border="1px solid"
                        borderColor="gray.200"
                        _focus={{ bg: "white", borderColor: "blue.400" }}
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="xs" color="gray.500" fontWeight="600" mb={1} textTransform="uppercase" letterSpacing="0.5px">
                        Material
                      </FormLabel>
                      <Input
                        value={edited.material || ""}
                        onChange={(e) => setField("material", e.target.value)}
                        size="sm"
                        borderRadius="10px"
                        bg="gray.50"
                        border="1px solid"
                        borderColor="gray.200"
                        _focus={{ bg: "white", borderColor: "blue.400" }}
                      />
                    </FormControl>
                  </SimpleGrid>

                  <FormControl>
                    <FormLabel fontSize="xs" color="gray.500" fontWeight="600" mb={1} textTransform="uppercase" letterSpacing="0.5px">
                      Description
                    </FormLabel>
                    <Textarea
                      value={edited.description || ""}
                      onChange={(e) => setField("description", e.target.value)}
                      size="sm"
                      borderRadius="10px"
                      bg="gray.50"
                      border="1px solid"
                      borderColor="gray.200"
                      _focus={{ bg: "white", borderColor: "blue.400" }}
                      rows={3}
                      resize="vertical"
                    />
                  </FormControl>

                  {/* Size sets */}
                  <Box>
                    <HStack justify="space-between" mb={2}>
                      <Box>
                        <Text fontSize="xs" color="gray.500" fontWeight="600" textTransform="uppercase" letterSpacing="0.5px">
                          Size Sets
                        </Text>
                        <Text fontSize="xs" color="gray.400" mt={0.5}>
                          Size range (e.g. 6X10) and pairs per set
                        </Text>
                      </Box>
                      <Button
                        leftIcon={<AddIcon boxSize="9px" />}
                        size="xs"
                        variant="outline"
                        colorScheme="blue"
                        borderRadius="8px"
                        onClick={addSet}
                      >
                        Add Size
                      </Button>
                    </HStack>
                    <VStack spacing={2} align="stretch">
                      {(edited.itemSet || []).length === 0 && (
                        <Text fontSize="xs" color="red.400">
                          No size sets — add at least one before saving.
                        </Text>
                      )}
                      {(edited.itemSet || []).map((set, index) => (
                        <HStack key={index} spacing={2}>
                          <Input
                            placeholder="Size (e.g. 6X10)"
                            value={set.size ?? ""}
                            onChange={(e) => updateSet(index, "size", e.target.value.toUpperCase())}
                            size="sm"
                            borderRadius="10px"
                            bg="gray.50"
                            border="1px solid"
                            borderColor="gray.200"
                            _focus={{ bg: "white", borderColor: "blue.400" }}
                          />
                          <Input
                            type="number"
                            min={1}
                            placeholder="Length"
                            value={set.lengths ?? ""}
                            onChange={(e) => updateSet(index, "lengths", e.target.value)}
                            size="sm"
                            maxW="110px"
                            borderRadius="10px"
                            bg="gray.50"
                            border="1px solid"
                            borderColor="gray.200"
                            _focus={{ bg: "white", borderColor: "blue.400" }}
                          />
                          <IconButton
                            icon={<DeleteIcon />}
                            size="sm"
                            colorScheme="red"
                            variant="ghost"
                            borderRadius="8px"
                            aria-label={`Remove size ${set.size || index + 1}`}
                            onClick={() => removeSet(index)}
                          />
                        </HStack>
                      ))}
                    </VStack>
                  </Box>

                  {/* Stock toggle */}
                  <Box
                    bg={edited.inStock ? "green.50" : "red.50"}
                    border="1px solid"
                    borderColor={edited.inStock ? "green.100" : "red.100"}
                    borderRadius="12px"
                    p={4}
                  >
                    <HStack justify="space-between">
                      <Box>
                        <Text fontSize="sm" fontWeight="600" color="gray.700">
                          Product Stock
                        </Text>
                        <Text fontSize="xs" color="gray.500" mt={0.5}>
                          Overall availability shown to customers
                        </Text>
                      </Box>
                      <HStack spacing={3}>
                        <Text
                          fontSize="sm"
                          fontWeight="700"
                          color={edited.inStock ? "green.600" : "red.500"}
                        >
                          {edited.inStock ? "In Stock" : "Out of Stock"}
                        </Text>
                        <Switch
                          isChecked={edited.inStock ?? true}
                          onChange={(e) => setField("inStock", e.target.checked)}
                          colorScheme="green"
                          size="lg"
                        />
                      </HStack>
                    </HStack>
                  </Box>
                </VStack>
              </TabPanel>

              {/* ── IMAGES ── */}
              <TabPanel p={6}>
                <VStack spacing={4} align="stretch">
                  <Box>
                    <Text fontSize="sm" fontWeight="600" color="gray.700" mb={0.5}>
                      Primary Images
                    </Text>
                    <Text fontSize="xs" color="gray.400" mb={4}>
                      First image is used as the product thumbnail. Hover over any image to remove it.
                    </Text>

                    <ImageGrid images={edited.images} onRemove={removePrimaryImage} />

                    <input
                      ref={primaryFileRef}
                      type="file"
                      multiple
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        uploadImages(e.target.files, null);
                        e.target.value = "";
                      }}
                    />
                    <Box
                      border="2px dashed"
                      borderColor="blue.200"
                      borderRadius="12px"
                      p={6}
                      textAlign="center"
                      cursor="pointer"
                      bg="blue.50"
                      _hover={{ bg: "blue.100", borderColor: "blue.300" }}
                      transition="all 0.15s"
                      onClick={() => primaryFileRef.current?.click()}
                    >
                      {isUploading ? (
                        <VStack spacing={2}>
                          <Spinner size="sm" color="blue.500" />
                          <Text fontSize="sm" color="blue.500">Uploading…</Text>
                        </VStack>
                      ) : (
                        <VStack spacing={1}>
                          <AddIcon color="blue.400" boxSize={5} />
                          <Text fontSize="sm" fontWeight="600" color="blue.600">
                            {(edited.images?.length ?? 0) > 0 ? "Add More Images" : "Upload Images"}
                          </Text>
                          <Text fontSize="xs" color="blue.400">
                            Click to browse — JPG, PNG, WebP
                          </Text>
                        </VStack>
                      )}
                    </Box>
                  </Box>
                </VStack>
              </TabPanel>

              {/* ── COLORS ── */}
              <TabPanel p={6}>
                <VStack spacing={4} align="stretch">
                  {colorKeys.length === 0 && (
                    <Box textAlign="center" py={6}>
                      <Text fontSize="sm" color="gray.400">
                        No color variants yet.
                      </Text>
                    </Box>
                  )}

                  {colorKeys.map((colorName, idx) => (
                    <Box
                      key={idx}
                      border="1px solid"
                      borderColor="gray.100"
                      borderRadius="14px"
                      overflow="hidden"
                      bg="white"
                      boxShadow="0 1px 4px rgba(0,0,0,0.04)"
                    >
                      {/* Color header */}
                      <HStack
                        px={4}
                        py={3}
                        bg="gray.50"
                        borderBottom="1px solid"
                        borderColor="gray.100"
                        justify="space-between"
                      >
                        <HStack spacing={3} flex={1} minW={0}>
                          <Box
                            w="22px"
                            h="22px"
                            borderRadius="full"
                            backgroundColor={swatchColor(colorName)}
                            border="2px solid white"
                            boxShadow="0 0 0 1px rgba(0,0,0,0.12)"
                            flexShrink={0}
                          />
                          <Input
                            value={colorName}
                            onChange={(e) => renameColor(colorName, e.target.value)}
                            size="sm"
                            fontWeight="600"
                            borderRadius="8px"
                            maxW="150px"
                            border="1px solid"
                            borderColor="gray.200"
                            bg="white"
                            _focus={{ borderColor: "blue.400" }}
                          />
                        </HStack>
                        <HStack spacing={3}>
                          <HStack spacing={2}>
                            <Text
                              fontSize="xs"
                              fontWeight="600"
                              color={colorInStock(colorName) ? "green.500" : "red.400"}
                            >
                              {colorInStock(colorName) ? "In Stock" : "Out of Stock"}
                            </Text>
                            <Switch
                              isChecked={colorInStock(colorName)}
                              onChange={(e) => toggleColorStock(colorName, e.target.checked)}
                              colorScheme="green"
                              size="sm"
                            />
                          </HStack>
                          <IconButton
                            icon={<DeleteIcon />}
                            size="xs"
                            colorScheme="red"
                            variant="ghost"
                            borderRadius="8px"
                            aria-label={`Remove ${colorName}`}
                            onClick={() => removeColor(colorName)}
                          />
                        </HStack>
                      </HStack>

                      {/* Color images */}
                      <Box p={4}>
                        <ImageGrid
                          images={edited.colors[colorName]}
                          onRemove={(i) => removeColorImage(colorName, i)}
                        />
                        <input
                          id={`color-file-${idx}`}
                          type="file"
                          multiple
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            uploadImages(e.target.files, colorName);
                            e.target.value = "";
                          }}
                        />
                        <Button
                          leftIcon={<AddIcon />}
                          size="xs"
                          variant="ghost"
                          colorScheme="blue"
                          borderRadius="8px"
                          isLoading={isUploading}
                          loadingText="Uploading…"
                          onClick={() => document.getElementById(`color-file-${idx}`)?.click()}
                        >
                          Add Images for {colorName}
                        </Button>
                      </Box>
                    </Box>
                  ))}

                  <Button
                    leftIcon={<AddIcon />}
                    variant="outline"
                    colorScheme="purple"
                    size="sm"
                    borderRadius="10px"
                    borderStyle="dashed"
                    borderWidth="2px"
                    py={5}
                    onClick={addColor}
                    _hover={{ bg: "purple.50" }}
                  >
                    Add Color Variant
                  </Button>
                </VStack>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </DrawerBody>

        <DrawerFooter borderTopWidth="1px" borderColor="gray.100" gap={3} py={4}>
          <Button
            variant="ghost"
            onClick={onClose}
            borderRadius="10px"
            color="gray.500"
            _hover={{ bg: "gray.100" }}
          >
            Cancel
          </Button>
          <Button
            colorScheme="blue"
            onClick={handleSave}
            isLoading={isSaving}
            loadingText="Saving…"
            borderRadius="10px"
            flex={1}
            fontWeight="600"
          >
            Save Changes
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

export default ProductEditDrawer;
