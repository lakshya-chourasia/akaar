import { useEffect, useMemo, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { OfflineIndicator, PWAInstallButton } from './components/AndroidPwaControls';
import { BagScreen } from './components/BagScreen';
import { CheckoutScreen } from './components/CheckoutScreen';
import { CouponsScreen } from './components/CouponsScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeaderAndRail } from './components/HeaderAndRail';
import { ProductListingScreen } from './components/ProductListingScreen';
import { SuccessScreen } from './components/SuccessScreen';
import { useFirebaseAccount } from './hooks/useFirebaseAccount';
import { usePersistentStore } from './hooks/usePersistentStore';
import type { OrderReceipt } from './types/store';

function StorefrontApp() {
  const store = usePersistentStore();
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const syncSnapshot = useMemo(
    () => ({
      wishlistIds: store.wishlistIds,
      bagItems: store.bagItems,
      addresses: store.addresses,
      selectedAddressId: store.selectedAddressId,
      lastPaymentMethod: store.lastPaymentMethod,
      deliverySlot: store.deliverySlot,
      appliedCouponCode: store.appliedCouponCode,
    }),
    [
      store.wishlistIds,
      store.bagItems,
      store.addresses,
      store.selectedAddressId,
      store.lastPaymentMethod,
      store.deliverySlot,
      store.appliedCouponCode,
    ]
  );

  const account = useFirebaseAccount(syncSnapshot, store.hydrateFromCloud);

  // Guard invalid direct landing states cleanly
  useEffect(() => {
    if (store.screen === 'checkout' && store.bagLines.length === 0) {
      store.setScreen('bag');
    } else if (store.screen === 'success' && !store.receipt) {
      store.setScreen('listing');
    }
  }, [store.screen, store.bagLines.length, store.receipt, store.setScreen]);

  // Scroll to top when transitioning between the 5 screens
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [store.screen]);

  const handleMoveToWishlist = (productId: string, variantId: string) => {
    if (!store.wishlistIds.includes(productId)) {
      store.toggleWishlist(productId);
    }
    store.removeFromBag(productId, variantId);
  };

  const handleOrderComplete = (orderReceipt: OrderReceipt) => {
    store.completeOrderAndClearBag(orderReceipt);
    void account.recordOrder(orderReceipt);
  };

  const hasBottomMobileBar =
    (store.screen === 'bag' && store.bagLines.length > 0) || store.screen === 'checkout';

  return (
    <div className="min-h-dvh flex flex-col bg-[#F8F6EF] text-[#191914]">
      <HeaderAndRail
        activeScreen={store.screen}
        bagCount={store.totals.itemCount}
        user={account.user}
        profile={account.profile}
        onNavigate={store.setScreen}
        onOpenAccount={() => setAccountModalOpen(true)}
      />

      <main className="flex-1">
        {store.screen === 'listing' && (
          <ProductListingScreen
            wishlistIds={store.wishlistIds}
            onToggleWishlist={store.toggleWishlist}
            onAddToBag={store.addToBag}
            onGoToBag={() => store.setScreen('bag')}
          />
        )}

        {store.screen === 'bag' && (
          <BagScreen
            lines={store.bagLines}
            totals={store.totals}
            appliedCoupon={store.appliedCoupon}
            couponNotice={store.couponNotice}
            onDismissCouponNotice={() => store.setCouponNotice(null)}
            onUpdateQuantity={store.updateBagQuantity}
            onChangeVariant={store.changeBagVariant}
            onRemoveItem={store.removeFromBag}
            onRestoreItem={store.restoreBagItem}
            onMoveToWishlist={handleMoveToWishlist}
            onRemoveCoupon={() => store.applyCoupon(null)}
            onGoToCoupons={() => store.setScreen('coupons')}
            onGoToCheckout={() => store.setScreen('checkout')}
            onBackToCatalog={() => store.setScreen('listing')}
          />
        )}

        {store.screen === 'coupons' && (
          <CouponsScreen
            lines={store.bagLines}
            totals={store.totals}
            appliedCouponCode={store.appliedCouponCode}
            onApplyCoupon={(code) => {
              store.applyCoupon(code);
              store.setScreen('bag');
            }}
            onRemoveCoupon={() => store.applyCoupon(null)}
            onBackToBag={() => store.setScreen('bag')}
            onBackToCatalog={() => store.setScreen('listing')}
          />
        )}

        {store.screen === 'checkout' && store.bagLines.length > 0 && (
          <CheckoutScreen
            lines={store.bagLines}
            totals={store.totals}
            appliedCoupon={store.appliedCoupon}
            addresses={store.addresses}
            selectedAddress={store.selectedAddress}
            onSelectAddress={store.setSelectedAddressId}
            onAddAddress={store.addAddress}
            lastPaymentMethod={store.lastPaymentMethod}
            onChangePaymentMethod={store.setLastPaymentMethod}
            deliverySlot={store.deliverySlot}
            onChangeDeliverySlot={store.setDeliverySlot}
            onBackToBag={() => store.setScreen('bag')}
            onOrderComplete={handleOrderComplete}
            accountName={account.profile?.displayName || account.user?.displayName || ''}
            accountPhone={account.profile?.phone || ''}
          />
        )}

        {store.screen === 'success' && store.receipt && (
          <SuccessScreen
            receipt={store.receipt}
            onContinueShopping={store.continueShopping}
            onRetryPayment={() => store.setScreen('checkout')}
          />
        )}
      </main>

      <footer
        className={`border-t border-[#CBC9BE] bg-[#F8F6EF] mt-12 ${
          hasBottomMobileBar ? 'pb-20 lg:pb-0' : ''
        }`}
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#595951]">
          <div className="flex items-center gap-2">
            <span
              className="w-4 h-4 rounded-full vinyl-ring-mark shrink-0"
              aria-hidden="true"
            />
            <span className="font-display font-black text-sm tracking-[-0.03em] text-[#191914]">
              Aakaar.
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] uppercase tracking-wider">
              Bengaluru &amp; Jaipur Studio Objects
            </span>
          </div>
          <div className="flex items-center gap-3">
            <PWAInstallButton />
          </div>
        </div>
      </footer>

      <AccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        user={account.user}
        profile={account.profile}
        orders={account.orders}
        authBusy={account.authBusy}
        authError={account.authError}
        onClearError={account.clearAuthError}
        onSignInGoogle={account.signInWithGoogle}
        onSignUpEmail={account.signUpWithEmail}
        onSignInEmail={account.signInWithEmail}
        onUpdateDetails={account.updateAccountDetails}
        onSignOut={account.signOutAccount}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
