import { useState } from 'react';
import { X } from 'lucide-react';
import { fmt$ } from '../lib/utils';
import { logPayment } from '../lib/api';

export default function PaymentModal({ card, onClose }) {
  const [amount, setAmount] = useState(card.balance.toFixed(2));
  const [type, setType] = useState('full');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await logPayment(card.id, { amount: parseFloat(amount), type, payment_date: date });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      setSaving(false);
    }
  };

  const presets = [
    { label: 'Full Balance', value: card.balance.toFixed(2), type: 'full' },
    { label: 'Minimum', value: (card.minimum_payment || 0).toFixed(2), type: 'minimum' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#0a1628] border border-[#1e3a6e]/60 rounded-2xl w-full max-w-sm shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-[#1e3a6e]/40">
          <div>
            <h2 className="font-semibold text-white">Log Payment</h2>
            <p className="text-xs text-slate-400">{card.name} · {card.bank}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="p-3 bg-[#050d1a] rounded-xl text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Current Balance</span>
              <span className="text-white font-semibold">{fmt$(card.balance)}</span>
            </div>
            <div className="flex justify-between text-slate-400 mt-1">
              <span>Minimum Payment</span>
              <span className="text-slate-300">{fmt$(card.minimum_payment)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            {presets.map(p => (
              <button
                key={p.type}
                type="button"
                onClick={() => { setAmount(p.value); setType(p.type); }}
                className={`flex-1 px-3 py-2 text-xs rounded-lg border transition-colors ${
                  type === p.type
                    ? 'bg-emerald-900/40 border-emerald-700/60 text-emerald-400'
                    : 'border-[#1e3a6e]/60 text-slate-400 hover:border-slate-500'
                }`}
              >
                {p.label}<br />
                <span className="font-semibold">{fmt$(parseFloat(p.value))}</span>
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Payment Amount</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setType('partial'); }}
              className="w-full px-3 py-2 text-sm bg-[#050d1a] border border-[#1e3a6e]/60 rounded-lg text-white focus:outline-none focus:border-emerald-500/60"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Payment Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#050d1a] border border-[#1e3a6e]/60 rounded-lg text-white focus:outline-none focus:border-emerald-500/60"
            />
          </div>

          {error && <div className="text-xs text-red-400">{error}</div>}

          <div className="p-3 bg-orange-950/20 border border-orange-700/30 rounded-lg text-xs text-orange-300">
            💡 Pay the <strong>full balance BEFORE</strong> the statement closing date to report $0 to credit bureaus.
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 text-sm font-medium bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition-colors disabled:opacity-50"
          >
            {saving ? 'Logging…' : `Log ${fmt$(parseFloat(amount) || 0)} Payment`}
          </button>
        </form>
      </div>
    </div>
  );
}
