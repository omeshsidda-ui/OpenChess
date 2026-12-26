import '@/shared/styles/design-tokens.css';
import '@/shared/styles/base-board.css';
import '@/shared/styles/sheet-motion.css';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import { readStorageItem } from '@/shared/lib/safeStorage';

for (const key of ['board', 'coordinates', 'motion', 'highlight', 'hints']) {
  const value = readStorageItem('openchess-' + key);
  if (value) document.documentElement.dataset[key] = value;
}

createRoot(document.getElementById('root')!).render(<App />);
