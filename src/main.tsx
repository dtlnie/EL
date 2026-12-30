import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    window.dispatchEvent(new CustomEvent('pwa-update-available'));
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    // Check for a fresh version every time the app returns to foreground
    const check = () => {
      registration.update().catch(() => {});
    };
    window.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
    window.setInterval(check, 1000 * 60 * 15);
  },
});

window.addEventListener('pwa-apply-update', () => {
  updateSW(true);
});

createRoot(document.getElementById('root')!).render(<App />);
