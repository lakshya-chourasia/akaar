import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Lock,
  Tag,
} from 'lucide-react';
import { COUPONS } from '../data/catalog';
import type { BagLineResolved, BagTotals } from '../types/store';
import {
  evaluateCoupon,
  formatINR,
  getBestCouponCode,
  validateManualCouponCode,
} from '../utils/commerce';

interface CouponsScreenProps {
  lines: BagLineResolved[];
  totals: BagTotals;
  appliedCouponCode: string | null;
  onApplyCoupon: (code: string) => void;
  onRemoveCoupon: () => void;
  onBackToBag: () => void;
  onBackToCatalog: () => void;
}

export const CouponsScreen: React.FC<CouponsScreenProps> = ({
  lines,
  totals,
  appliedCouponCode,
  onApplyCoupon,
  onRemoveCoupon,
  onBackToBag,
  onBackToCatalog,
}) => {
  const [manualCode, setManualCode] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedTerms, setExpandedTerms] = useState<Record<string, boolean>>({});

  const evaluations = useMemo(
    () => COUPONS.map((coupon) => evaluateCoupon(coupon, lines, totals.subtotal)),
    [lines, totals.subtotal]
  );

  const availableOffers = useMemo(
    () =>
      evaluations
        .filter((e) => e.available)
        .sort((a, b) => b.discountAmount - a.discountAmount),
    [evaluations]
  );

  const unavailableOffers = useMemo(
    () => evaluations.filter((e) => !e.available),
    [evaluations]
  );

  const bestCouponCode = useMemo(
    () => getBestCouponCode(COUPONS, lines, totals.subtotal),
    [lines, totals.subtotal]
  );

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateManualCouponCode(
      manualCode,
      COUPONS,
      lines,
      totals.subtotal,
      appliedCouponCode
    );
    if (!result.ok) {
      setManualError(result.error);
      return;
    }
    setManualError(null);
    onApplyCoupon(result.coupon.code);
  };

  const handleCopy = (code: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((c) => (c === code ? null : c));
    }, 1500);
  };

  const toggleTerms = (code: string) => {
    setExpandedTerms((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToBag}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#595951] hover:text-[#191914] underline underline-offset-4 mb-1 cursor-pointer min-h-[44px] px-1 -ml-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Bag</span>
          </button>
          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-[-0.045em] text-[#191914]">
            Apply Coupon
          </h1>
          <p className="text-sm text-[#595951] mt-0.5">
            Bag subtotal:{' '}
            <span className="font-mono font-bold text-[#191914] tabular-nums">
              {formatINR(totals.subtotal)}
            </span>{' '}
            · One coupon per order
          </p>
        </div>

        {appliedCouponCode && (
          <div className="bg-[#E1FA5A] border border-[#191914]/20 px-4 py-1.5 rounded-full flex items-center gap-3 text-xs">
            <span className="text-[#191914] font-semibold">
              Active: <strong className="font-mono">{appliedCouponCode}</strong>
            </span>
            <button
              type="button"
              onClick={onRemoveCoupon}
              className="text-[#AF2411] font-bold hover:underline cursor-pointer min-h-[44px] px-2 -my-1.5"
            >
              Remove
            </button>
          </div>
        )}
      </div>

      {/* Manual Code Entry */}
      <section
        aria-label="Enter coupon code manually"
        className="bg-white border border-[#CBC9BE] rounded-2xl p-5 space-y-3"
      >
        <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="manual-coupon-input" className="sr-only">
              Enter coupon code
            </label>
            <input
              id="manual-coupon-input"
              type="text"
              enterKeyHint="done"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={manualCode}
              onChange={(e) => {
                setManualCode(e.target.value.toUpperCase());
                if (manualError) setManualError(null);
              }}
              placeholder="Enter coupon code (e.g. FIRST200 or AUDIO15)"
              className="w-full px-4 py-2.5 bg-[#F8F6EF] border border-[#CBC9BE] rounded-full font-mono text-base sm:text-sm uppercase text-[#191914] placeholder:normal-case placeholder:font-sans placeholder:text-[#737268] min-h-[44px]"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-sm font-bold rounded-full transition-all cursor-pointer min-h-[44px] whitespace-nowrap shrink-0 active:scale-[0.98]"
          >
            Apply Code
          </button>
        </form>
        {manualError && (
          <p role="alert" className="text-xs font-semibold text-[#AF2411]">
            {manualError}
          </p>
        )}
      </section>

      {/* Available Coupons */}
      <section aria-label="Available coupons" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-extrabold text-xl tracking-[-0.03em] text-[#191914]">
            Available for Your Bag ({availableOffers.length})
          </h2>
        </div>

        {availableOffers.length === 0 ? (
          <div className="bg-white border border-[#CBC9BE] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#191914]">
                {lines.length === 0
                  ? 'Your bag is currently empty'
                  : 'No coupons unlocked yet for this bag total'}
              </p>
              <p className="text-xs text-[#595951]">
                Check the offers below to see how much more to add to unlock instant savings.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-5 py-2.5 bg-[#191914] text-[#F8F6EF] text-xs font-bold rounded-full hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] transition-all cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {availableOffers.map(({ coupon, discountAmount }) => {
              const isApplied = appliedCouponCode === coupon.code;
              const isBest = bestCouponCode === coupon.code;
              const isExpanded = !!expandedTerms[coupon.code];

              return (
                <article
                  key={coupon.code}
                  data-testid={`coupon-available-${coupon.code}`}
                  className={`bg-white border border-[#CBC9BE] border-l-[5px] rounded-2xl p-5 space-y-3 transition-colors ${
                    isApplied
                      ? 'border-l-[#176342] bg-[#E1FA5A]/15'
                      : 'border-l-[#FF5030]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-xs tracking-wider px-2.5 py-1 bg-[#F8F6EF] border border-[#CBC9BE] rounded text-[#191914]">
                          {coupon.code}
                        </span>
                        {isBest && (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 bg-[#E1FA5A] text-[#191914] rounded">
                            <Award className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Best offer · Save {formatINR(discountAmount)}</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopy(coupon.code)}
                          aria-label={`Copy coupon code ${coupon.code}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#595951] hover:text-[#191914] cursor-pointer min-h-[44px] px-2 -my-2"
                        >
                          {copiedCode === coupon.code ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#176342]" aria-hidden="true" />
                              <span className="text-[#176342] font-bold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <h3 className="font-display font-bold text-lg tracking-[-0.025em] text-[#191914]">
                        {coupon.title}
                      </h3>
                      <p className="text-sm text-[#595951]">{coupon.description}</p>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#595951] pt-1">
                        <span>Min. order {formatINR(coupon.minOrder)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Valid until {coupon.expiry}</span>
                        {coupon.requiredCategory && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Requires {coupon.requiredCategory}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-[#176342] tabular-nums">
                        Saves {formatINR(discountAmount)}
                      </span>
                      {isApplied ? (
                        <button
                          type="button"
                          onClick={onRemoveCoupon}
                          className="px-4 py-2 text-xs font-bold text-[#AF2411] bg-white border border-[#AF2411]/35 rounded-full hover:bg-[#FEF2F2] cursor-pointer min-h-[44px] whitespace-nowrap active:scale-[0.98]"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onApplyCoupon(coupon.code)}
                          className="px-5 py-2 text-xs font-bold text-[#F8F6EF] bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] rounded-full transition-all cursor-pointer min-h-[44px] whitespace-nowrap active:scale-[0.98]"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expandable Terms */}
                  <div className="pt-1 border-t border-[#ECE9DE]">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleTerms(coupon.code)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#595951] hover:text-[#191914] cursor-pointer min-h-[44px] px-1 -ml-1"
                    >
                      <span>Terms &amp; conditions</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                    {isExpanded && (
                      <ul className="mt-2 space-y-1 text-xs text-[#595951] list-disc pl-4">
                        {coupon.terms.map((t, idx) => (
                          <li key={idx}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Unavailable Coupons */}
      <section aria-label="Unavailable coupons" className="space-y-4">
        <h2 className="font-display font-extrabold text-xl tracking-[-0.03em] text-[#595951]">
          Unavailable ({unavailableOffers.length})
        </h2>

        <div className="space-y-3">
          {unavailableOffers.map(({ coupon, unavailableReason }) => {
            const isExpanded = !!expandedTerms[coupon.code];
            return (
              <article
                key={coupon.code}
                data-testid={`coupon-unavailable-${coupon.code}`}
                className="bg-[#F8F6EF] border border-[#CBC9BE] border-l-[5px] border-l-[#98978E] rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono font-bold text-xs tracking-wider px-2.5 py-1 bg-[#EFECE0] border border-[#CBC9BE] rounded text-[#595951]">
                        {coupon.code}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#AF2411]">
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{unavailableReason}</span>
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#595951]">
                      {coupon.title}
                    </h3>
                    <p className="text-sm text-[#595951]">{coupon.description}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#737268] pt-1">
                      <span>Min. order {formatINR(coupon.minOrder)}</span>
                      <span aria-hidden="true">·</span>
                      <span>Expiry: {coupon.expiry}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled
                    className="px-4 py-2 text-xs font-bold text-[#737268] bg-[#E6E3D7] rounded-full cursor-not-allowed min-h-[40px] whitespace-nowrap shrink-0"
                  >
                    Locked
                  </button>
                </div>

                <div className="pt-1 border-t border-[#CBC9BE]/70">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleTerms(coupon.code)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#737268] hover:text-[#191914] cursor-pointer min-h-[44px] px-1 -ml-1"
                  >
                    <Tag className="w-3 h-3" aria-hidden="true" />
                    <span>Terms &amp; conditions</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                  {isExpanded && (
                    <ul className="mt-2 space-y-1 text-xs text-[#595951] list-disc pl-4">
                      {coupon.terms.map((t, idx) => (
                        <li key={idx}>{t}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
