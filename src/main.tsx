import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

const PRELOAD_RELOAD_KEY = 'axionbrief-preload-reload-at';
const PRELOAD_RELOAD_COOLDOWN_MS = 60_000;

window.addEventListener('vite:preloadError', (event) => {
  if (navigator.onLine === false) {
    event.preventDefault();
    return;
  }
  try {
    const rawLast = sessionStorage.getItem(PRELOAD_RELOAD_KEY);
    const lastAttempt = rawLast ? Number(rawLast) : 0;
    const now = Date.now();
    if (Number.isFinite(lastAttempt) && now - lastAttempt < PRELOAD_RELOAD_COOLDOWN_MS) {
      return;
    }
    sessionStorage.setItem(PRELOAD_RELOAD_KEY, String(now));
    event.preventDefault();
    window.location.reload();
  } catch {
    // Restricted storage: let per-component ErrorBoundary handle the missing chunk cleanly.
  }
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    try {
      void navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
    } catch {
      // Ignore registration failures in restricted browser contexts.
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
