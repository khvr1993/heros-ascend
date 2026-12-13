import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Register PWA service worker in production (or opt-in dev SW mode via VITE_PWA_DEV=true)
if (import.meta.env.PROD || import.meta.env.VITE_PWA_DEV === 'true') {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      window.dispatchEvent(new CustomEvent('hero-ascent-sw-update'));
      if (document.body.dataset.state !== 'playing') {
        void updateSW(true);
      } else {
        window.addEventListener(
          'hero-ascent:match-ended',
          () => {
            void updateSW(true);
          },
          { once: true }
        );
      }
    },
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        (window as unknown as { __HERO_ASCENT_SW_REG__?: ServiceWorkerRegistration }).__HERO_ASCENT_SW_REG__ =
          registration;
      }
    },
  });
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      registrations.forEach((registration) => {
        void registration.unregister();
      });
    })
    .catch(() => {
      // Ignore cleanup errors in restricted browser contexts
    });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
