import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success', duration = 3800) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type, duration }]);
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-4 z-[9999] flex w-full max-w-sm flex-col gap-2.5"
      >
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          const isInfo = toast.type === 'info';
          return (
            <div
              key={toast.id}
              role={isError ? 'alert' : 'status'}
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-md animate-fade-in ${
                isError
                  ? 'border-red-200 bg-red-50/95 text-red-900'
                  : isInfo
                    ? 'border-neutral-200 bg-white/95 text-neutral-900'
                    : 'border-emerald-200 bg-emerald-50/95 text-emerald-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {isError ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                ) : isInfo ? (
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                )}
                <span className="flex-1">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="rounded-full p-0.5 opacity-70 transition hover:bg-black/5 hover:opacity-100"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <span
                aria-hidden="true"
                className={`toast-progress pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] origin-left ${
                  isError ? 'bg-red-500/70' : isInfo ? 'bg-neutral-400/70' : 'bg-emerald-500/70'
                }`}
                style={{ '--toast-duration': `${toast.duration}ms` }}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
