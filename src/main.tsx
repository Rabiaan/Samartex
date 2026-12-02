import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const adobeFontsKitId = (
  import.meta.env.VITE_ADOBE_FONTS_KIT_ID ||
  import.meta.env.NEXT_PUBLIC_ADOBE_FONTS_KIT_ID ||
  ''
).trim();

if (/^[a-zA-Z0-9]{4,16}$/.test(adobeFontsKitId)) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://use.typekit.net/${encodeURIComponent(adobeFontsKitId)}.css`;
  document.head.appendChild(link);
}

createRoot(document.getElementById('root')!).render(<App />);
