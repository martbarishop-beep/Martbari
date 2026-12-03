import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n';
import './index.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!, {
  onUncaughtError: (error, errorInfo) => {
    console.error('[MartBari Uncaught Error]:', error, errorInfo);
  },
  onCaughtError: (error, errorInfo) => {
    console.error('[MartBari Caught Error]:', error, errorInfo);
  },
  onRecoverableError: (error, errorInfo) => {
    console.warn('[MartBari Recoverable Error]:', error, errorInfo);
  },
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
