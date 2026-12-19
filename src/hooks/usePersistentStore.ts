import { useCallback, useEffect, useMemo, useState } from 'react';
import { COUPONS, INITIAL_ADDRESSES, PRODUCTS } from '../data/catalog';
import type {
  Address,
  BagItem,
  Coupon,
  DeliverySlot,
  OrderReceipt,
  PaymentMethodType,
  ScreenId,
} from '../types/store';
import {
  calculateBagTotals,
  evaluateCoupon,
  resolveBagLines,
} from '../utils/commerce';

const STORAGE_KEYS = {
  bag: 'aakaar_bag_v1',
  coupon: 'aakaar_coupon_v1',
  wishlist: 'aakaar_wishlist_v1',
  addresses: 'aakaar_addresses_v1',
  selectedAddressId: 'aakaar_selected_addr_v1',
  lastPaymentMethod: 'aakaar_last_payment_v1',
  deliverySlot: 'aakaar_delivery_slot_v1',
  screen: 'aakaar_screen_v1',
  receipt: 'aakaar_receipt_v1',
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function usePersistentStore() {
  const [bagItems, setBagItems] = useState<BagItem[]>(() =>
    safeReadJson<BagItem[]>(STORAGE_KEYS.bag, [])
  );
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(() =>
    safeReadJson<string | null>(STORAGE_KEYS.coupon, null)
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    safeReadJson<string[]>(STORAGE_KEYS.wishlist, [])
  );
  const [addresses, setAddresses] = useState<Address[]>(() =>
    safeReadJson<Address[]>(STORAGE_KEYS.addresses, INITIAL_ADDRESSES)
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>(() =>
    safeReadJson<string>(STORAGE_KEYS.selectedAddressId, INITIAL_ADDRESSES[0].id)
  );
  const [lastPaymentMethod, setLastPaymentMethod] = useState<PaymentMethodType>(() =>
    safeReadJson<PaymentMethodType>(STORAGE_KEYS.lastPaymentMethod, 'upi')
  );
  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>(() =>
    safeReadJson<DeliverySlot>(STORAGE_KEYS.deliverySlot, 'standard')
  );
  const [screen, setScreen] = useState<ScreenId>(() => {
    const saved = safeReadJson<ScreenId>(STORAGE_KEYS.screen, 'listing');
    return saved;
  });
  const [receipt, setReceipt] = useState<OrderReceipt | null>(() =>
    safeReadJson<OrderReceipt | null>(STORAGE_KEYS.receipt, null)
  );
  const [couponNotice, setCouponNotice] = useState<string | null>(null);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.bag, bagItems);
  }, [bagItems]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.coupon, appliedCouponCode);
  }, [appliedCouponCode]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.wishlist, wishlistIds);
  }, [wishlistIds]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.addresses, addresses);
  }, [addresses]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.selectedAddressId, selectedAddressId);
  }, [selectedAddressId]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.lastPaymentMethod, lastPaymentMethod);
  }, [lastPaymentMethod]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.deliverySlot, deliverySlot);
  }, [deliverySlot]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.screen, screen);
  }, [screen]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.receipt, receipt);
  }, [receipt]);

  const bagLines = useMemo(() => resolveBagLines(bagItems, PRODUCTS), [bagItems]);

  const rawSubtotal = useMemo(
    () => bagLines.reduce((sum, line) => sum + line.linePrice, 0),
    [bagLines]
  );

  const appliedCoupon: Coupon | null = useMemo(() => {
    if (!appliedCouponCode) return null;
    return COUPONS.find((c) => c.code === appliedCouponCode) ?? null;
  }, [appliedCouponCode]);

  // Keep applied coupon honest when bag contents change
  useEffect(() => {
    if (!appliedCoupon) return;
    if (bagLines.length === 0) {
      setAppliedCouponCode(null);
      setCouponNotice(null);
      return;
    }
    const check = evaluateCoupon(appliedCoupon, bagLines, rawSubtotal);
    if (!check.available) {
      setCouponNotice(
        `Coupon ${appliedCoupon.code} was removed: ${check.unavailableReason}.`
      );
      setAppliedCouponCode(null);
    }
  }, [appliedCoupon, bagLines, rawSubtotal]);

  const totals = useMemo(
    () => calculateBagTotals(bagLines, appliedCoupon, deliverySlot),
    [bagLines, appliedCoupon, deliverySlot]
  );

  const addToBag = useCallback((productId: string, variantId: string, qty: number = 1) => {
    setBagItems((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === productId && item.variantId === variantId
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(10, next[idx].quantity + qty),
        };
        return next;
      }
      return [...prev, { productId, variantId, quantity: Math.min(10, qty) }];
    });
  }, []);

  const updateBagQuantity = useCallback(
    (productId: string, variantId: string, nextQuantity: number) => {
      setBagItems((prev) => {
        if (nextQuantity <= 0) {
          return prev.filter(
            (item) => !(item.productId === productId && item.variantId === variantId)
          );
        }
        return prev.map((item) =>
          item.productId === productId && item.variantId === variantId
            ? { ...item, quantity: Math.min(10, nextQuantity) }
            : item
        );
      });
    },
    []
  );

  const changeBagVariant = useCallback(
    (productId: string, oldVariantId: string, newVariantId: string) => {
      if (oldVariantId === newVariantId) return;
      setBagItems((prev) => {
        const source = prev.find(
          (i) => i.productId === productId && i.variantId === oldVariantId
        );
        if (!source) return prev;
        const targetExists = prev.find(
          (i) => i.productId === productId && i.variantId === newVariantId
        );
        if (targetExists) {
          return prev
            .filter((i) => !(i.productId === productId && i.variantId === oldVariantId))
            .map((i) =>
              i.productId === productId && i.variantId === newVariantId
                ? { ...i, quantity: Math.min(10, i.quantity + source.quantity) }
                : i
            );
        }
        return prev.map((i) =>
          i.productId === productId && i.variantId === oldVariantId
            ? { ...i, variantId: newVariantId }
            : i
        );
      });
    },
    []
  );

  const removeFromBag = useCallback((productId: string, variantId: string) => {
    setBagItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variantId === variantId))
    );
  }, []);

  const restoreBagItem = useCallback((item: BagItem) => {
    setBagItems((prev) => {
      const existing = prev.find(
        (i) => i.productId === item.productId && i.variantId === item.variantId
      );
      if (existing) {
        return prev.map((i) =>
          i.productId === item.productId && i.variantId === item.variantId
            ? { ...i, quantity: Math.min(10, i.quantity + item.quantity) }
            : i
        );
      }
      return [...prev, item];
    });
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

  const addAddress = useCallback((address: Omit<Address, 'id'>) => {
    const newAddr: Address = {
      ...address,
      id: `addr-${Date.now()}`,
    };
    setAddresses((prev) => [newAddr, ...prev]);
    setSelectedAddressId(newAddr.id);
    return newAddr;
  }, []);

  const applyCoupon = useCallback((code: string | null) => {
    setCouponNotice(null);
    setAppliedCouponCode(code);
  }, []);

  const completeOrderAndClearBag = useCallback((orderReceipt: OrderReceipt) => {
    setReceipt(orderReceipt);
    if (orderReceipt.status === 'success') {
      setBagItems([]);
      setAppliedCouponCode(null);
      setCouponNotice(null);
    }
    setScreen('success');
  }, []);

  const continueShopping = useCallback(() => {
    setBagItems([]);
    setAppliedCouponCode(null);
    setCouponNotice(null);
    setReceipt(null);
    setScreen('listing');
  }, []);

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? addresses[0],
    [addresses, selectedAddressId]
  );

  const hydrateFromCloud = useCallback(
    (cloud: {
      wishlistIds: string[];
      bagItems: BagItem[];
      addresses: Address[];
      selectedAddressId: string;
      lastPaymentMethod: PaymentMethodType;
      deliverySlot: DeliverySlot;
      appliedCouponCode: string | null;
    }) => {
      setWishlistIds(cloud.wishlistIds);
      setBagItems(cloud.bagItems);
      if (cloud.addresses.length > 0) {
        setAddresses(cloud.addresses);
      }
      if (cloud.selectedAddressId) {
        setSelectedAddressId(cloud.selectedAddressId);
      }
      setLastPaymentMethod(cloud.lastPaymentMethod);
      setDeliverySlot(cloud.deliverySlot);
      setAppliedCouponCode(cloud.appliedCouponCode);
    },
    []
  );

  return {
    screen,
    setScreen,
    bagItems,
    bagLines,
    totals,
    appliedCoupon,
    appliedCouponCode,
    applyCoupon,
    couponNotice,
    setCouponNotice,
    wishlistIds,
    toggleWishlist,
    addresses,
    selectedAddress,
    selectedAddressId,
    setSelectedAddressId,
    addAddress,
    lastPaymentMethod,
    setLastPaymentMethod,
    deliverySlot,
    setDeliverySlot,
    addToBag,
    updateBagQuantity,
    changeBagVariant,
    removeFromBag,
    restoreBagItem,
    receipt,
    completeOrderAndClearBag,
    continueShopping,
    hydrateFromCloud,
  };
}
