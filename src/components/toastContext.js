import { createContext, useContext } from 'react';

export const ToastContext = createContext(() => {});

// Usage: const showToast = useToast(); showToast('Saved'); showToast('Failed', 'error');
export const useToast = () => useContext(ToastContext);
