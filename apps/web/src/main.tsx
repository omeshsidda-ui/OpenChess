import './ui/design-tokens.css';
import { createRoot } from 'react-dom/client';
import App from './App';

for (const key of ['board', 'coordinates', 'motion', 'highlight', 'hints']) {
  const value = localStorage.getItem('openchess-' + key);
  if (value) document.documentElement.dataset[key] = value;
}

createRoot(document.getElementById('root')!).render(<App />);
