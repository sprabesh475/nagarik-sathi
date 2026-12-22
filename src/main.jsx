import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Register Vite PWA Service Worker with automatic background updates
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('[Nagarik Sathi] App cached and ready to work offline.');
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
