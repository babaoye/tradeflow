import { useCallback } from 'react';
import { useToast as useToastContext } from '../components/ui/Toast';

export function useToast() {
  const { addToast, removeToast, toasts } = useToastContext();

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      addToast(message, type);
    },
    [addToast]
  );

  const hideToast = useCallback(
    (id: string) => {
      removeToast(id);
    },
    [removeToast]
  );

  return {
    showToast,
    hideToast,
    toasts,
  };
}