import type {
  Address,
  BagItem,
  BagLineResolved,
  BagTotals,
  CardNetwork,
  Coupon,
  DeliverySlot,
  Product,
} from '../types/store';

export const FREE_DELIVERY_THRESHOLD = 999;
export const STANDARD_DELIVERY_FEE = 49;
export const EXPRESS_DELIVERY_SURCHARGE = 99;
export const COD_MAX_ORDER_AMOUNT = 5000;

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `−₹${absFormatted}` : `₹${absFormatted}`;
}

export function getDiscountPercent(price: number, mrp: number): number {
  if (mrp <= 0 || price >= mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

export function resolveBagLines(items: BagItem[], products: Product[]): BagLineResolved[] {
  const lines: BagLineResolved[] = [];

  for (const item of items) {
    if (item.quantity <= 0) continue;
    const product = products.find((p) => p.id === item.productId);
    if (!product) continue;
    const variant =
      product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
    if (!variant) continue;

    const delta = variant.priceDelta ?? 0;
    const unitPrice = Math.max(1, product.price + delta);
    const unitMrp = Math.max(unitPrice, product.mrp + delta);
    const linePrice = unitPrice * item.quantity;
    const lineMrp = unitMrp * item.quantity;

    lines.push({
      product,
      variant,
      quantity: item.quantity,
      unitPrice,
      unitMrp,
      linePrice,
      lineMrp,
      lineDiscount: lineMrp - linePrice,
    });
  }

  return lines;
}

export interface CouponEvaluation {
  coupon: Coupon;
  available: boolean;
  discountAmount: number;
  unavailableReason: string | null;
}

export function computeCouponDiscount(coupon: Coupon, subtotal: number): number {
  if (subtotal <= 0) return 0;
  if (coupon.type === 'flat') {
    return Math.min(coupon.value, subtotal);
  }
  const rawPercent = Math.round((subtotal * coupon.value) / 100);
  const capped =
    coupon.maxDiscount !== undefined ? Math.min(rawPercent, coupon.maxDiscount) : rawPercent;
  return Math.min(capped, subtotal);
}

export function evaluateCoupon(
  coupon: Coupon,
  lines: BagLineResolved[],
  subtotal: number
): CouponEvaluation {
  if (lines.length === 0 || subtotal <= 0) {
    return {
      coupon,
      available: false,
      discountAmount: 0,
      unavailableReason: 'Add items to your bag to unlock this offer',
    };
  }

  // Coupons remain valid through the printed date in India.
  const end = Date.parse(coupon.expiry + ' 23:59:59 GMT+0530');
  if (coupon.isExpired || !Number.isFinite(end) || Date.now() > end) {
    return {
      coupon,
      available: false,
      discountAmount: 0,
      unavailableReason: `Expired (${coupon.expiry})`,
    };
  }

  if (
    coupon.requiredCategory &&
    !lines.some((line) => line.product.category === coupon.requiredCategory)
  ) {
    return {
      coupon,
      available: false,
      discountAmount: 0,
      unavailableReason: `Add any ${coupon.requiredCategory} item to unlock`,
    };
  }

  if (subtotal < coupon.minOrder) {
    const remaining = coupon.minOrder - subtotal;
    return {
      coupon,
      available: false,
      discountAmount: 0,
      unavailableReason: `Add ${formatINR(remaining)} more to unlock`,
    };
  }

  return {
    coupon,
    available: true,
    discountAmount: computeCouponDiscount(coupon, subtotal),
    unavailableReason: null,
  };
}

export function getBestCouponCode(
  coupons: Coupon[],
  lines: BagLineResolved[],
  subtotal: number
): string | null {
  let bestCode: string | null = null;
  let bestDiscount = 0;

  for (const coupon of coupons) {
    const evaluation = evaluateCoupon(coupon, lines, subtotal);
    if (evaluation.available && evaluation.discountAmount > bestDiscount) {
      bestDiscount = evaluation.discountAmount;
      bestCode = coupon.code;
    }
  }

  return bestCode;
}

export function validateManualCouponCode(
  rawCode: string,
  coupons: Coupon[],
  lines: BagLineResolved[],
  subtotal: number,
  currentlyAppliedCode: string | null
): { ok: true; coupon: Coupon; discountAmount: number } | { ok: false; error: string } {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { ok: false, error: 'Enter a coupon code to apply.' };
  }

  if (currentlyAppliedCode && normalized === currentlyAppliedCode.toUpperCase()) {
    return { ok: false, error: `${normalized} is already applied to your bag.` };
  }

  const found = coupons.find((c) => c.code.toUpperCase() === normalized);
  if (!found) {
    return {
      ok: false,
      error: `Code "${normalized}" isn't valid. Check spelling or choose an available offer below.`,
    };
  }

  const evaluation = evaluateCoupon(found, lines, subtotal);
  if (!evaluation.available) {
    return {
      ok: false,
      error: evaluation.unavailableReason ?? 'This coupon is not eligible for your current bag.',
    };
  }

  return {
    ok: true,
    coupon: found,
    discountAmount: evaluation.discountAmount,
  };
}

export function calculateBagTotals(
  lines: BagLineResolved[],
  appliedCoupon: Coupon | null,
  deliverySlot: DeliverySlot = 'standard'
): BagTotals {
  let itemCount = 0;
  let totalMrp = 0;
  let subtotal = 0;

  for (const line of lines) {
    itemCount += line.quantity;
    totalMrp += line.lineMrp;
    subtotal += line.linePrice;
  }

  const productDiscount = Math.max(0, totalMrp - subtotal);

  let couponDiscount = 0;
  if (appliedCoupon) {
    const evalResult = evaluateCoupon(appliedCoupon, lines, subtotal);
    if (evalResult.available) {
      couponDiscount = evalResult.discountAmount;
    }
  }

  const hasFreeDelivery = subtotal > FREE_DELIVERY_THRESHOLD;
  const amountForFreeDelivery =
    subtotal === 0
      ? FREE_DELIVERY_THRESHOLD + 1
      : hasFreeDelivery
        ? 0
        : FREE_DELIVERY_THRESHOLD + 1 - subtotal;

  const baseDeliveryFee =
    subtotal === 0 ? 0 : hasFreeDelivery ? 0 : STANDARD_DELIVERY_FEE;
  const slotSurcharge =
    subtotal === 0 ? 0 : deliverySlot === 'express' ? EXPRESS_DELIVERY_SURCHARGE : 0;
  const deliveryFee = baseDeliveryFee + slotSurcharge;

  const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
  const amountPayable = discountedSubtotal + deliveryFee;

  const waivedDeliverySavings = subtotal > 0 && hasFreeDelivery ? STANDARD_DELIVERY_FEE : 0;
  const totalSavings = productDiscount + couponDiscount + waivedDeliverySavings;

  return {
    itemCount,
    totalMrp,
    productDiscount,
    subtotal,
    couponDiscount,
    deliveryFee,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    amountForFreeDelivery,
    hasFreeDelivery,
    amountPayable,
    totalSavings,
  };
}

export function detectCardNetwork(rawNumber: string): CardNetwork {
  const digits = rawNumber.replace(/\D/g, '');
  if (!digits) return 'Unknown';
  if (/^4/.test(digits)) return 'Visa';
  if (/^(60|6521|6522|81|82|508)/.test(digits)) return 'RuPay';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return 'Mastercard';
  }
  return 'Unknown';
}

export function formatCardNumberGroups(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiryInput(rawExpiry: string): string {
  const digits = rawExpiry.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateUPI(upiId: string): { valid: boolean; error: string | null } {
  const trimmed = upiId.trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter your UPI ID (e.g. name@okicici).' };
  }
  const upiRegex = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/;
  if (!upiRegex.test(trimmed)) {
    return { valid: false, error: 'Enter a valid UPI ID in the format handle@bank.' };
  }
  return { valid: true, error: null };
}

export function validateCardDetails(input: {
  number: string;
  expiry: string;
  cvv: string;
  name: string;
  referenceYear?: number;
  referenceMonth?: number;
}): { valid: boolean; errors: Partial<Record<'number' | 'expiry' | 'cvv' | 'name', string>> } {
  const errors: Partial<Record<'number' | 'expiry' | 'cvv' | 'name', string>> = {};
  const digits = input.number.replace(/\D/g, '');

  if (digits.length !== 16 || /^0+$/.test(digits)) {
    errors.number = 'Enter a valid 16-digit card number.';
  }

  const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(input.expiry.trim());
  if (!expiryMatch) {
    errors.expiry = 'Use MM/YY format.';
  } else {
    const mm = Number(expiryMatch[1]);
    const yy = 2000 + Number(expiryMatch[2]);
    const nowYear = input.referenceYear ?? new Date().getFullYear();
    const nowMonth = input.referenceMonth ?? new Date().getMonth() + 1;
    if (mm < 1 || mm > 12) {
      errors.expiry = 'Month must be between 01 and 12.';
    } else if (yy < nowYear || (yy === nowYear && mm < nowMonth)) {
      errors.expiry = 'Card has expired.';
    }
  }

  const cvvDigits = input.cvv.replace(/\D/g, '');
  if (cvvDigits.length !== 3) {
    errors.cvv = 'Enter 3-digit CVV.';
  }

  if (input.name.trim().length < 2) {
    errors.name = 'Enter the name printed on card.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function isCodEligible(amountPayable: number): boolean {
  return amountPayable > 0 && amountPayable < COD_MAX_ORDER_AMOUNT;
}

export function validateAddress(
  addr: Omit<Address, 'id'>
): { valid: boolean; errors: Partial<Record<keyof Omit<Address, 'id'>, string>> } {
  const errors: Partial<Record<keyof Omit<Address, 'id'>, string>> = {};

  if (addr.fullName.trim().length < 2) errors.fullName = 'Full name is required.';
  if (!/^[6-9]\d{9}$/.test(addr.phone.trim())) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (addr.line1.trim().length < 5) errors.line1 = 'Enter street address or house/flat no.';
  if (addr.city.trim().length < 2) errors.city = 'City is required.';
  if (addr.state.trim().length < 2) errors.state = 'State is required.';
  if (!/^\d{6}$/.test(addr.pincode.trim())) {
    errors.pincode = 'Enter a valid 6-digit PIN code.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function createOrderId(seed: number = Date.now()): string {
  const tail = String(seed % 10000).padStart(4, '0');
  return `AKR-${new Date(seed).getFullYear()}-${tail}`;
}
