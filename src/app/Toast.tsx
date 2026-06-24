import { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useStore } from '../state/store';

export default function Toast() {
  const toast = useStore((s) => s.toast);
  const clear = useStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clear, 3200);
    return () => clearTimeout(t);
  }, [toast, clear]);

  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-teal3/40 bg-teal px-4 py-2.5 text-sm font-medium text-white shadow-cardHover"
    >
      <CheckCircle2 className="h-4 w-4 text-teal3" aria-hidden />
      {toast}
    </div>
  );
}
