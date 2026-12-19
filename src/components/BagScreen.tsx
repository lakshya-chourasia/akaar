import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Minus,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { COUPONS } from '../data/catalog';
import type { BagItem, BagLineResolved, BagTotals, Coupon } from '../types/store';
import { evaluateCoupon, formatINR } from '../utils/commerce';
import { ProductArtwork } from './ProductArtwork';

interface BagScreenProps {
  lines: BagLineResolved[];
  totals: BagTotals;
  appliedCoupon: Coupon | null;
  couponNotice: string | null;
  onDismissCouponNotice: () => void;
  onUpdateQuantity: (productId: string, variantId: string, nextQty: number) => void;
  onChangeVariant: (productId: string, oldVariantId: string, newVariantId: string) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onRestoreItem: (item: BagItem) => void;
  onMoveToWishlist: (productId: string, variantId: string) => void;
  onRemoveCoupon: () => void;
  onGoToCoupons: () => void;
  onGoToCheckout: () => void;
  onBackToCatalog: () => void;
}

export const BagScreen: React.FC<BagScreenProps> = ({
  lines,
  totals,
  appliedCoupon,
  couponNotice,
  onDismissCouponNotice,
  onUpdateQuantity,
  onChangeVariant,
  onRemoveItem,
  onRestoreItem,
  onMoveToWishlist,
  onRemoveCoupon,
  onGoToCoupons,
  onGoToCheckout,
  onBackToCatalog,
}) => {
  const [undoStack, setUndoStack] = useState<{ item: BagItem; name: string } | null>(null);

  const availableCouponsCount = COUPONS.filter(
    (c) => evaluateCoupon(c, lines, totals.subtotal).available
  ).length;

  const handleRemoveWithUndo = (line: BagLineResolved) => {
    const snapshot: BagItem = {
      productId: line.product.id,
      variantId: line.variant.id,
      quantity: line.quantity,
    };
    onRemoveItem(line.product.id, line.variant.id);
    setUndoStack({ item: snapshot, name: line.product.name });
  };

  const handleUndo = () => {
    if (!undoStack) return;
    onRestoreItem(undoStack.item);
    setUndoStack(null);
  };

  if (lines.length === 0) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {undoStack && (
          <div
            role="status"
            className="bg-[#191914] text-[#F8F6EF] px-4 py-3 rounded-2xl flex items-center justify-between gap-4 text-sm shadow-lg"
          >
            <span>
              Removed <strong>{undoStack.name}</strong> from your bag.
            </span>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 text-[#E1FA5A] hover:underline font-bold cursor-pointer whitespace-nowrap min-h-[44px] px-2"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
          </div>
        )}

        <div
          data-testid="empty-bag-state"
          className="bg-white border border-[#CBC9BE] rounded-2xl py-20 px-6 text-center space-y-5"
        >
          <div
            className="w-20 h-20 mx-auto rounded-full vinyl-ring-mark shadow-md"
            aria-hidden="true"
          />
          <div className="space-y-2">
            <h1 className="font-display font-black text-2xl sm:text-3xl tracking-[-0.04em] text-[#191914]">
              Your shopping bag is empty
            </h1>
            <p className="text-sm text-[#595951] max-w-md mx-auto">
              Add studio audio gear, lighting, or desk objects from the catalog. Orders above ₹999
              qualify for complimentary delivery.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-sm font-bold rounded-full transition-all cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Continue Shopping</span>
          </button>
        </div>
      </div>
    );
  }

  const freeDeliveryProgress = Math.min(
    100,
    Math.round((totals.subtotal / (totals.freeDeliveryThreshold + 1)) * 100)
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-10 space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-[-0.045em] text-[#191914]">
            Shopping Bag
          </h1>
          <p className="text-sm text-[#595951] mt-0.5">
            <span className="font-mono tabular-nums font-bold text-[#191914]">
              {totals.itemCount}
            </span>{' '}
            {totals.itemCount === 1 ? 'object' : 'objects'} selected · Saved across refreshes
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#595951] hover:text-[#191914] underline underline-offset-4 cursor-pointer min-h-[44px] px-2 -mr-2"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Add more objects</span>
        </button>
      </div>

      {/* Notifications: Undo / Auto Coupon Removal */}
      {undoStack && (
        <div
          role="status"
          className="bg-[#191914] text-[#F8F6EF] px-4 py-2 rounded-2xl flex items-center justify-between gap-4 text-sm shadow-lg"
        >
          <span>
            Removed <strong>{undoStack.name}</strong> from your bag.
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 text-[#E1FA5A] hover:underline font-bold cursor-pointer whitespace-nowrap min-h-[44px] px-2"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              aria-label="Dismiss undo notice"
              onClick={() => setUndoStack(null)}
              className="text-[#CBC9BE] hover:text-[#F8F6EF] cursor-pointer w-11 h-11 flex items-center justify-center -mr-2"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {couponNotice && (
        <div
          role="status"
          className="bg-[#E1FA5A] border border-[#191914]/20 text-[#191914] px-4 py-3 rounded-2xl flex items-center justify-between gap-4 text-sm font-semibold"
        >
          <span>{couponNotice}</span>
          <button
            type="button"
            onClick={onDismissCouponNotice}
            aria-label="Dismiss coupon notice"
            className="text-[#191914] hover:opacity-70 cursor-pointer w-11 h-11 flex items-center justify-center -mr-2"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Free Delivery Bar + Bag Items */}
        <div className="lg:col-span-7 space-y-4">
          {/* Side B Signature Acid-Lime Free Delivery Banner */}
          <div className="bg-[#E1FA5A] border border-[#191914]/15 rounded-2xl p-4 space-y-2.5 text-[#191914]">
            <div className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2.5">
                {totals.hasFreeDelivery ? (
                  <CheckCircle2 className="w-4 h-4 text-[#176342] shrink-0" aria-hidden="true" />
                ) : (
                  <Truck className="w-4 h-4 text-[#191914] shrink-0" aria-hidden="true" />
                )}
                <span className="font-bold">
                  {totals.hasFreeDelivery
                    ? '✓ Free delivery unlocked (saved ₹49)'
                    : `Add ${formatINR(totals.amountForFreeDelivery)} more for free delivery`}
                </span>
              </div>
              <span className="font-mono text-xs font-bold text-[#191914] tabular-nums shrink-0">
                {totals.hasFreeDelivery ? '₹0 fee' : '₹49 fee'}
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#191914]/15 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  totals.hasFreeDelivery ? 'bg-[#176342]' : 'bg-[#191914]'
                }`}
                style={{ width: `${freeDeliveryProgress}%` }}
              />
            </div>
          </div>

          {/* Items List */}
          <div className="bg-white border border-[#CBC9BE] rounded-2xl divide-y divide-[#CBC9BE]">
            {lines.map((line) => (
              <div
                key={`${line.product.id}-${line.variant.id}`}
                data-testid={`bag-item-${line.product.id}`}
                className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5"
              >
                <div className="w-full sm:w-32 aspect-[4/3] rounded-xl overflow-hidden border border-[#CBC9BE] bg-[#EFECE0] shrink-0">
                  <ProductArtwork
                    shape={line.product.artwork}
                    primaryHex={line.variant.swatchHex}
                    accentHex={line.variant.accentHex}
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between gap-3 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="font-mono text-[11px] text-[#595951] uppercase tracking-[0.06em] font-bold">
                        {line.product.brand} · {line.product.category}
                      </div>
                      <h2 className="font-display font-bold text-base sm:text-lg tracking-[-0.025em] text-[#191914]">
                        {line.product.name}
                      </h2>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-base text-[#191914] tabular-nums">
                        {formatINR(line.linePrice)}
                      </div>
                      {line.lineMrp > line.linePrice && (
                        <div className="font-mono text-xs text-[#737268] line-through tabular-nums">
                          {formatINR(line.lineMrp)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Variant Switcher & Quantity Stepper */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`variant-${line.product.id}-${line.variant.id}`}
                        className="text-xs font-medium text-[#595951]"
                      >
                        Finish:
                      </label>
                      <select
                        id={`variant-${line.product.id}-${line.variant.id}`}
                        value={line.variant.id}
                        onChange={(e) =>
                          onChangeVariant(line.product.id, line.variant.id, e.target.value)
                        }
                        className="px-3 py-1.5 text-base sm:text-xs font-semibold bg-[#F8F6EF] border border-[#CBC9BE] rounded-full text-[#191914] cursor-pointer min-h-[44px] sm:min-h-[38px]"
                      >
                        {line.product.variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label}
                            {v.priceDelta ? ` (+${formatINR(v.priceDelta)})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="inline-flex items-center border border-[#98978E] rounded-full bg-[#F8F6EF]">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${line.product.name}`}
                        onClick={() => {
                          if (line.quantity <= 1) {
                            handleRemoveWithUndo(line);
                          } else {
                            onUpdateQuantity(line.product.id, line.variant.id, line.quantity - 1);
                          }
                        }}
                        className="w-11 h-11 flex items-center justify-center text-[#191914] hover:bg-[#E1FA5A] rounded-l-full transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span
                        data-testid={`qty-${line.product.id}`}
                        className="w-9 text-center font-mono text-sm font-bold tabular-nums text-[#191914]"
                      >
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${line.product.name}`}
                        onClick={() =>
                          onUpdateQuantity(line.product.id, line.variant.id, line.quantity + 1)
                        }
                        disabled={line.quantity >= 10}
                        className="w-11 h-11 flex items-center justify-center text-[#191914] hover:bg-[#E1FA5A] rounded-r-full transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Secondary Item Actions */}
                  <div className="flex items-center gap-3 pt-1 border-t border-[#ECE9DE] text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onMoveToWishlist(line.product.id, line.variant.id);
                      }}
                      className="inline-flex items-center gap-1.5 text-[#595951] hover:text-[#191914] font-medium cursor-pointer min-h-[44px] px-2 -ml-2"
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Move to Wishlist</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveWithUndo(line)}
                      aria-label={`Remove ${line.product.name}`}
                      className="inline-flex items-center gap-1.5 text-[#AF2411] font-semibold hover:underline cursor-pointer min-h-[44px] px-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Coupons Link + Full Price Breakdown */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          {/* Coupon Box */}
          <div className="bg-white border border-[#CBC9BE] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#191914]">
                <Tag className="w-4 h-4 text-[#FF5030]" aria-hidden="true" />
                <span>Coupons &amp; Offers</span>
              </div>
              {!appliedCoupon && (
                <span className="font-mono text-xs text-[#176342] font-bold bg-[#E1FA5A] px-2 py-0.5 rounded">
                  {availableCouponsCount} available
                </span>
              )}
            </div>

            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-3 p-3.5 bg-[#E1FA5A]/35 border border-[#176342]/30 rounded-xl">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#176342]">
                      {appliedCoupon.code}
                    </span>
                    <span className="text-xs font-semibold text-[#176342]">applied</span>
                  </div>
                  <p className="text-xs font-medium text-[#191914] mt-0.5">
                    You save {formatINR(totals.couponDiscount)} with this offer
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onGoToCoupons}
                    className="text-xs font-semibold text-[#191914] underline underline-offset-4 cursor-pointer min-h-[44px] px-1"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveCoupon}
                    aria-label={`Remove coupon ${appliedCoupon.code}`}
                    className="px-3 py-1.5 text-xs font-semibold text-[#AF2411] bg-white border border-[#AF2411]/30 rounded-full hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onGoToCoupons}
                className="w-full flex items-center justify-between px-4 py-3 bg-[#F8F6EF] hover:bg-[#E1FA5A] border border-[#98978E] rounded-full text-sm font-semibold text-[#191914] transition-all hover:-translate-y-0.5 hover:shadow-[0_2px_0_#191914] cursor-pointer min-h-[44px]"
              >
                <span>Apply Coupon or View All Offers</span>
                <ArrowRight className="w-4 h-4 text-[#191914]" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Price Breakdown */}
          <div className="bg-white border border-[#CBC9BE] rounded-2xl p-5 space-y-4">
            <h2 className="font-display font-extrabold text-lg tracking-[-0.03em] text-[#191914]">
              Price Breakdown
            </h2>

            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[#595951]">
                  Total MRP ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'})
                </dt>
                <dd className="font-mono tabular-nums font-semibold text-[#191914]">
                  {formatINR(totals.totalMrp)}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-[#595951]">Catalog Discount</dt>
                <dd className="font-mono tabular-nums font-bold text-[#176342]">
                  {totals.productDiscount > 0 ? formatINR(-totals.productDiscount) : '₹0'}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-[#595951]">Coupon Discount</dt>
                <dd className="font-mono tabular-nums font-bold text-[#176342]">
                  {totals.couponDiscount > 0 ? (
                    formatINR(-totals.couponDiscount)
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToCoupons}
                      className="text-xs font-sans font-bold text-[#191914] underline underline-offset-4 hover:text-[#FF5030] cursor-pointer"
                    >
                      Apply coupon
                    </button>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-[#595951]">Delivery Fee</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#191914]">
                  {totals.hasFreeDelivery ? (
                    <span className="text-[#176342] font-bold">FREE</span>
                  ) : (
                    formatINR(totals.deliveryFee)
                  )}
                </dd>
              </div>

              <div className="pt-3 border-t border-[#CBC9BE] flex items-center justify-between text-base font-bold text-[#191914]">
                <dt>Amount Payable</dt>
                <dd data-testid="bag-amount-payable" className="font-mono text-lg tabular-nums">
                  {formatINR(totals.amountPayable)}
                </dd>
              </div>
            </dl>

            {totals.totalSavings > 0 && (
              <div className="px-3.5 py-2.5 bg-[#E1FA5A]/45 border border-[#176342]/25 rounded-xl text-xs font-bold text-[#176342] flex items-center justify-between">
                <span>You&apos;re saving on this order</span>
                <span className="font-mono font-bold tabular-nums">
                  {formatINR(totals.totalSavings)}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={onGoToCheckout}
              data-testid="bag-checkout-button"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-sm font-bold rounded-full transition-all cursor-pointer min-h-[48px] active:scale-[0.98]"
            >
              <span>Proceed to Checkout · {formatINR(totals.amountPayable)}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
