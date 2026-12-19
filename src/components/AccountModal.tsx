import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { UserOrderRecord, UserProfile } from '../types/store';
import type {
  EmailSigninInput,
  EmailSignupInput,
  ProfileUpdateInput,
} from '../hooks/useFirebaseAccount';
import { formatINR } from '../utils/commerce';
import { downloadOrderRecordPdf } from '../utils/pdfReceipt';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  profile: UserProfile | null;
  orders: UserOrderRecord[];
  authBusy: boolean;
  authError: string | null;
  onClearError: () => void;
  onSignInGoogle: () => Promise<boolean>;
  onSignUpEmail: (input: EmailSignupInput) => Promise<boolean>;
  onSignInEmail: (input: EmailSigninInput) => Promise<boolean>;
  onUpdateDetails: (input: ProfileUpdateInput) => Promise<boolean>;
  onSignOut: () => Promise<void>;
}

const GoogleLogoMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.25 0-6.01-2.2-7-5.15H.98v3.14C3.05 21.3 7.21 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5 14.02c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.16H.98C.35 7.42 0 8.85 0 10.34s.35 2.92.98 4.18l4.02-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.7.98 6.16l4.02 3.14c.99-2.95 3.75-5.15 7-5.15z"
    />
  </svg>
);

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  onClose,
  user,
  profile,
  orders,
  authBusy,
  authError,
  onClearError,
  onSignInGoogle,
  onSignUpEmail,
  onSignInEmail,
  onUpdateDetails,
  onSignOut,
}) => {
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredCity, setPreferredCity] = useState('');
  const [localValidationError, setLocalValidationError] = useState<string | null>(null);

  // Signed-in profile details editing
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [detailsSavedNotice, setDetailsSavedNotice] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (profile) {
      setEditName(profile.displayName || '');
      setEditPhone(profile.phone || '');
      setEditCity(profile.preferredCity || '');
    } else if (user) {
      setEditName(user.displayName || '');
    }
  }, [profile, user]);

  if (!open) return null;

  const handleGoogleClick = async () => {
    setLocalValidationError(null);
    onClearError();
    const ok = await onSignInGoogle();
    if (ok) onClose();
  };

  const handleEmailFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    onClearError();

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalValidationError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalValidationError('Password must be at least 6 characters.');
      return;
    }

    if (authMode === 'signup') {
      if (fullName.trim().length < 2) {
        setLocalValidationError('Please enter your full name.');
        return;
      }
      if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) {
        setLocalValidationError('Enter a valid 10-digit Indian mobile number (or leave blank).');
        return;
      }
      const ok = await onSignUpEmail({
        fullName: fullName.trim(),
        email: trimmedEmail,
        password,
        phone: phone.trim(),
        preferredCity: preferredCity.trim(),
      });
      if (ok) onClose();
    } else {
      const ok = await onSignInEmail({
        email: trimmedEmail,
        password,
      });
      if (ok) onClose();
    }
  };

  const handleSaveProfileDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    if (editName.trim().length < 2) {
      setLocalValidationError('Display name must be at least 2 characters.');
      return;
    }
    if (editPhone.trim() && !/^[6-9]\d{9}$/.test(editPhone.trim())) {
      setLocalValidationError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    const ok = await onUpdateDetails({
      displayName: editName.trim(),
      phone: editPhone.trim(),
      preferredCity: editCity.trim(),
    });
    if (ok) {
      setDetailsSavedNotice(true);
      window.setTimeout(() => setDetailsSavedNotice(false), 2400);
    }
  };

  const displayError = localValidationError || authError;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#101008]/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      data-testid="account-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-3xl border border-[#CBC9BE] overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col animate-gentle-rise"
      >
        <div className="w-10 h-1.5 bg-[#CBC9BE] rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-[#CBC9BE] bg-[#F8F6EF] shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full vinyl-ring-mark shrink-0" aria-hidden="true" />
            <h2
              id="account-modal-title"
              className="font-display font-black text-lg tracking-[-0.03em] text-[#191914]"
            >
              {user ? 'Studio Account' : 'Sign In to Aakaar'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-[#191914] hover:bg-[#E1FA5A] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          {!user ? (
            <>
              {/* Option 1: Google / Gmail Popup Sign-In */}
              <div className="space-y-2.5">
                <p className="text-xs text-[#595951]">
                  Sync your wishlist, bag, saved addresses, and simulated receipts across devices.
                </p>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleClick}
                  data-testid="google-signin-button"
                  className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 bg-[#F8F6EF] hover:bg-[#E1FA5A] border border-[#191914] text-[#191914] text-sm font-bold rounded-full transition-all shadow-[0_2px_0_#191914] hover:-translate-y-0.5 cursor-pointer min-h-[48px] disabled:opacity-60"
                >
                  {authBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <GoogleLogoMark />
                  )}
                  <span>Continue with Gmail / Google</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-[#CBC9BE]" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#595951]">
                  Or with Name &amp; Email
                </span>
                <div className="h-px flex-1 bg-[#CBC9BE]" />
              </div>

              {/* Option 2: Name, Email & Details Form */}
              <div className="space-y-4">
                <div
                  role="tablist"
                  aria-label="Email account mode"
                  className="grid grid-cols-2 gap-1.5 p-1 bg-[#EFECE0] rounded-full border border-[#CBC9BE]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'signup'}
                    onClick={() => {
                      setAuthMode('signup');
                      setLocalValidationError(null);
                      onClearError();
                    }}
                    className={`py-2 px-3 rounded-full text-xs font-bold transition-all cursor-pointer min-h-[40px] ${
                      authMode === 'signup'
                        ? 'bg-[#191914] text-[#F8F6EF]'
                        : 'text-[#595951] hover:text-[#191914]'
                    }`}
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'signin'}
                    onClick={() => {
                      setAuthMode('signin');
                      setLocalValidationError(null);
                      onClearError();
                    }}
                    className={`py-2 px-3 rounded-full text-xs font-bold transition-all cursor-pointer min-h-[40px] ${
                      authMode === 'signin'
                        ? 'bg-[#191914] text-[#F8F6EF]'
                        : 'text-[#595951] hover:text-[#191914]'
                    }`}
                  >
                    Sign In
                  </button>
                </div>

                {displayError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#FF5030]/10 border border-[#AF2411]/30 text-xs font-semibold text-[#AF2411]"
                  >
                    {displayError}
                  </div>
                )}

                <form onSubmit={handleEmailFormSubmit} className="space-y-3">
                  {authMode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="block text-xs font-bold text-[#191914] mb-1"
                      >
                        Full Name
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Ananya Deshmukh"
                        required
                        className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl min-h-[44px]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-bold text-[#191914] mb-1"
                    >
                      Email Address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      required
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl min-h-[44px]"
                    />
                  </div>

                  {authMode === 'signup' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="auth-phone"
                          className="block text-xs font-bold text-[#191914] mb-1"
                        >
                          Mobile (Optional)
                        </label>
                        <input
                          id="auth-phone"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={phone}
                          onChange={(e) =>
                            setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                          }
                          placeholder="9876543210"
                          className="w-full px-3.5 py-2.5 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl min-h-[44px]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="auth-city"
                          className="block text-xs font-bold text-[#191914] mb-1"
                        >
                          City (Optional)
                        </label>
                        <input
                          id="auth-city"
                          type="text"
                          autoComplete="address-level2"
                          value={preferredCity}
                          onChange={(e) => setPreferredCity(e.target.value)}
                          placeholder="Bengaluru"
                          className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl min-h-[44px]"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-bold text-[#191914] mb-1"
                    >
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      required
                      minLength={6}
                      className="w-full px-3.5 py-2.5 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl min-h-[44px]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authBusy}
                    data-testid="email-auth-submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-sm font-bold rounded-full transition-all cursor-pointer min-h-[48px] disabled:opacity-60"
                  >
                    {authBusy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    <span>
                      {authMode === 'signup' ? 'Create Account & Save Details' : 'Sign In with Email'}
                    </span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            /* Signed-in Profile View */
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#F8F6EF] border border-[#CBC9BE]">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={profile?.displayName || user.displayName || 'User avatar'}
                      className="w-12 h-12 rounded-full border border-[#191914] object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#E1FA5A] border border-[#191914] flex items-center justify-center font-display font-black text-lg text-[#191914] shrink-0">
                      {(profile?.displayName || user.displayName || user.email || 'A')
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-display font-bold text-base text-[#191914] truncate">
                      {profile?.displayName || user.displayName || 'Studio Member'}
                    </p>
                    <p className="text-xs text-[#595951] flex items-center gap-1 truncate">
                      <Mail className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{user.email}</span>
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-[#E1FA5A] text-[#191914] border border-[#191914]/20 shrink-0">
                  {profile?.authProvider === 'password' ? 'Email' : 'Gmail'}
                </span>
              </div>

              {displayError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FF5030]/10 border border-[#AF2411]/30 text-xs font-semibold text-[#AF2411]"
                >
                  {displayError}
                </div>
              )}

              {/* Saved Details Form */}
              <form onSubmit={handleSaveProfileDetails} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-[#191914] flex items-center gap-1.5">
                    <UserIcon className="w-4 h-4 text-[#FF5030]" aria-hidden="true" />
                    <span>Personal Details</span>
                  </h3>
                  <span className="font-mono text-[10px] text-[#176342] flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    Synced to Cloud
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="profile-edit-name"
                    className="block text-xs font-bold text-[#191914] mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-edit-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="profile-edit-phone"
                      className="block text-xs font-bold text-[#191914] mb-1 flex items-center gap-1"
                    >
                      <Phone className="w-3 h-3 text-[#595951]" aria-hidden="true" />
                      <span>10-Digit Mobile</span>
                    </label>
                    <input
                      id="profile-edit-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={editPhone}
                      onChange={(e) =>
                        setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="9876543210"
                      className="w-full px-3.5 py-2 text-base sm:text-sm font-mono bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="profile-edit-city"
                      className="block text-xs font-bold text-[#191914] mb-1 flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3 text-[#595951]" aria-hidden="true" />
                      <span>Preferred City</span>
                    </label>
                    <input
                      id="profile-edit-city"
                      type="text"
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full px-3.5 py-2 text-base sm:text-sm bg-[#F8F6EF] border border-[#CBC9BE] rounded-xl min-h-[44px]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-xs font-bold rounded-full transition-all cursor-pointer min-h-[44px]"
                  >
                    {detailsSavedNotice ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#E1FA5A]" aria-hidden="true" />
                        <span>Details Saved</span>
                      </>
                    ) : (
                      <span>Update Details</span>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#CBC9BE] hover:border-[#AF2411] hover:text-[#AF2411] text-xs font-bold rounded-full transition-colors cursor-pointer min-h-[44px]"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </form>

              {/* Recent Orders */}
              <div className="pt-4 border-t border-[#CBC9BE] space-y-2.5">
                <h3 className="font-display font-bold text-sm text-[#191914] flex items-center gap-1.5">
                  <PackageCheck className="w-4 h-4 text-[#176342]" aria-hidden="true" />
                  <span>Recent Orders ({orders.length})</span>
                </h3>
                {orders.length === 0 ? (
                  <p className="text-xs text-[#595951]">
                    No simulated orders placed under this account yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {orders.slice(0, 5).map((ord) => (
                      <div
                        key={ord.orderId}
                        className="p-3 rounded-xl bg-[#F8F6EF] border border-[#CBC9BE] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-mono font-bold text-[#191914] truncate">
                            {ord.orderId}
                          </p>
                          <p className="text-[#595951] truncate">
                            {ord.itemCount} item{ord.itemCount === 1 ? '' : 's'} ·{' '}
                            {ord.paymentMethodLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <p className="font-mono font-bold text-[#191914] tabular-nums">
                              {formatINR(ord.amountPayable)}
                            </p>
                            <p
                              className={`font-mono text-[10px] font-bold uppercase ${
                                ord.status === 'success' ? 'text-[#176342]' : 'text-[#AF2411]'
                              }`}
                            >
                              {ord.status}
                            </p>
                          </div>
                          {ord.status === 'success' && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadOrderRecordPdf(
                                  ord,
                                  profile?.displayName || user.displayName || undefined
                                )
                              }
                              aria-label={`Download PDF receipt for ${ord.orderId}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white hover:bg-[#E1FA5A] border border-[#CBC9BE] hover:border-[#191914] font-mono text-[10px] font-bold text-[#191914] transition-colors cursor-pointer min-h-[36px]"
                            >
                              <Download className="w-3 h-3" aria-hidden="true" />
                              <span>PDF</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
