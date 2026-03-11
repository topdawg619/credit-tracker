import { AlertTriangle, X, ZapOff } from 'lucide-react';
import { useState } from 'react';

export default function AlertBanner({ alerts }) {
  const [dismissed, setDismissed] = useState(new Set());

  const visible = alerts.filter((_, i) => !dismissed.has(i));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-2 mb-6">
      {visible.map((alert, idx) => {
        const actualIdx = alerts.indexOf(alert);
        const isDanger = alert.severity === 'danger';
        return (
          <div
            key={idx}
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm font-medium ${
              isDanger
                ? 'bg-red-950/60 border-red-700/60 text-red-300'
                : 'bg-yellow-950/60 border-yellow-700/60 text-yellow-300'
            }`}
          >
            {isDanger ? (
              <ZapOff className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-yellow-400" />
            )}
            <span className="flex-1">{alert.message}</span>
            <button
              onClick={() => setDismissed(new Set([...dismissed, actualIdx]))}
              className="opacity-60 hover:opacity-100 transition-opacity"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
