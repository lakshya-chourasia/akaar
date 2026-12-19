import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/catalog';
import {
  buildOrderReceiptPdfDoc,
  buildOrderRecordPdfDoc,
  formatPdfINR,
  getPdfBytes,
  sanitizePdfText,
} from './pdfReceipt';
import type { OrderReceipt, UserOrderRecord } from '../types/store';

test('formatPdfINR formats Indian rupee numbers with ASCII Rs. prefix', () => {
  assert.equal(formatPdfINR(12499), 'Rs. 12,499');
  assert.equal(formatPdfINR(-500), '-Rs. 500');
  assert.equal(sanitizePdfText('Monolith — ₹12,499 · 420 × 340'), 'Monolith - Rs. 12,499 | 420 x 340');
});

test('buildOrderReceiptPdfDoc produces a valid PDF document with order metadata and items', () => {
  const product = PRODUCTS[0];
  const variant = product.variants[0];
  const receipt: OrderReceipt = {
    orderId: 'AAK-2026-9042',
    status: 'success',
    placedAtIso: '2026-12-19T10:30:00.000Z',
    estimatedDelivery: 'Mon, 21 Dec',
    deliverySlotLabel: 'Morning Slot (9 AM – 1 PM)',
    address: {
      id: 'addr-1',
      label: 'Studio',
      fullName: 'Ananya Deshmukh',
      phone: '9876543210',
      line1: '42 Indiranagar 100ft Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
    },
    paymentMethodLabel: 'UPI (studio@okhdfcbank)',
    paymentMethodType: 'upi',
    items: [
      {
        product,
        variant,
        quantity: 1,
        unitPrice: product.price,
        unitMrp: product.mrp,
        linePrice: product.price,
        lineMrp: product.mrp,
        lineDiscount: product.mrp - product.price,
      },
    ],
    totals: {
      itemCount: 1,
      totalMrp: product.mrp,
      productDiscount: product.mrp - product.price,
      subtotal: product.price,
      couponDiscount: 500,
      deliveryFee: 0,
      freeDeliveryThreshold: 999,
      amountForFreeDelivery: 0,
      hasFreeDelivery: true,
      amountPayable: product.price - 500,
      totalSavings: product.mrp - product.price + 500,
    },
    appliedCouponCode: 'AAKAAR500',
  };

  const doc = buildOrderReceiptPdfDoc(receipt);
  const bytes = getPdfBytes(doc);
  const header = Buffer.from(bytes.slice(0, 8)).toString('ascii');
  assert.match(header, /^%PDF-1\./);
  assert.ok(bytes.byteLength > 1000);
});

test('buildOrderRecordPdfDoc generates a valid multi-item PDF from saved order history', () => {
  const record: UserOrderRecord = {
    uid: 'user-1',
    orderId: 'AAK-2026-1122',
    status: 'success',
    placedAtIso: '2026-12-18T08:15:00.000Z',
    estimatedDelivery: 'Sun, 20 Dec',
    deliverySlotLabel: 'Evening Slot (5 PM – 9 PM)',
    paymentMethodLabel: 'Cash on Delivery',
    amountPayable: 6499,
    itemCount: 2,
    appliedCouponCode: 'STUDIO10',
    items: [
      {
        productId: PRODUCTS[0].id,
        name: PRODUCTS[0].name,
        variantLabel: PRODUCTS[0].variants[0].label,
        quantity: 1,
        linePrice: 4599,
      },
      {
        productId: PRODUCTS[4].id,
        name: PRODUCTS[4].name,
        variantLabel: PRODUCTS[4].variants[0].label,
        quantity: 1,
        linePrice: 1900,
      },
    ],
  };

  const doc = buildOrderRecordPdfDoc(record, 'Lakshya Chourasia');
  const bytes = getPdfBytes(doc);
  const header = Buffer.from(bytes.slice(0, 8)).toString('ascii');
  assert.match(header, /^%PDF-1\./);
  assert.ok(bytes.byteLength > 1000);
});
