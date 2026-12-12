import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Register PWA service worker for offline support; defer reload so active matches are never interrupted
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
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
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
