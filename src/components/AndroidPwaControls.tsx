import React, { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        data-testid="pwa-install-button"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#191914] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] text-[#F8F6EF] text-xs font-bold transition-all cursor-pointer min-h-[44px] active:scale-[0.98]"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Install Android App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#98978E] bg-[#F8F6EF] hover:bg-[#E1FA5A] text-[#191914] text-xs font-bold transition-all cursor-pointer min-h-[44px]"
        >
          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add to Home Screen</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#101008]/65 backdrop-blur-[2px] p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#F8F6EF] border border-[#CBC9BE] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4">
              <div className="w-10 h-1.5 bg-[#CBC9BE] rounded-full mx-auto sm:hidden" />
              <h3
                id="ios-install-title"
                className="font-display text-lg font-extrabold tracking-[-0.03em] text-[#191914]"
              >
                Install Aakaar on Mobile
              </h3>
              <p className="text-sm text-[#595951] leading-relaxed">
                1. Tap the <strong className="text-[#191914]">Share</strong> icon in your browser
                toolbar.
                <br />
                2. Scroll down and select <strong className="text-[#191914]">Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-full bg-[#191914] py-3 text-sm font-bold text-[#F8F6EF] hover:-translate-y-0.5 hover:shadow-[0_2px_0_#FF5030] transition-all cursor-pointer min-h-[44px]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-full bg-[#191914] border border-[#CBC9BE]/25 px-4 py-2 text-xs font-semibold text-[#F8F6EF] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#E1FA5A] shrink-0" aria-hidden="true" />
      <span>Offline mode — cached catalog &amp; saved bag active</span>
    </div>
  );
};
