import React from 'react';
import { Banknote, Building2, CreditCard } from 'lucide-react';
import type { CardNetwork } from '../types/store';

export const CardNetworkLogo: React.FC<{
  network: CardNetwork;
  className?: string;
}> = ({ network, className = '' }) => {
  if (network === 'Visa') {
    return (
      <span
        className={`inline-flex items-center justify-center px-2 py-0.5 rounded bg-[#1A1F71] text-[#F8F6EF] font-display font-black italic text-[11px] tracking-tight leading-none shrink-0 border border-[#191914]/15 ${className}`}
        aria-label="Visa"
      >
        VISA
      </span>
    );
  }

  if (network === 'Mastercard') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#191914] text-[#F8F6EF] text-[10px] font-bold leading-none shrink-0 ${className}`}
        aria-label="Mastercard"
      >
        <svg viewBox="0 0 28 18" className="w-5 h-3.5 shrink-0" aria-hidden="true">
          <circle cx="10" cy="9" r="7.5" fill="#FF5030" />
          <circle cx="18" cy="9" r="7.5" fill="#F79E1B" fillOpacity="0.9" />
        </svg>
        <span className="hidden sm:inline tracking-tight">MC</span>
      </span>
    );
  }

  if (network === 'RuPay') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F8F6EF] text-[#191914] border border-[#191914]/25 font-display font-black text-[10px] tracking-tight leading-none shrink-0 ${className}`}
        aria-label="RuPay"
      >
        <svg viewBox="0 0 14 14" className="w-3 h-3 shrink-0" aria-hidden="true">
          <path d="M2 2L9 7L2 12V2Z" fill="#FF5030" />
          <path d="M6 2L13 7L6 12V2Z" fill="#176342" />
        </svg>
        <span>RuPay</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 text-[#595951] shrink-0 ${className}`}
      aria-hidden="true"
    >
      <CreditCard className="w-4 h-4" />
    </span>
  );
};

export const UpiAppLogo: React.FC<{ appId: string }> = ({ appId }) => {
  if (appId === 'gpay') {
    return (
      <span
        className="w-6 h-6 rounded-full bg-white border border-[#CBC9BE] inline-flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5">
          <path
            d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.3z"
            fill="#4285F4"
          />
          <path
            d="M12 22c2.7 0 5-.9 6.7-2.5l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-4.9-1.8-5.7-4.2H3v2.6C4.7 19.8 8.1 22 12 22z"
            fill="#34A853"
          />
          <path
            d="M6.3 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H3C2.3 9 2 10.4 2 12s.3 3 1 4.4l3.3-2.6z"
            fill="#FBBC05"
          />
          <path
            d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 3 14.7 2 12 2 8.1 2 4.7 4.2 3 7.6l3.3 2.6C7.1 7.8 9.3 6 12 6z"
            fill="#EA4335"
          />
        </svg>
      </span>
    );
  }

  if (appId === 'phonepe') {
    return (
      <span
        className="w-6 h-6 rounded-full bg-[#5F259F] text-white inline-flex items-center justify-center font-display font-black text-[11px] shrink-0"
        aria-hidden="true"
      >
        Pe
      </span>
    );
  }

  return (
    <span
      className="w-6 h-6 rounded-full bg-[#002970] text-[#00BAF2] inline-flex items-center justify-center font-display font-black text-[9px] tracking-tighter shrink-0"
      aria-hidden="true"
    >
      PAY
    </span>
  );
};

export const BankLogo: React.FC<{ bankName: string }> = ({ bankName }) => {
  const upper = bankName.toUpperCase();
  if (upper.includes('HDFC')) {
    return (
      <span
        className="w-6 h-6 rounded bg-[#004C8F] inline-flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <span className="w-3.5 h-3.5 border-2 border-[#ED232A] bg-white inline-block" />
      </span>
    );
  }
  if (upper.includes('ICICI')) {
    return (
      <span
        className="w-6 h-6 rounded-full bg-[#F37021] text-white inline-flex items-center justify-center font-display font-black text-[10px] shrink-0"
        aria-hidden="true"
      >
        i
      </span>
    );
  }
  if (upper.includes('STATE BANK') || upper.includes('SBI')) {
    return (
      <span
        className="w-6 h-6 rounded-full bg-[#22409A] inline-flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-white inline-block relative">
          <span className="w-1 h-1.5 bg-[#22409A] absolute bottom-0 left-1/2 -translate-x-1/2" />
        </span>
      </span>
    );
  }
  if (upper.includes('AXIS')) {
    return (
      <span
        className="w-6 h-6 rounded bg-[#97144D] text-white inline-flex items-center justify-center font-display font-black text-[11px] shrink-0"
        aria-hidden="true"
      >
        A
      </span>
    );
  }
  if (upper.includes('KOTAK')) {
    return (
      <span
        className="w-6 h-6 rounded-full bg-[#ED1C24] text-white inline-flex items-center justify-center font-display font-black text-[11px] shrink-0"
        aria-hidden="true"
      >
        K
      </span>
    );
  }
  if (upper.includes('YES')) {
    return (
      <span
        className="w-6 h-6 rounded bg-[#00518F] text-white inline-flex items-center justify-center font-display font-black text-[10px] shrink-0"
        aria-hidden="true"
      >
        Y
      </span>
    );
  }

  return (
    <span
      className="w-6 h-6 rounded bg-[#EFECE0] border border-[#CBC9BE] text-[#191914] inline-flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <Building2 className="w-3.5 h-3.5" />
    </span>
  );
};

export const CodLogo: React.FC = () => (
  <span
    className="w-7 h-7 rounded-full bg-[#E1FA5A] border border-[#191914] text-[#191914] inline-flex items-center justify-center shrink-0"
    aria-hidden="true"
  >
    <Banknote className="w-4 h-4" />
  </span>
);
