import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline-first Service Worker for standalone PWA / offline caching
registerSW({immediate: true});

createRoot(document.getElementById('root')!).render(<App />);
