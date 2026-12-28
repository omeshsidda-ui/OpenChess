import '@/shared/styles/design-tokens.css';
import '@/shared/styles/base-board.css';
import '@/shared/styles/sheet-motion.css';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { readStorageItem } from '@/shared/lib/safeStorage';

const PRELOAD_RELOAD_KEY = 'openchess-preload-reload-v1';

window.addEventListener('vite:preloadError', (event) => {
  const urlKey = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  try {
    if (window.sessionStorage.getItem(PRELOAD_RELOAD_KEY) === urlKey) {
      return;
    }
    window.sessionStorage.setItem(PRELOAD_RELOAD_KEY, urlKey);
  } catch {
    // If sessionStorage is blocked (e.g. strict private browsing), let ErrorBoundary handle recovery.
    return;
  }
  event.preventDefault();
  window.location.reload();
});

for (const key of ['board', 'coordinates', 'motion', 'highlight', 'hints']) {
  const value = readStorageItem('openchess-' + key);
  if (value) document.documentElement.dataset[key] = value;
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
