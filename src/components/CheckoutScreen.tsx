import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { ALL_INDIAN_BANKS, POPULAR_BANKS, SAVED_CARDS } from '../data/catalog';
import type {
  Address,
  BagLineResolved,
  BagTotals,
  Coupon,
  DeliverySlot,
  OrderReceipt,
  PaymentMethodType,
} from '../types/store';
import {
  createOrderId,
  detectCardNetwork,
  formatCardNumberGroups,
  formatExpiryInput,
  formatINR,
  isCodEligible,
  validateAddress,
  validateCardDetails,
  validateUPI,
} from '../utils/commerce';
import { BankLogo, CardNetworkLogo, CodLogo, UpiAppLogo } from './PaymentLogos';
import { ProductArtwork } from './ProductArtwork';

interface CheckoutScreenProps {
  lines: BagLineResolved[];
  totals: BagTotals;
  appliedCoupon: Coupon | null;
  addresses: Address[];
  selectedAddress: Address;
  onSelectAddress: (id: string) => void;
  onAddAddress: (addr: Omit<Address, 'id'>) => void;
  lastPaymentMethod: PaymentMethodType;
  onChangePaymentMethod: (method: PaymentMethodType) => void;
  deliverySlot: DeliverySlot;
  onChangeDeliverySlot: (slot: DeliverySlot) => void;
  onBackToBag: () => void;
  onOrderComplete: (receipt: OrderReceipt) => void;
  accountName?: string;
  accountPhone?: string;
}

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', suffix: '@okicici' },
  { id: 'phonepe', name: 'PhonePe', suffix: '@ybl' },
  { id: 'paytm', name: 'Paytm', suffix: '@paytm' },
] as const;

export const CheckoutScreen: React.FC<CheckoutScreenProps> = ({
  lines,
  totals,
  appliedCoupon,
  addresses,
  selectedAddress,
  onSelectAddress,
  onAddAddress,
  lastPaymentMethod,
  onChangePaymentMethod,
  deliverySlot,
  onChangeDeliverySlot,
  onBackToBag,
  onOrderComplete,
  accountName = '',
  accountPhone = '',
}) => {
  const codAllowed = isCodEligible(totals.amountPayable);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>(() =>
    lastPaymentMethod === 'cod' && !codAllowed ? 'upi' : lastPaymentMethod
  );

  // Sync if COD becomes ineligible while selected
  useEffect(() => {
    if (paymentMethod === 'cod' && !codAllowed) {
      setPaymentMethod('upi');
    }
  }, [codAllowed, paymentMethod]);

  const selectMethod = (m: PaymentMethodType) => {
    if (m === 'cod' && !codAllowed) return;
    setPaymentMethod(m);
    onChangePaymentMethod(m);
  };

  // Address switching / adding
  const [showAddressList, setShowAddressList] = useState(false);
  const [showAddAddressForm, setShowAddAddressForm] = useState(false);
  const [newAddr, setNewAddr] = useState<Omit<Address, 'id'>>({
    label: 'Home',
    fullName: accountName,
    phone: accountPhone,
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [addrErrors, setAddrErrors] = useState<
    Partial<Record<keyof Omit<Address, 'id'>, string>>
  >({});

  // Mobile summary collapsible
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // UPI state
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>('gpay');
  const [upiId, setUpiId] = useState('');
  const [upiTouched, setUpiTouched] = useState(false);

  // Card state (saved masked card vs new card)
  const [cardMode, setCardMode] = useState<'new' | string>('new');
  const [savedCardCvv, setSavedCardCvv] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState(accountName);
  const [cardTouched, setCardTouched] = useState(false);

  // Net banking state
  const [selectedBank, setSelectedBank] = useState<string>('HDFC Bank');

  // Processing lock
  const [isProcessing, setIsProcessing] = useState(false);
  const processingLockRef = useRef(false);

  const upiValidation = useMemo(() => validateUPI(upiId), [upiId]);
  const cardNetwork = useMemo(() => detectCardNetwork(cardNumber), [cardNumber]);
  const cardValidation = useMemo(
    () =>
      validateCardDetails({
        number: cardNumber,
        expiry: cardExpiry,
        cvv: cardCvv,
        name: cardName,
      }),
    [cardNumber, cardExpiry, cardCvv, cardName]
  );

  const isSelectedPaymentValid = useMemo(() => {
    if (lines.length === 0 || !selectedAddress) return false;
    if (paymentMethod === 'upi') {
      return upiValidation.valid;
    }
    if (paymentMethod === 'card') {
      if (cardMode !== 'new') {
        return /^\d{3}$/.test(savedCardCvv.trim());
      }
      return cardValidation.valid;
    }
    if (paymentMethod === 'netbanking') {
      return selectedBank.trim().length > 0;
    }
    if (paymentMethod === 'cod') {
      return codAllowed;
    }
    return false;
  }, [
    lines.length,
    selectedAddress,
    paymentMethod,
    upiValidation.valid,
    cardMode,
    savedCardCvv,
    cardValidation.valid,
    selectedBank,
    codAllowed,
  ]);

  const handleSaveNewAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateAddress(newAddr);
    if (!res.valid) {
      setAddrErrors(res.errors);
      return;
    }
    onAddAddress(newAddr);
    setAddrErrors({});
    setShowAddAddressForm(false);
    setShowAddressList(false);
    setNewAddr({
      label: 'Home',
      fullName: '',
      phone: '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
    });
  };

  const getEstimatedDeliveryLabel = (): { date: string; slotLabel: string } => {
    const base = new Date();
    const daysToAdd = deliverySlot === 'express' ? 1 : 3;
    base.setDate(base.getDate() + daysToAdd);
    const dateStr = base.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    if (deliverySlot === 'express') {
      return { date: `${dateStr} by 8:00 PM`, slotLabel: 'Express Priority' };
    }
    if (deliverySlot === 'evening') {
      return { date: `${dateStr}, 6:00 PM – 9:00 PM`, slotLabel: 'Evening Delivery Window' };
    }
    return { date: `${dateStr}`, slotLabel: 'Standard Studio Courier' };
  };

  const handlePaySubmit = () => {
    if (!isSelectedPaymentValid || processingLockRef.current || isProcessing) return;
    processingLockRef.current = true;
    setIsProcessing(true);

    let methodLabel = '';
    let shouldFail = false;
    let failureReason = '';

    if (paymentMethod === 'upi') {
      const appName = UPI_APPS.find((a) => a.id === selectedUpiApp)?.name ?? 'UPI';
      methodLabel = `${appName} · ${upiId.trim()}`;
      if (upiId.trim().toLowerCase() === 'fail@upi') {
        shouldFail = true;
        failureReason =
          'Transaction declined by issuing bank (simulated failure for fail@upi). No amount was debited.';
      }
    } else if (paymentMethod === 'card') {
      if (cardMode !== 'new') {
        const saved = SAVED_CARDS.find((c) => c.id === cardMode);
        methodLabel = saved ? `${saved.network} •••• ${saved.last4}` : 'Saved Card';
      } else {
        const digits = cardNumber.replace(/\D/g, '');
        const last4 = digits.slice(-4);
        const net = cardNetwork === 'Unknown' ? 'Card' : cardNetwork;
        methodLabel = `${net} •••• ${last4}`;
        if (last4 === '0000') {
          shouldFail = true;
          failureReason =
            'Card authorization declined by issuer (simulated failure for card ending in 0000).';
        }
      }
    } else if (paymentMethod === 'netbanking') {
      methodLabel = `Net Banking · ${selectedBank}`;
    } else {
      methodLabel = 'Cash on Delivery (Pay at doorstep)';
    }

    const deliveryMeta = getEstimatedDeliveryLabel();

    window.setTimeout(() => {
      const receipt: OrderReceipt = {
        orderId: createOrderId(Date.now()),
        status: shouldFail ? 'failed' : 'success',
        failureReason: shouldFail ? failureReason : undefined,
        placedAtIso: new Date().toISOString(),
        estimatedDelivery: deliveryMeta.date,
        deliverySlotLabel: deliveryMeta.slotLabel,
        address: selectedAddress,
        paymentMethodLabel: methodLabel,
        paymentMethodType: paymentMethod,
        items: lines,
        totals,
        appliedCouponCode: appliedCoupon?.code ?? null,
      };
      processingLockRef.current = false;
      setIsProcessing(false);
      onOrderComplete(receipt);
    }, 1150);
  };

  const payButtonText =
    paymentMethod === 'cod'
      ? `Place COD Order · ${formatINR(totals.amountPayable)}`
      : `Pay ${formatINR(totals.amountPayable)}`;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-12 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToBag}
            disabled={isProcessing}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#595951] hover:text-[#191914] underline underline-offset-4 mb-1 cursor-pointer disabled:opacity-50 min-h-[44px] px-1 -ml-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Bag</span>
          </button>
          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-[-0.045em] text-[#191914]">
            Checkout &amp; Payment
          </h1>
          <p className="text-sm text-[#595951] mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#176342] shrink-0" aria-hidden="true" />
            <span>Simulated encrypted checkout · No real card or bank details are stored</span>
          </p>
        </div>
      </div>

      {/* Mobile Sticky Collapsible Order Summary */}
      <div className="lg:hidden sticky top-[72px] z-30 bg-white/95 backdrop-blur-md border border-[#CBC9BE] rounded-2xl overflow-hidden shadow-sm">
        <button
          type="button"
          aria-expanded={mobileSummaryOpen}
          onClick={() => setMobileSummaryOpen((v) => !v)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-sm font-semibold text-[#191914] cursor-pointer min-h-[44px]"
        >
          <span className="flex items-center gap-2">
            <span>
              Order Summary ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})
            </span>
            {mobileSummaryOpen ? (
              <ChevronUp className="w-4 h-4 text-[#595951]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#595951]" aria-hidden="true" />
            )}
          </span>
          <span className="font-mono font-bold tabular-nums">
            {formatINR(totals.amountPayable)}
          </span>
        </button>

        {mobileSummaryOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-[#CBC9BE] space-y-3 text-xs">
            {lines.map((l) => (
              <div
                key={`${l.product.id}-${l.variant.id}`}
                className="flex items-center justify-between gap-2"
              >
                <span className="text-[#595951] truncate">
                  {l.quantity} × {l.product.name} ({l.variant.label})
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#191914] shrink-0">
                  {formatINR(l.linePrice)}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-[#ECE9DE] space-y-1.5">
              <div className="flex justify-between text-[#595951]">
                <span>Total MRP</span>
                <span className="font-mono tabular-nums">{formatINR(totals.totalMrp)}</span>
              </div>
              <div className="flex justify-between text-[#176342] font-semibold">
                <span>Discounts</span>
                <span className="font-mono tabular-nums">
                  {formatINR(-(totals.productDiscount + totals.couponDiscount))}
                </span>
              </div>
              <div className="flex justify-between text-[#595951]">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">
                  {totals.deliveryFee === 0 ? 'FREE' : formatINR(totals.deliveryFee)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Column Checkout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Address, Delivery Slot, Payment Methods */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Delivery Address */}
          <section
            aria-label="Delivery address"
            className="bg-white border border-[#CBC9BE] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF5030]" aria-hidden="true" />
                <h2 className="font-display font-extrabold text-lg tracking-[-0.03em] text-[#191914]">
                  Delivery Address
                </h2>
              </div>
              <div className="flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddressList((v) => !v);
                    setShowAddAddressForm(false);
                  }}
                  className="font-semibold text-[#191914] underline underline-offset-4 cursor-pointer min-h-[44px] px-2"
                >
                  {showAddressList ? 'Close' : 'Change'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddAddressForm((v) => !v);
                    setShowAddressList(false);
                  }}
                  className="inline-flex items-center gap-1 font-bold text-[#191914] hover:text-[#FF5030] underline underline-offset-4 cursor-pointer min-h-[44px] px-2 -mr-2"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add New</span>
                </button>
              </div>
            </div>

            {/* Active Address Card */}
            {!showAddressList && !showAddAddressForm && selectedAddress && (
              <div className="p-4 bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#191914]">
                    {selectedAddress.fullName}
                  </span>
                  <span className="font-mono text-xs text-[#595951]">· {selectedAddress.label}</span>
                </div>
                <p className="text-[#595951] text-xs sm:text-sm">
                  {selectedAddress.line1}
                  {selectedAddress.line2 ? `, ${selectedAddress.line2}` : ''}
                </p>
                <p className="text-[#595951] text-xs sm:text-sm">
                  {selectedAddress.city}, {selectedAddress.state} —{' '}
                  <span className="font-mono font-semibold">{selectedAddress.pincode}</span>
                </p>
                <p className="text-xs text-[#595951] pt-1 font-mono">
                  +91 {selectedAddress.phone}
                </p>
              </div>
            )}

            {/* Saved Addresses Switcher */}
            {showAddressList && (
              <div className="space-y-2.5">
                {addresses.map((addr) => {
                  const active = addr.id === selectedAddress.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        onSelectAddress(addr.id);
                        setShowAddressList(false);
                      }}
                      className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#191914] bg-[#E1FA5A]/30'
                          : 'border-[#CBC9BE] hover:border-[#191914]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#191914]">
                          {addr.fullName} · {addr.label}
                        </span>
                        {active && <Check className="w-4 h-4 text-[#176342]" aria-hidden="true" />}
                      </div>
                      <p className="text-xs text-[#595951] mt-1">
                        {addr.line1}, {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Add New Address Form */}
            {showAddAddressForm && (
              <form
                onSubmit={handleSaveNewAddress}
                className="space-y-3 pt-2 border-t border-[#ECE9DE]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="addr-name"
                      className="block text-xs font-bold text-[#191914] mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="addr-name"
                      type="text"
                      autoComplete="name"
                      enterKeyHint="next"
                      value={newAddr.fullName}
                      onChange={(e) =>
                        setNewAddr((p) => ({ ...p, fullName: e.target.value }))
                      }
                      placeholder="e.g. Aarav Sharma"
                      className="w-full px-3.5 py-2 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                    />
                    {addrErrors.fullName && (
                      <p className="text-xs font-medium text-[#AF2411] mt-1">{addrErrors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="addr-phone"
                      className="block text-xs font-bold text-[#191914] mb-1"
                    >
                      10-Digit Mobile
                    </label>
                    <input
                      id="addr-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      enterKeyHint="next"
                      maxLength={10}
                      value={newAddr.phone}
                      onChange={(e) =>
                        setNewAddr((p) => ({
                          ...p,
                          phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                        }))
                      }
                      placeholder="9876543210"
                      className="w-full px-3.5 py-2 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                    />
                    {addrErrors.phone && (
                      <p className="text-xs font-medium text-[#AF2411] mt-1">{addrErrors.phone}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="addr-line1"
                    className="block text-xs font-bold text-[#191914] mb-1"
                  >
                    House / Flat / Street Address
                  </label>
                  <input
                    id="addr-line1"
                    type="text"
                    autoComplete="street-address"
                    enterKeyHint="next"
                    value={newAddr.line1}
                    onChange={(e) => setNewAddr((p) => ({ ...p, line1: e.target.value }))}
                    placeholder="18, Koregaon Park Lane 4"
                    className="w-full px-3.5 py-2 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                  />
                  {addrErrors.line1 && (
                    <p className="text-xs font-medium text-[#AF2411] mt-1">{addrErrors.line1}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="addr-city"
                      className="block text-xs font-bold text-[#191914] mb-1"
                    >
                      City
                    </label>
                    <input
                      id="addr-city"
                      type="text"
                      autoComplete="address-level2"
                      enterKeyHint="next"
                      value={newAddr.city}
                      onChange={(e) => setNewAddr((p) => ({ ...p, city: e.target.value }))}
                      placeholder="Pune"
                      className="w-full px-3.5 py-2 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                    />
                    {addrErrors.city && (
                      <p className="text-xs font-medium text-[#AF2411] mt-1">{addrErrors.city}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="addr-state"
                      className="block text-xs font-bold text-[#191914] mb-1"
                    >
                      State
                    </label>
                    <input
                      id="addr-state"
                      type="text"
                      autoComplete="address-level1"
                      enterKeyHint="next"
                      value={newAddr.state}
                      onChange={(e) => setNewAddr((p) => ({ ...p, state: e.target.value }))}
                      placeholder="Maharashtra"
                      className="w-full px-3.5 py-2 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                    />
                    {addrErrors.state && (
                      <p className="text-xs font-medium text-[#AF2411] mt-1">{addrErrors.state}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="addr-pin"
                      className="block text-xs font-bold text-[#191914] mb-1"
                    >
                      PIN Code
                    </label>
                    <input
                      id="addr-pin"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      enterKeyHint="done"
                      maxLength={6}
                      value={newAddr.pincode}
                      onChange={(e) =>
                        setNewAddr((p) => ({
                          ...p,
                          pincode: e.target.value.replace(/\D/g, '').slice(0, 6),
                        }))
                      }
                      placeholder="411001"
                      className="w-full px-3.5 py-2 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                    />
                    {addrErrors.pincode && (
                      <p className="text-xs font-medium text-[#AF2411] mt-1">{addrErrors.pincode}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddAddressForm(false)}
                    className="px-4 py-2 text-xs font-semibold text-[#595951] hover:text-[#191914] cursor-pointer min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#191914] text-[#F8F6EF] text-xs font-bold rounded-full hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] transition-all cursor-pointer min-h-[44px]"
                  >
                    Save &amp; Use Address
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* 2. Delivery Slot Picker */}
          <section
            aria-label="Delivery slot"
            className="bg-white border border-[#CBC9BE] rounded-2xl p-5 sm:p-6 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#FF5030]" aria-hidden="true" />
              <h2 className="font-display font-extrabold text-lg tracking-[-0.03em] text-[#191914]">
                Delivery Speed &amp; Slot
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'standard',
                    title: 'Standard',
                    sub: '2–4 business days',
                    cost: totals.hasFreeDelivery ? 'Free' : '₹49',
                  },
                  {
                    id: 'evening',
                    title: 'Evening Slot',
                    sub: '6 PM – 9 PM delivery',
                    cost: totals.hasFreeDelivery ? 'Free' : '₹49',
                  },
                  {
                    id: 'express',
                    title: 'Express Priority',
                    sub: 'Tomorrow by 8 PM',
                    cost: '+₹99',
                  },
                ] as const
              ).map((slot) => {
                const active = deliverySlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => onChangeDeliverySlot(slot.id)}
                    aria-pressed={active}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#191914] bg-[#E1FA5A]/35 shadow-[0_2px_0_#191914]'
                        : 'border-[#CBC9BE] hover:border-[#191914] hover:bg-[#F8F6EF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#191914]">
                      <span>{slot.title}</span>
                      <span className="font-mono text-[#176342]">{slot.cost}</span>
                    </div>
                    <p className="text-[11px] text-[#595951] mt-1">{slot.sub}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Payment Methods */}
          <section
            aria-label="Payment method"
            className="bg-white border border-[#CBC9BE] rounded-2xl p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#176342]" aria-hidden="true" />
                <h2 className="font-display font-extrabold text-lg tracking-[-0.03em] text-[#191914]">
                  Payment Method
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#595951]">
                256-bit simulated gateway
              </span>
            </div>

            {/* Method Selector Tabs */}
            <div
              role="tablist"
              aria-label="Choose payment method"
              className="grid grid-cols-2 md:grid-cols-4 gap-2"
            >
              {(
                [
                  { id: 'upi', label: 'UPI', icon: Smartphone },
                  { id: 'card', label: 'Card', icon: CreditCard },
                  { id: 'netbanking', label: 'Net Banking', icon: Building2 },
                  { id: 'cod', label: 'Cash on Delivery', icon: Banknote },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = paymentMethod === id;
                const disabled = id === 'cod' && !codAllowed;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    disabled={disabled}
                    onClick={() => selectMethod(id)}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-full border text-xs font-bold transition-all min-h-[44px] whitespace-nowrap ${
                      disabled
                        ? 'bg-[#EFECE0] border-[#CBC9BE] text-[#737268] cursor-not-allowed'
                        : active
                          ? 'bg-[#191914] border-[#191914] text-[#F8F6EF] cursor-pointer shadow-[0_2px_0_#FF5030]'
                          : 'bg-white border-[#98978E] text-[#191914] hover:bg-[#E1FA5A] cursor-pointer'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {!codAllowed && (
              <p className="text-xs text-[#595951]">
                Cash on Delivery is available only for orders under ₹5,000. Your total is{' '}
                <span className="font-mono font-bold text-[#191914]">
                  {formatINR(totals.amountPayable)}
                </span>
                .
              </p>
            )}

            {/* Panel 1: UPI */}
            {paymentMethod === 'upi' && (
              <div role="tabpanel" className="space-y-4 pt-2 border-t border-[#ECE9DE]">
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-[#191914]">
                    Preferred UPI App
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {UPI_APPS.map((app) => {
                      const active = selectedUpiApp === app.id;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => {
                            setSelectedUpiApp(app.id);
                            if (!upiId.trim()) {
                              setUpiId(`rhea${app.suffix}`);
                            }
                          }}
                          className={`px-3.5 py-2.5 rounded-full border text-xs font-bold transition-all cursor-pointer min-h-[44px] inline-flex items-center justify-center gap-2 active:scale-[0.98] ${
                            active
                              ? 'border-[#191914] bg-[#E1FA5A] text-[#191914]'
                              : 'border-[#98978E] bg-white text-[#191914] hover:bg-[#F8F6EF]'
                          }`}
                        >
                          <UpiAppLogo appId={app.id} />
                          <span>{app.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="upi-id-input"
                    className="block text-xs font-bold text-[#191914]"
                  >
                    Enter UPI ID
                  </label>
                  <input
                    id="upi-id-input"
                    type="text"
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                      if (!upiTouched) setUpiTouched(true);
                    }}
                    onBlur={() => setUpiTouched(true)}
                    placeholder="yourname@okicici (try fail@upi to test failure)"
                    className="w-full px-3.5 py-2.5 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg text-[#191914] placeholder:font-sans placeholder:text-[#737268] min-h-[44px]"
                  />
                  {upiTouched && upiValidation.error && (
                    <p role="alert" className="text-xs font-semibold text-[#AF2411]">
                      {upiValidation.error}
                    </p>
                  )}
                  <p className="text-[11px] text-[#595951]">
                    Tip: Enter <span className="font-mono font-semibold">fail@upi</span> to preview
                    the simulated payment decline &amp; retry screen.
                  </p>
                </div>
              </div>
            )}

            {/* Panel 2: Card */}
            {paymentMethod === 'card' && (
              <div role="tabpanel" className="space-y-4 pt-2 border-t border-[#ECE9DE]">
                {/* Saved Masked Cards */}
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-[#191914]">
                    Saved Cards
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SAVED_CARDS.map((card) => {
                      const active = cardMode === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => {
                            setCardMode(card.id);
                            setSavedCardCvv('');
                          }}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#191914] bg-[#E1FA5A]/35 shadow-[0_2px_0_#191914]'
                              : 'border-[#CBC9BE] hover:border-[#191914]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#191914]">
                            <span>{card.label}</span>
                            <CardNetworkLogo network={card.network} />
                          </div>
                          <div className="font-mono text-xs text-[#595951] mt-1">
                            •••• •••• •••• {card.last4} · Exp {card.expiry}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {cardMode !== 'new' && (
                    <div className="flex items-end justify-between gap-4 pt-2">
                      <div className="w-36">
                        <label
                          htmlFor="saved-card-cvv"
                          className="block text-xs font-bold text-[#191914] mb-1"
                        >
                          Confirm CVV
                        </label>
                        <input
                          id="saved-card-cvv"
                          type="password"
                          inputMode="numeric"
                          enterKeyHint="done"
                          maxLength={3}
                          value={savedCardCvv}
                          onChange={(e) =>
                            setSavedCardCvv(e.target.value.replace(/\D/g, '').slice(0, 3))
                          }
                          placeholder="123"
                          className="w-full px-3 py-2 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setCardMode('new')}
                        className="text-xs font-bold text-[#191914] hover:text-[#FF5030] underline underline-offset-4 cursor-pointer min-h-[44px] px-2"
                      >
                        + Use a new card instead
                      </button>
                    </div>
                  )}
                </div>

                {/* New Card Form */}
                {cardMode === 'new' && (
                  <div className="space-y-3 pt-2 border-t border-[#ECE9DE]">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="card-number-input"
                          className="text-xs font-bold text-[#191914]"
                        >
                          Card Number
                        </label>
                        <span
                          data-testid="card-network-badge"
                          className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#191914]"
                        >
                          {cardNetwork === 'Unknown' ? (
                            <>
                              <CardNetworkLogo network="Visa" />
                              <CardNetworkLogo network="Mastercard" />
                              <CardNetworkLogo network="RuPay" />
                            </>
                          ) : (
                            <>
                              <CardNetworkLogo network={cardNetwork} />
                              <span>{cardNetwork} detected</span>
                            </>
                          )}
                        </span>
                      </div>
                      <input
                        id="card-number-input"
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        enterKeyHint="next"
                        value={cardNumber}
                        onChange={(e) => {
                          setCardNumber(formatCardNumberGroups(e.target.value));
                          setCardTouched(true);
                        }}
                        placeholder="4111 1111 1111 1111"
                        className="w-full px-3.5 py-2.5 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg text-[#191914] min-h-[44px]"
                      />
                      {cardTouched && cardValidation.errors.number && (
                        <p className="text-xs font-semibold text-[#AF2411] mt-1">
                          {cardValidation.errors.number}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="card-expiry-input"
                          className="block text-xs font-bold text-[#191914] mb-1"
                        >
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="card-expiry-input"
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          enterKeyHint="next"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => {
                            setCardExpiry(formatExpiryInput(e.target.value));
                            setCardTouched(true);
                          }}
                          placeholder="08/28"
                          className="w-full px-3.5 py-2.5 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                        />
                        {cardTouched && cardValidation.errors.expiry && (
                          <p className="text-xs font-semibold text-[#AF2411] mt-1">
                            {cardValidation.errors.expiry}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="card-cvv-input"
                          className="block text-xs font-bold text-[#191914] mb-1"
                        >
                          CVV
                        </label>
                        <input
                          id="card-cvv-input"
                          type="password"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          enterKeyHint="next"
                          maxLength={3}
                          value={cardCvv}
                          onChange={(e) => {
                            setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 3));
                            setCardTouched(true);
                          }}
                          placeholder="424"
                          className="w-full px-3.5 py-2.5 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                        />
                        {cardTouched && cardValidation.errors.cvv && (
                          <p className="text-xs font-semibold text-[#AF2411] mt-1">
                            {cardValidation.errors.cvv}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="card-name-input"
                        className="block text-xs font-bold text-[#191914] mb-1"
                      >
                        Name on Card
                      </label>
                      <input
                        id="card-name-input"
                        type="text"
                        autoComplete="cc-name"
                        enterKeyHint="done"
                        value={cardName}
                        onChange={(e) => {
                          setCardName(e.target.value);
                          setCardTouched(true);
                        }}
                        placeholder="Rhea Kapoor"
                        className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-lg min-h-[44px]"
                      />
                      {cardTouched && cardValidation.errors.name && (
                        <p className="text-xs font-semibold text-[#AF2411] mt-1">
                          {cardValidation.errors.name}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Panel 3: Net Banking */}
            {paymentMethod === 'netbanking' && (
              <div role="tabpanel" className="space-y-4 pt-2 border-t border-[#ECE9DE]">
                <div className="space-y-2">
                  <span className="block text-xs font-bold text-[#191914]">
                    Popular Banks
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {POPULAR_BANKS.map((bank) => {
                      const active = selectedBank === bank.name;
                      return (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => setSelectedBank(bank.name)}
                          className={`px-3 py-2.5 rounded-full border text-xs font-bold transition-all cursor-pointer min-h-[44px] text-left flex items-center justify-between gap-2 active:scale-[0.98] ${
                            active
                              ? 'border-[#191914] bg-[#E1FA5A] text-[#191914]'
                              : 'border-[#98978E] bg-white text-[#191914] hover:bg-[#F8F6EF]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <BankLogo bankName={bank.name} />
                            <span className="truncate">{bank.name}</span>
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-[#176342] shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="all-banks-select"
                    className="block text-xs font-bold text-[#191914] mb-1"
                  >
                    Or choose from all banks
                  </label>
                  <select
                    id="all-banks-select"
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-base sm:text-sm font-medium bg-[#F8F6EF] border border-[#CBC9BE] rounded-full text-[#191914] min-h-[44px] cursor-pointer"
                  >
                    {ALL_INDIAN_BANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Panel 4: Cash on Delivery */}
            {paymentMethod === 'cod' && (
              <div role="tabpanel" className="pt-3 border-t border-[#ECE9DE] flex items-start gap-3 text-sm">
                <CodLogo />
                <div className="space-y-1">
                  <p className="font-bold text-[#191914]">
                    Pay via cash or UPI QR when your order arrives.
                  </p>
                  <p className="text-xs text-[#595951]">
                    No extra COD handling fee. Eligible on orders under ₹5,000.
                  </p>
                </div>
              </div>
            )}

            {/* Mobile In-Flow Pay Action (attached directly with Payment Method) */}
            <div className="lg:hidden pt-4 border-t border-[#CBC9BE] space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#595951] font-medium">Amount Payable</span>
                <span className="font-mono font-bold text-base text-[#191914] tabular-nums">
                  {formatINR(totals.amountPayable)}
                </span>
              </div>
              <button
                type="button"
                disabled={!isSelectedPaymentValid || isProcessing}
                onClick={handlePaySubmit}
                data-testid="mobile-pay-button"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#FF5030] hover:bg-[#E1FA5A] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#191914] disabled:bg-[#E6E3D7] disabled:text-[#737268] disabled:transform-none disabled:shadow-none text-[#191914] text-sm font-bold rounded-full transition-all cursor-pointer disabled:cursor-not-allowed min-h-[48px] active:scale-[0.98]"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Verifying payment...</span>
                  </>
                ) : (
                  <span>{payButtonText}</span>
                )}
              </button>
              {!isSelectedPaymentValid && !isProcessing && (
                <p className="text-xs text-center text-[#595951]">
                  Complete valid payment details above to enable payment.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Order Summary (Desktop) */}
        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#CBC9BE] rounded-2xl p-6 space-y-5">
          <h2 className="font-display font-extrabold text-xl tracking-[-0.03em] text-[#191914]">
            Order Summary
          </h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {lines.map((line) => (
              <div
                key={`${line.product.id}-${line.variant.id}`}
                className="flex items-center gap-3"
              >
                <div className="w-14 aspect-[4/3] rounded-lg border border-[#CBC9BE] bg-[#EFECE0] overflow-hidden shrink-0">
                  <ProductArtwork
                    shape={line.product.artwork}
                    primaryHex={line.variant.swatchHex}
                    accentHex={line.variant.accentHex}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#191914] truncate">
                    {line.product.name}
                  </p>
                  <p className="text-xs text-[#595951]">
                    {line.variant.label} · Qty {line.quantity}
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-[#191914] tabular-nums shrink-0">
                  {formatINR(line.linePrice)}
                </span>
              </div>
            ))}
          </div>

          <dl className="space-y-2.5 pt-4 border-t border-[#CBC9BE] text-sm">
            <div className="flex justify-between">
              <dt className="text-[#595951]">Total MRP</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#191914]">
                {formatINR(totals.totalMrp)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#595951]">Catalog Discount</dt>
              <dd className="font-mono tabular-nums font-bold text-[#176342]">
                {totals.productDiscount > 0 ? formatINR(-totals.productDiscount) : '₹0'}
              </dd>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between">
                <dt className="text-[#595951]">Coupon ({appliedCoupon.code})</dt>
                <dd className="font-mono tabular-nums font-bold text-[#176342]">
                  {formatINR(-totals.couponDiscount)}
                </dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#595951]">Delivery</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#191914]">
                {totals.deliveryFee === 0 ? (
                  <span className="text-[#176342] font-bold">FREE</span>
                ) : (
                  formatINR(totals.deliveryFee)
                )}
              </dd>
            </div>

            <div className="pt-3 border-t border-[#CBC9BE] flex items-center justify-between text-base font-bold text-[#191914]">
              <dt>Final Amount Payable</dt>
              <dd data-testid="checkout-payable" className="font-mono text-xl tabular-nums">
                {formatINR(totals.amountPayable)}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={!isSelectedPaymentValid || isProcessing}
            onClick={handlePaySubmit}
            data-testid="desktop-pay-button"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#FF5030] hover:bg-[#E1FA5A] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#191914] disabled:bg-[#E6E3D7] disabled:text-[#737268] disabled:transform-none disabled:shadow-none text-[#191914] text-sm font-bold rounded-full transition-all cursor-pointer disabled:cursor-not-allowed min-h-[48px]"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Verifying payment...</span>
              </>
            ) : (
              <span>{payButtonText}</span>
            )}
          </button>

          {!isSelectedPaymentValid && !isProcessing && (
            <p className="text-xs text-center text-[#595951]">
              Complete valid payment details above to enable payment.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
};
