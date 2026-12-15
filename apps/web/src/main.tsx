import './ui/design-tokens.css';
import './ui/base-board.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { readStorageItem } from './safeStorage';

for (const key of ['board', 'coordinates', 'motion', 'highlight', 'hints']) {
  const value = readStorageItem('openchess-' + key);
  if (value) document.documentElement.dataset[key] = value;
}

createRoot(document.getElementById('root')!).render(<App />);
