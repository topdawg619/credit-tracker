export default function StatCard({ label, value, sub, icon: Icon, color = 'text-emerald-400', warning }) {
  return (
    <div className={`rounded-2xl border p-5 flex flex-col gap-2 ${
      warning
        ? 'bg-red-950/30 border-red-700/40'
        : 'bg-[#0a1628] border-[#1e3a6e]/40'
    }`}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400 font-medium tracking-wide uppercase">{label}</span>
        {Icon && <Icon className={`w-4 h-4 ${color} opacity-70`} />}
      </div>
      <div className={`text-2xl font-bold ${warning ? 'text-red-400' : color}`}>{value}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </div>
  );
}
