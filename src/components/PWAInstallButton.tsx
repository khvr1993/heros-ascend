import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'toolbar' | 'hero';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'toolbar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Suppress button when already running in standalone installed mode
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop direct install prompt
  if (isInstallable) {
    if (variant === 'hero') {
      return (
        <button
          type="button"
          data-testid="pwa-install-btn"
          onClick={() => {
            void install();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/55 bg-amber-500/15 px-4 py-3 text-sm font-bold text-amber-200 transition-colors hover:border-amber-300 hover:bg-amber-500/25 hover:text-white whitespace-nowrap cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Install App
        </button>
      );
    }

    return (
      <button
        type="button"
        tabIndex={-1}
        data-testid="pwa-install-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          void install();
        }}
        aria-label="Install Hero Ascent App"
        title="Install App"
        className="flex h-9 items-center gap-1.5 rounded-lg border border-amber-400/55 bg-amber-500/15 px-2.5 text-xs font-bold text-amber-200 transition-colors hover:border-amber-300 hover:bg-amber-500/25 hover:text-white whitespace-nowrap cursor-pointer"
      >
        <Download className="h-4 w-4" />
        <span className="hidden sm:inline">Install</span>
      </button>
    );
  }

  // iOS Safari guided Add to Home Screen flow
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          tabIndex={variant === 'toolbar' ? -1 : 0}
          data-testid="pwa-install-ios-btn"
          onClick={(e) => {
            if (variant === 'toolbar') e.currentTarget.blur();
            setShowIOSGuide(true);
          }}
          aria-label="Install Hero Ascent on iPhone or iPad"
          title="Install on iOS"
          className={
            variant === 'hero'
              ? 'inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#121926] px-4 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-amber-400/50 hover:text-white whitespace-nowrap cursor-pointer'
              : 'flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#121926] px-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-amber-400/50 hover:text-white whitespace-nowrap cursor-pointer'
          }
        >
          <Download className="h-4 w-4" />
          <span className={variant === 'toolbar' ? 'hidden sm:inline' : ''}>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#101725] p-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="ios-install-title"
                  className="font-display text-2xl font-extrabold tracking-wide text-white"
                >
                  Install Hero Ascent
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-amber-300">1.</span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1 text-white"><Share className="h-3.5 w-3.5 text-sky-300" /> Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-amber-300">2.</span>
                  <span>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-amber-300">3.</span>
                  <span>
                    Tap <strong className="text-amber-300">Add</strong> to launch Hero Ascent full-screen offline!
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-lg bg-amber-400 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                Got It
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
      aria-live="polite"
      className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-lg border border-amber-400/50 bg-[#181622]/95 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>Offline Mode — Hero Ascent plays offline</span>
    </div>
  );
};
