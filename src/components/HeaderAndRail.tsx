import React, { useEffect, useState } from 'react';
import { LayoutGrid, Menu, ShoppingBag, Tag, User as UserIcon, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { ScreenId, UserProfile } from '../types/store';
import { PWAInstallButton } from './AndroidPwaControls';

interface HeaderAndRailProps {
  activeScreen: ScreenId;
  bagCount: number;
  user: User | null;
  profile: UserProfile | null;
  onNavigate: (screen: ScreenId) => void;
  onOpenAccount: () => void;
}

export const HeaderAndRail: React.FC<HeaderAndRailProps> = ({
  activeScreen,
  bagCount,
  user,
  profile,
  onNavigate,
  onOpenAccount,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const navigateFromDrawer = (screen: ScreenId) => {
    setDrawerOpen(false);
    onNavigate(screen);
  };

  const displayName =
    profile?.displayName || user?.displayName || user?.email?.split('@')[0] || '';
  const shortFirstName = displayName ? displayName.split(' ')[0] : '';
  const initials = displayName ? displayName.charAt(0).toUpperCase() : '';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#F8F6EF]/95 backdrop-blur-md border-b border-[#CBC9BE]">
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Brand Logo + Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('listing')}
            className="font-display font-black text-xl sm:text-2xl tracking-[-0.045em] text-[#191914] hover:text-[#FF5030] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] inline-flex items-center gap-2 sm:gap-2.5 active:scale-[0.98]"
          >
            <span
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full vinyl-ring-mark shrink-0"
              aria-hidden="true"
            />
            <span>Aakaar.</span>
          </button>

          {/* Zone 2: Desktop/Tablet Single-Line Nav */}
          <nav
            aria-label="Store navigation"
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#595951]"
          >
            <button
              type="button"
              onClick={() => onNavigate('listing')}
              className={`inline-flex items-center gap-1.5 hover:text-[#191914] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-[3px] min-h-[44px] ${
                activeScreen === 'listing'
                  ? 'text-[#191914] border-[#FF5030]'
                  : 'border-transparent'
              }`}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>Catalog</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('coupons')}
              className={`inline-flex items-center gap-1.5 hover:text-[#191914] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-[3px] min-h-[44px] ${
                activeScreen === 'coupons'
                  ? 'text-[#191914] border-[#FF5030]'
                  : 'border-transparent'
              }`}
            >
              <Tag className="w-4 h-4" aria-hidden="true" />
              <span>Coupons</span>
            </button>
          </nav>

          {/* Zone 3: Single Account Trigger + Single Bag Action + Mobile Side Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAccount}
              data-testid="header-account-button"
              aria-label={user ? `Open account for ${displayName}` : 'Sign in or create account'}
              className={`inline-flex items-center gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full border text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] active:scale-[0.98] ${
                user
                  ? 'bg-white border-[#191914] text-[#191914] hover:bg-[#E1FA5A]'
                  : 'bg-transparent border-[#98978E] text-[#191914] hover:bg-[#E1FA5A]'
              }`}
            >
              {user ? (
                <>
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="w-6 h-6 rounded-full object-cover border border-[#191914] shrink-0"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-[#E1FA5A] border border-[#191914] text-[#191914] font-display font-black text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[100px] truncate">{shortFirstName}</span>
                </>
              ) : (
                <>
                  <UserIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign In</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('bag')}
              aria-label={`Open shopping bag, ${bagCount} ${bagCount === 1 ? 'item' : 'items'}`}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-5 py-2 text-sm font-semibold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] active:scale-[0.98] ${
                activeScreen === 'bag'
                  ? 'bg-[#FF5030] text-[#191914] shadow-[0_2px_0_#191914]'
                  : 'bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF]'
              }`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Bag</span>
              <span
                data-testid="header-bag-count"
                className="font-mono text-xs tabular-nums px-1.5 py-0.5 rounded-full bg-[#E1FA5A] text-[#191914] font-bold min-w-[22px] text-center"
              >
                {bagCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-side-drawer"
              data-testid="mobile-menu-button"
              className="md:hidden w-11 h-11 rounded-full border border-[#98978E] bg-[#F8F6EF] hover:bg-[#E1FA5A] text-[#191914] flex items-center justify-center transition-colors cursor-pointer shrink-0 active:scale-[0.98]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Side B Mobile Side Menu Drawer (for phones & compact viewports < 768px) */}
      {drawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex justify-end bg-[#101008]/60 backdrop-blur-[2px]"
          onClick={() => setDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Store menu"
          id="mobile-side-drawer"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-[min(82vw,320px)] h-full bg-[#F8F6EF] border-l border-[#CBC9BE] flex flex-col justify-between shadow-2xl"
          >
            <div className="p-5 space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#CBC9BE]">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-7 h-7 rounded-full vinyl-ring-mark shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-display font-black text-xl tracking-[-0.04em] text-[#191914]">
                    Aakaar.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-11 h-11 -mr-2 rounded-full border border-[#CBC9BE] bg-white hover:bg-[#E1FA5A] text-[#191914] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {/* Mobile Account Summary */}
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenAccount();
                }}
                className="w-full p-3.5 rounded-2xl bg-white border border-[#CBC9BE] hover:border-[#191914] flex items-center gap-3 text-left transition-colors cursor-pointer min-h-[56px]"
              >
                {user ? (
                  <>
                    <span className="w-9 h-9 rounded-full bg-[#E1FA5A] border border-[#191914] font-display font-black text-sm text-[#191914] flex items-center justify-center shrink-0">
                      {initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#191914] truncate">{displayName}</p>
                      <p className="text-xs text-[#595951] truncate">{user.email}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="w-9 h-9 rounded-full bg-[#EFECE0] border border-[#CBC9BE] flex items-center justify-center shrink-0">
                      <UserIcon className="w-4 h-4 text-[#191914]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#191914]">Sign In / Create Account</p>
                      <p className="text-xs text-[#595951]">Gmail or Email &amp; Details</p>
                    </div>
                  </>
                )}
              </button>

              <nav aria-label="Mobile menu" className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => navigateFromDrawer('listing')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-colors cursor-pointer min-h-[48px] ${
                    activeScreen === 'listing'
                      ? 'bg-[#FF5030] text-[#191914] border border-[#191914]'
                      : 'bg-white text-[#191914] border border-[#CBC9BE] hover:bg-[#E1FA5A]'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Catalog</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateFromDrawer('coupons')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-colors cursor-pointer min-h-[48px] ${
                    activeScreen === 'coupons'
                      ? 'bg-[#FF5030] text-[#191914] border border-[#191914]'
                      : 'bg-white text-[#191914] border border-[#CBC9BE] hover:bg-[#E1FA5A]'
                  }`}
                >
                  <Tag className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Coupons</span>
                </button>
              </nav>

              <div className="p-4 rounded-2xl bg-[#E1FA5A] border border-[#191914]/15 text-[#191914] space-y-1">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider">
                  Free Delivery Above ₹999
                </p>
                <p className="text-xs font-medium">
                  Bengaluru &amp; Jaipur small-batch studio hardware.
                </p>
              </div>
            </div>

            <div className="p-5 border-t border-[#CBC9BE] space-y-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <PWAInstallButton />
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#595951]">
                Aakaar Studio · India
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
