import { useCallback, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { ToastContext } from './toastContext';

const STYLES = {
  success: { box: 'bg-ink-900 text-white', icon: <CheckCircle2 className="w-4 h-4 text-sage-400" /> },
  error: { box: 'bg-danger-700 text-white', icon: <AlertTriangle className="w-4 h-4 text-danger-100" /> },
  info: { box: 'bg-brand-700 text-white', icon: <Info className="w-4 h-4 text-brand-100" /> }
};

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const showToast = useCallback((msg, type = 'success') => {
    clearTimeout(timer.current);
    setToast({ msg, type });
    timer.current = setTimeout(() => setToast(null), type === 'error' ? 6000 : 3800);
  }, []);

  const style = STYLES[toast?.type] || STYLES.success;

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`animate-call-pop fixed bottom-6 end-6 z-[60] max-w-sm px-4 py-3 rounded-xl text-xs font-semibold shadow-lg flex items-center gap-2.5 ${style.box}`}
        >
          {style.icon}
          <span>{toast.msg}</span>
        </div>
      )}
    </ToastContext.Provider>
  );
}
