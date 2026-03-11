import { useState } from 'react';
import { Edit2, Trash2, ChevronDown, ChevronUp, DollarSign } from 'lucide-react';
import { fmt$, fmtPct, formatDate, daysUntil, utilColor, statusConfig } from '../lib/utils';
import CardForm from './CardForm';
import PaymentModal from './PaymentModal';
import { deleteCard } from '../lib/api';

export default function CardRow({ card, onRefresh }) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);

  const util = card.utilization_pct || 0;
  const color = utilColor(util);
  const status = statusConfig[card.status] || statusConfig.on_track;
  const dueIn = daysUntil(card.due_date);
  const stmtIn = daysUntil(card.statement_date);

  const handleDelete = async () => {
    if (!confirm(`Delete ${card.name}?`)) return;
    await deleteCard(card.id);
    onRefresh();
  };

  if (editing) {
    return (
      <div className="rounded-2xl border border-[#1e3a6e]/60 bg-[#0a1628] p-5">
        <CardForm
          initial={card}
          onSave={() => { setEditing(false); onRefresh(); }}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <>
      {paying && (
        <PaymentModal
          card={card}
          onClose={() => { setPaying(false); onRefresh(); }}
        />
      )}

      <div className="rounded-2xl border border-[#1e3a6e]/40 bg-[#0a1628] overflow-hidden">
        {/* Main row */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Card info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-white">{card.name}</span>
              <span className="text-xs text-slate-500">{card.bank}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${status.bg} ${status.text} ${status.border}`}>
                {status.label}
              </span>
            </div>
            <div className="flex gap-4 mt-1.5 text-sm text-slate-400 flex-wrap">
              <span>Balance: <span className="text-white font-medium">{fmt$(card.balance)}</span></span>
              <span>Limit: <span className="text-slate-300">{fmt$(card.credit_limit)}</span></span>
              <span>Min: <span className="text-slate-300">{fmt$(card.minimum_payment)}</span></span>
            </div>
          </div>

          {/* Utilization bar */}
          <div className="sm:w-36">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">Utilization</span>
              <span className="font-semibold" style={{ color }}>{fmtPct(util)}</span>
            </div>
            <div className="h-2 rounded-full bg-[#162a54] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, util)}%`, backgroundColor: color }}
              />
            </div>
            {util >= 30 && (
              <div className="text-xs text-orange-400 mt-1">⚠ Over 30% target</div>
            )}
          </div>

          {/* Dates */}
          <div className="sm:w-40 text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Statement:</span>
              <span className={`font-medium ${stmtIn !== null && stmtIn <= 5 && card.balance > 0 ? 'text-red-400' : 'text-slate-300'}`}>
                {formatDate(card.statement_date)}
                {stmtIn !== null && stmtIn >= 0 && stmtIn <= 5 && card.balance > 0 && (
                  <span className="ml-1 text-red-400 font-bold">({stmtIn}d!)</span>
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Due:</span>
              <span className={`font-medium ${dueIn !== null && dueIn <= 7 ? 'text-red-400' : 'text-slate-300'}`}>
                {formatDate(card.due_date)}
                {dueIn !== null && dueIn >= 0 && dueIn <= 7 && (
                  <span className="ml-1 text-red-400 font-bold">({dueIn}d)</span>
                )}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaying(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-emerald-900/40 hover:bg-emerald-800/60 text-emerald-400 rounded-lg border border-emerald-700/40 transition-colors font-medium"
            >
              <DollarSign className="w-3 h-3" /> Pay
            </button>
            <button
              onClick={() => setEditing(true)}
              className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-900/20 rounded-lg transition-colors"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Expanded detail */}
        {expanded && (
          <div className="border-t border-[#1e3a6e]/40 px-4 py-3 bg-[#050d1a]/50">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500 mb-1">Available Credit</div>
                <div className="font-semibold text-emerald-400">{fmt$(card.credit_limit - card.balance)}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Full Balance to Pay</div>
                <div className="font-semibold text-white">{fmt$(card.balance)}</div>
                <div className="text-xs text-orange-400 mt-0.5">Pay before statement date!</div>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Statement Closes</div>
                <div className={`font-semibold ${stmtIn !== null && stmtIn <= 5 ? 'text-red-400' : 'text-slate-200'}`}>
                  {formatDate(card.statement_date)}
                </div>
                {stmtIn !== null && stmtIn >= 0 && (
                  <div className={`text-xs mt-0.5 ${stmtIn <= 5 ? 'text-red-400' : 'text-slate-500'}`}>
                    {stmtIn === 0 ? 'Closes today!' : `In ${stmtIn} day${stmtIn === 1 ? '' : 's'}`}
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Payment Due</div>
                <div className={`font-semibold ${dueIn !== null && dueIn <= 7 ? 'text-red-400' : 'text-slate-200'}`}>
                  {formatDate(card.due_date)}
                </div>
                {dueIn !== null && dueIn >= 0 && (
                  <div className={`text-xs mt-0.5 ${dueIn <= 7 ? 'text-red-400' : 'text-slate-500'}`}>
                    {dueIn === 0 ? 'Due today!' : `In ${dueIn} day${dueIn === 1 ? '' : 's'}`}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-3 p-3 rounded-xl bg-orange-950/30 border border-orange-700/30 text-xs text-orange-300">
              <strong>⚡ Credit Bureau Reporting:</strong> Your balance is reported to credit bureaus on the statement closing date.
              To report a $0 balance, pay the full <strong>{fmt$(card.balance)}</strong> BEFORE {formatDate(card.statement_date)}.
            </div>
          </div>
        )}
      </div>
    </>
  );
}
