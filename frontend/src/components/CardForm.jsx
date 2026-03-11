import { useState } from 'react';
import { createCard, updateCard } from '../lib/api';

const empty = {
  name: '', bank: '', balance: '', credit_limit: '',
  statement_date: '', due_date: '', minimum_payment: '',
};

export default function CardForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial ? { ...initial } : { ...empty });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.bank) return setError('Card name and bank are required.');
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        balance: parseFloat(form.balance) || 0,
        credit_limit: parseFloat(form.credit_limit) || 0,
        minimum_payment: parseFloat(form.minimum_payment) || 0,
        statement_date: form.statement_date || null,
        due_date: form.due_date || null,
      };
      if (initial?.id) await updateCard(initial.id, payload);
      else await createCard(payload);
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setSaving(false);
    }
  };

  const field = (label, key, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-xs text-slate-400 mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={set(key)}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-sm bg-[#050d1a] border border-[#1e3a6e]/60 rounded-lg text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500/60 transition-colors"
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h3 className="text-sm font-semibold text-white">{initial?.id ? 'Edit Card' : 'Add New Card'}</h3>
      {error && <div className="text-xs text-red-400 bg-red-950/30 border border-red-700/30 rounded-lg px-3 py-2">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {field('Card Name *', 'name', 'text', 'e.g. Chase Sapphire')}
        {field('Bank *', 'bank', 'text', 'e.g. Chase')}
        {field('Current Balance ($)', 'balance', 'number', '0.00')}
        {field('Credit Limit ($)', 'credit_limit', 'number', '5000')}
        {field('Statement Closing Date', 'statement_date', 'date')}
        {field('Payment Due Date', 'due_date', 'date')}
        {field('Minimum Payment ($)', 'minimum_payment', 'number', '25.00')}
      </div>
      <div className="p-3 bg-orange-950/20 border border-orange-700/30 rounded-lg text-xs text-orange-300">
        ⚡ <strong>Tip:</strong> Statement Closing Date is when your balance is reported to credit bureaus. Pay the full balance BEFORE this date to report $0.
      </div>
      <div className="flex gap-2 justify-end">
        {onCancel && (
          <button type="button" onClick={onCancel}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white border border-[#1e3a6e]/60 rounded-lg transition-colors">
            Cancel
          </button>
        )}
        <button type="submit" disabled={saving}
          className="px-4 py-2 text-sm font-medium bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition-colors disabled:opacity-50">
          {saving ? 'Saving…' : initial?.id ? 'Update Card' : 'Add Card'}
        </button>
      </div>
    </form>
  );
}
