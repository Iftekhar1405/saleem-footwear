/**
 * Mirrors backend utils/stockThreshold.js: a colour with this many pairs or
 * fewer is shown to customers as out of stock. Admins still see the number.
 */
export const CUSTOMER_MIN_STOCK = 6;

export const isCustomerInStock = (qty) =>
  Number.isFinite(Number(qty)) && Number(qty) > CUSTOMER_MIN_STOCK;
