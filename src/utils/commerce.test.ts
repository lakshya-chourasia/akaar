import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBagTotals,
  detectCardNetwork,
  evaluateCoupon,
  formatCardNumberGroups,
  formatINR,
  getBestCouponCode,
  getDiscountPercent,
  isCodEligible,
  resolveBagLines,
  validateAddress,
  validateCardDetails,
  validateManualCouponCode,
  validateUPI,
} from './commerce';
import { COUPONS as catalogOffers, PRODUCTS } from '../data/catalog';

const COUPONS = catalogOffers.map(c => ({ ...c, expiry: '31 Dec 2099' }));

test('date expiry blocks a coupon even without a manual flag', () => {
  const item = PRODUCTS[0];
  const lines = resolveBagLines([{ productId: item.id, variantId: item.variants[0].id, quantity: 1 }], PRODUCTS);
  const expired = { ...COUPONS[0], expiry: '01 Jan 2001' };
  assert.equal(evaluateCoupon(expired, lines, 12499).available, false);
  assert.equal(calculateBagTotals(lines, expired).couponDiscount, 0);
});

test('formatINR formats Indian currency grouping cleanly', () => {
  assert.equal(formatINR(0), '₹0');
  assert.equal(formatINR(1299), '₹1,299');
  assert.equal(formatINR(12499), '₹12,499');
  assert.equal(formatINR(124999), '₹1,24,999');
  assert.equal(formatINR(-200), '−₹200');
});

test('getDiscountPercent calculates rounded discount', () => {
  assert.equal(getDiscountPercent(1499, 1999), 25);
  assert.equal(getDiscountPercent(1000, 1000), 0);
});

test('calculateBagTotals enforces free delivery strictly above ₹999', () => {
  const pen = PRODUCTS.find((p) => p.id === 'machined-pen')!;
  assert.ok(pen);

  // Under ₹999 -> ₹49 delivery
  const lowLines = resolveBagLines(
    [{ productId: pen.id, variantId: pen.variants[0].id, quantity: 1 }],
    PRODUCTS
  );
  const lowTotals = calculateBagTotals(lowLines, null);
  assert.equal(lowTotals.subtotal <= 999, true);
  assert.equal(lowTotals.hasFreeDelivery, false);
  assert.equal(lowTotals.deliveryFee, 49);
  assert.equal(lowTotals.amountForFreeDelivery, 1000 - lowTotals.subtotal);
  assert.equal(lowTotals.amountPayable, lowTotals.subtotal + 49);

  // Above ₹999 -> Free delivery
  const highLines = resolveBagLines(
    [{ productId: pen.id, variantId: pen.variants[0].id, quantity: 2 }],
    PRODUCTS
  );
  const highTotals = calculateBagTotals(highLines, null);
  assert.equal(highTotals.subtotal > 999, true);
  assert.equal(highTotals.hasFreeDelivery, true);
  assert.equal(highTotals.deliveryFee, 0);
  assert.equal(highTotals.amountForFreeDelivery, 0);
  assert.equal(highTotals.amountPayable, highTotals.subtotal);
});

test('coupon evaluation splits available vs unavailable and enforces caps', () => {
  const lamp = PRODUCTS.find((p) => p.id === 'cantilever-lamp')!;
  const lines = resolveBagLines(
    [{ productId: lamp.id, variantId: lamp.variants[0].id, quantity: 1 }],
    PRODUCTS
  );
  const totalsBefore = calculateBagTotals(lines, null);

  const flat200 = COUPONS.find((c) => c.code === 'FIRST200')!;
  const evalFlat = evaluateCoupon(flat200, lines, totalsBefore.subtotal);
  assert.equal(evalFlat.available, true);
  assert.equal(evalFlat.discountAmount, 200);

  const highThreshold = COUPONS.find((c) => c.code === 'STUDIO750')!;
  const evalHigh = evaluateCoupon(highThreshold, lines, totalsBefore.subtotal);
  assert.equal(evalHigh.available, false);
  assert.match(evalHigh.unavailableReason ?? '', /Add ₹.* more to unlock/);

  const bestCode = getBestCouponCode(COUPONS, lines, totalsBefore.subtotal);
  assert.ok(bestCode);

  const manualBad = validateManualCouponCode(
    'NOTREAL',
    COUPONS,
    lines,
    totalsBefore.subtotal,
    null
  );
  assert.equal(manualBad.ok, false);
  if (!manualBad.ok) {
    assert.match(manualBad.error, /isn't valid/);
  }
});

test('payment validators detect Visa, Mastercard, RuPay and enforce COD < ₹5,000', () => {
  assert.equal(detectCardNetwork('4111 1111 1111 1111'), 'Visa');
  assert.equal(detectCardNetwork('5412 7512 3412 3456'), 'Mastercard');
  assert.equal(detectCardNetwork('6074 1234 5678 9012'), 'RuPay');
  assert.equal(formatCardNumberGroups('4111111111111111'), '4111 1111 1111 1111');

  assert.equal(validateUPI('fail@upi').valid, true);
  assert.equal(validateUPI('invalid-handle').valid, false);

  const cardValid = validateCardDetails({
    number: '4111 1111 1111 1111',
    expiry: '08/28',
    cvv: '424',
    name: 'Aarav Mehta',
    referenceYear: 2026,
    referenceMonth: 12,
  });
  assert.equal(cardValid.valid, true);

  const cardExpired = validateCardDetails({
    number: '4111 1111 1111 1111',
    expiry: '01/25',
    cvv: '424',
    name: 'Aarav Mehta',
    referenceYear: 2026,
    referenceMonth: 12,
  });
  assert.equal(cardExpired.valid, false);
  assert.ok(cardExpired.errors.expiry);

  assert.equal(isCodEligible(4999), true);
  assert.equal(isCodEligible(5000), false);
  assert.equal(isCodEligible(5001), false);
});

test('validateAddress verifies Indian phone and 6-digit pincode', () => {
  const bad = validateAddress({
    label: 'Studio',
    fullName: 'A',
    phone: '12345',
    line1: '12',
    city: '',
    state: '',
    pincode: '5600',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.pincode);

  const good = validateAddress({
    label: 'Home',
    fullName: 'Rhea Kapoor',
    phone: '9876543210',
    line1: '42 Indiranagar 100 Feet Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
  });
  assert.equal(good.valid, true);
});
