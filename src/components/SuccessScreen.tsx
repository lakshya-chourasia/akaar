import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Download,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import type { OrderReceipt } from '../types/store';
import { formatINR } from '../utils/commerce';
import { downloadOrderReceiptPdf } from '../utils/pdfReceipt';
import { ProductArtwork } from './ProductArtwork';

interface SuccessScreenProps {
  receipt: OrderReceipt;
  onContinueShopping: () => void;
  onRetryPayment: () => void;
}

export const SuccessScreen: React.FC<SuccessScreenProps> = ({
  receipt,
  onContinueShopping,
  onRetryPayment,
}) => {
  const [copied, setCopied] = useState(false);

  const formattedDateTime = new Date(receipt.placedAtIso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (receipt.status === 'failed') {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div
          data-testid="payment-failure-state"
          className="bg-white border border-[#AF2411]/40 rounded-2xl p-8 text-center space-y-6 animate-gentle-rise"
        >
          <div className="w-16 h-16 mx-auto rounded-full bg-[#FEF2F2] border-2 border-[#AF2411] flex items-center justify-center text-[#AF2411]">
            <AlertTriangle className="w-7 h-7" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-wider text-[#AF2411] font-bold">
              Payment Declined
            </p>
            <h1 className="font-display font-black text-2xl sm:text-4xl tracking-[-0.04em] text-[#191914]">
              We couldn&apos;t complete your payment
            </h1>
            <p className="text-sm text-[#595951] max-w-md mx-auto">
              {receipt.failureReason ??
                'Your bank declined this simulated payment request. Your bag and coupon remain saved.'}
            </p>
          </div>

          <div className="p-4 bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl text-xs text-[#595951] flex flex-wrap items-center justify-center gap-3">
            <span>
              Attempted via <strong className="text-[#191914]">{receipt.paymentMethodLabel}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Amount{' '}
              <strong className="font-mono text-[#191914]">
                {formatINR(receipt.totals.amountPayable)}
              </strong>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onRetryPayment}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#FF5030] hover:bg-[#E1FA5A] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#191914] text-[#191914] text-sm font-bold rounded-full transition-all cursor-pointer min-h-[48px] sm:min-h-[44px] active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Retry Payment</span>
            </button>
            <button
              type="button"
              onClick={onContinueShopping}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-white hover:bg-[#E1FA5A] text-[#191914] border border-[#98978E] text-sm font-semibold rounded-full transition-all cursor-pointer min-h-[48px] sm:min-h-[44px] active:scale-[0.98]"
            >
              <span>Return to Catalog</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleDownloadReceipt = () => {
    downloadOrderReceiptPdf(receipt);
  };

  const handleCopySummary = async () => {
    const summary = `Order ${receipt.orderId} confirmed · ${receipt.paymentMethodType === 'cod' ? 'Due on delivery' : 'Paid'} ${formatINR(
      receipt.totals.amountPayable
    )} via ${receipt.paymentMethodLabel} · Est. delivery ${receipt.estimatedDelivery}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Aakaar Order ${receipt.orderId}`,
          text: summary,
        });
        return;
      } catch {
        // Fallback to clipboard when share is dismissed or unavailable
      }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-[880px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Confirmation Banner with Side B Acid-Lime Check Emblem */}
      <section
        data-testid="payment-success-state"
        className="bg-white border border-[#CBC9BE] rounded-2xl p-6 sm:p-10 text-center space-y-5 animate-gentle-rise"
      >
        <div className="w-16 h-16 mx-auto rounded-full bg-[#E1FA5A] border-2 border-[#191914] flex items-center justify-center animate-ring-expand shadow-[0_3px_0_#191914]">
          <svg
            viewBox="0 0 48 48"
            className="w-8 h-8"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M12 25L20 33L36 16"
              stroke="#191914"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-check-draw"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#176342] font-bold">
            Order Confirmed
          </p>
          <h1
            className="font-display font-black text-3xl sm:text-5xl tracking-[-0.045em] leading-[0.95] text-[#191914]"
            style={{ textWrap: 'balance' }}
          >
            Thank you, {receipt.address.fullName.split(' ')[0]}. Your objects are queued for dispatch.
          </h1>
          <p className="text-sm text-[#595951]">
            Order <strong className="font-mono text-[#191914]">{receipt.orderId}</strong> placed on{' '}
            {formattedDateTime}
          </p>
        </div>

        {/* Key Metadata Strip */}
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-left">
          <div className="p-4 bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl">
            <dt className="text-xs text-[#595951]">
              {receipt.paymentMethodType === 'cod' ? 'Amount Due on Delivery' : 'Amount Paid'}
            </dt>
            <dd className="font-mono font-bold text-lg text-[#191914] tabular-nums mt-0.5">
              {formatINR(receipt.totals.amountPayable)}
            </dd>
          </div>
          <div className="p-4 bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl">
            <dt className="text-xs text-[#595951]">Payment Method</dt>
            <dd className="text-sm font-bold text-[#191914] mt-1 truncate">
              {receipt.paymentMethodLabel}
            </dd>
          </div>
          <div className="p-4 bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl">
            <dt className="text-xs text-[#595951] flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Estimated Delivery</span>
            </dt>
            <dd className="text-sm font-bold text-[#176342] mt-1">
              {receipt.estimatedDelivery}
            </dd>
          </div>
        </dl>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onContinueShopping}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-sm font-bold rounded-full transition-all cursor-pointer min-h-[48px] sm:min-h-[44px] active:scale-[0.98]"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleDownloadReceipt}
            data-testid="download-receipt-pdf"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white hover:bg-[#E1FA5A] text-[#191914] border border-[#98978E] text-sm font-semibold rounded-full transition-all cursor-pointer min-h-[44px] active:scale-[0.98]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Receipt (PDF)</span>
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white hover:bg-[#E1FA5A] text-[#191914] border border-[#98978E] text-sm font-semibold rounded-full transition-all cursor-pointer min-h-[44px] active:scale-[0.98]"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#176342]" aria-hidden="true" />
                <span className="text-[#176342] font-bold">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Share Summary</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Receipt Details: Items & Address */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <section
          aria-label="Ordered items"
          className="md:col-span-7 bg-white border border-[#CBC9BE] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display font-extrabold text-lg tracking-[-0.03em] text-[#191914]">
            Items Ordered ({receipt.totals.itemCount})
          </h2>
          <div className="divide-y divide-[#ECE9DE]">
            {receipt.items.map((line) => (
              <div
                key={`${line.product.id}-${line.variant.id}`}
                className="py-3 first:pt-0 last:pb-0 flex items-center gap-3.5"
              >
                <div className="w-16 aspect-[4/3] rounded-lg border border-[#CBC9BE] bg-[#EFECE0] overflow-hidden shrink-0">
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
        </section>

        <section
          aria-label="Shipping and payment totals"
          className="md:col-span-5 bg-white border border-[#CBC9BE] rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <h2 className="font-display font-extrabold text-lg tracking-[-0.03em] text-[#191914] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#FF5030]" aria-hidden="true" />
              <span>Delivering To</span>
            </h2>
            <p className="text-sm font-bold text-[#191914]">{receipt.address.fullName}</p>
            <p className="text-xs text-[#595951]">{receipt.address.line1}</p>
            <p className="text-xs text-[#595951]">
              {receipt.address.city}, {receipt.address.state} — {receipt.address.pincode}
            </p>
            <p className="text-xs text-[#595951] pt-1 font-mono">{receipt.deliverySlotLabel}</p>
          </div>

          <dl className="pt-4 border-t border-[#CBC9BE] space-y-2 text-xs">
            <div className="flex justify-between text-[#595951]">
              <dt>Total MRP</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#191914]">
                {formatINR(receipt.totals.totalMrp)}
              </dd>
            </div>
            <div className="flex justify-between text-[#176342] font-semibold">
              <dt>Catalog Savings</dt>
              <dd className="font-mono tabular-nums">
                {formatINR(-receipt.totals.productDiscount)}
              </dd>
            </div>
            {receipt.appliedCouponCode && (
              <div className="flex justify-between text-[#176342] font-semibold">
                <dt>Coupon ({receipt.appliedCouponCode})</dt>
                <dd className="font-mono tabular-nums">
                  {formatINR(-receipt.totals.couponDiscount)}
                </dd>
              </div>
            )}
            <div className="flex justify-between text-[#595951]">
              <dt>Delivery Fee</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#191914]">
                {receipt.totals.deliveryFee === 0
                  ? 'FREE'
                  : formatINR(receipt.totals.deliveryFee)}
              </dd>
            </div>
            <div className="pt-2 border-t border-[#CBC9BE] flex justify-between text-sm font-bold text-[#191914]">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">
                {formatINR(receipt.totals.amountPayable)}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
};
