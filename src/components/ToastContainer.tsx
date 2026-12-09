import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useMediConnect } from '../context/MediConnectContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useMediConnect();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info;
        const borderClass =
          toast.type === 'success'
            ? 'border-teal-300 bg-white'
            : toast.type === 'error'
              ? 'border-rose-300 bg-white'
              : 'border-sky-300 bg-white';
        const iconColor =
          toast.type === 'success'
            ? 'text-teal-600'
            : toast.type === 'error'
              ? 'text-rose-600'
              : 'text-sky-600';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto border ${borderClass} rounded-xl p-4 shadow-lg flex items-start gap-3`}
          >
            <Icon className={`w-5 h-5 ${iconColor} shrink-0 mt-0.5`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
