import { utilColor } from '../lib/utils';

export default function UtilizationGauge({ pct }) {
  const clamped = Math.min(100, Math.max(0, pct || 0));
  const color = utilColor(clamped);
  
  // SVG arc math
  const r = 70;
  const cx = 90;
  const cy = 90;
  const startAngle = 210; // degrees
  const endAngle = 330;   // degrees
  const totalArc = 360 - startAngle + endAngle; // 300 degrees arc
  const filledArc = (clamped / 100) * totalArc;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const point = (angle) => ({
    x: cx + r * Math.cos(toRad(angle)),
    y: cy + r * Math.sin(toRad(angle)),
  });

  const arcPath = (start, sweep) => {
    const p1 = point(start);
    const p2 = point(start + sweep);
    const large = sweep > 180 ? 1 : 0;
    return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${large} 1 ${p2.x} ${p2.y}`;
  };

  const bgPath = arcPath(startAngle, totalArc);
  const fgPath = arcPath(startAngle, filledArc);

  const thresholdAngle = startAngle + (30 / 100) * totalArc;
  const thresholdPt = point(thresholdAngle);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 180 120" className="w-52 h-36">
        {/* Background arc */}
        <path d={bgPath} fill="none" stroke="#1e3a6e" strokeWidth="14" strokeLinecap="round" />
        {/* Filled arc */}
        {clamped > 0 && (
          <path d={fgPath} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round" />
        )}
        {/* 30% threshold marker */}
        <circle cx={thresholdPt.x} cy={thresholdPt.y} r="4" fill="#f97316" opacity="0.9" />

        {/* Center text */}
        <text x={cx} y={cy + 2} textAnchor="middle" fill={color} fontSize="22" fontWeight="bold" fontFamily="system-ui">
          {clamped.toFixed(1)}%
        </text>
        <text x={cx} y={cy + 18} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="system-ui">
          UTILIZATION
        </text>
      </svg>

      <div className="flex items-center gap-2 mt-1">
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <span className="w-2 h-2 rounded-full bg-orange-500 inline-block" />
          30% target
        </div>
        <span className={`text-xs font-semibold ${
          clamped >= 30 ? 'text-red-400' : 'text-emerald-400'
        }`}>
          {clamped >= 30 ? '⚠ Above Target' : '✓ Good'}
        </span>
      </div>
    </div>
  );
}
