import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './lib/install'; // listens early for the browser's install offer
import { isRtl, loadArabicWords } from './i18n';

// Arabic users first download the Arabic words, then the app. The app is loaded
// after that on purpose: some screens translate their labels as soon as they load.
async function start() {
  if (isRtl) loadArabicWords((await import('./i18n/ar')).AR);
  const [{ default: App }, { ToastProvider }] = await Promise.all([import('./App.jsx'), import('./components/Toast.jsx')]);
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <ToastProvider>
          <App />
        </ToastProvider>
      </BrowserRouter>
    </StrictMode>
  );
}
start();
