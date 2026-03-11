import { useState, useEffect, useCallback, useRef } from 'react'
import bureauData from '../data/creditBureaus.json'

// ─── Constants ────────────────────────────────────────────────────────────────

const SCORE_BANDS = [
  { min: 300, max: 579, label: 'Poor',        color: '#ef4444' },
  { min: 580, max: 669, label: 'Fair',        color: '#f97316' },
  { min: 670, max: 739, label: 'Good',        color: '#eab308' },
  { min: 740, max: 799, label: 'Very Good',   color: '#84cc16' },
  { min: 800, max: 850, label: 'Exceptional', color: '#22c55e' },
]

const FICO_FACTORS = [
  { key: 'paymentHistory',    label: 'Payment History',    weight: 35, color: '#6366f1' },
  { key: 'creditUtilization', label: 'Credit Utilization', weight: 30, color: '#0ea5e9' },
  { key: 'lengthOfHistory',   label: 'Length of History',  weight: 15, color: '#f59e0b' },
  { key: 'newCredit',         label: 'New Credit',         weight: 10, color: '#ec4899' },
  { key: 'creditMix',         label: 'Credit Mix',         weight: 10, color: '#10b981' },
]

// Build bureau cards from the real JSON data
const BUREAU_ACCENT = {
  equifax:    'border-red-400',
  experian:   'border-blue-400',
  transunion: 'border-purple-400',
  fico8:      'border-indigo-400',
  fico9:      'border-cyan-400',
  vantage30:  'border-orange-400',
  vantage40:  'border-teal-400',
}
const BUREAU_LOGO = {
  equifax: '🏦', experian: '💳', transunion: '📊',
  fico8: '📈', fico9: '📉', vantage30: '⚖️', vantage40: '🔮',
}

// Select the 3 main bureau models + FICO 8 to display
const FEATURED_MODELS = ['equifax', 'experian', 'transunion']

const BUREAUS = bureauData.scoringModels
  .filter(m => FEATURED_MODELS.includes(m.id))
  .map(m => ({
    id:      m.id,
    name:    m.name,
    model:   m.shortName ?? m.name,
    logo:    BUREAU_LOGO[m.id] ?? '🏛️',
    accent:  BUREAU_ACCENT[m.id] ?? 'border-slate-500',
    factors: m.factors.map(f => ({ label: f.name, weight: f.weight })),
    notes:   (m.keyDifferences ?? [])[0] ?? '',
  }))

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getBand(score) {
  return SCORE_BANDS.find(b => score >= b.min && score <= b.max) ?? SCORE_BANDS[0]
}

/** Map UI inputs → backend API payload */
function toApiPayload(ui) {
  // Derive balance from utilization % × limit
  const totalBalance = Math.round((ui.utilization / 100) * ui.totalCreditLimit)
  // Derive on-time payment count from % (assume 50 total payments in history)
  const totalPmts      = Math.max(1, ui.latePayments + Math.round((ui.onTimePaymentsPct / 100) * 50))
  const onTimePayments = Math.round((ui.onTimePaymentsPct / 100) * totalPmts)

  return {
    currentScore:     ui.currentScore,
    totalCreditLimit: ui.totalCreditLimit,
    totalBalance,
    onTimePayments,
    latePayments:     ui.latePayments,
    oldestAccountAge: ui.oldestAccountMonths,
    newAccounts:      ui.newAccounts,
    hardInquiries:    ui.hardInquiries,
  }
}

/** Local FICO approximation — used when API is offline */
function approximateScore(ui) {
  let delta = 0
  if (ui.latePayments > 0)          delta -= ui.latePayments * 15
  if (ui.onTimePaymentsPct < 90)    delta -= (90 - ui.onTimePaymentsPct) * 0.5
  if (ui.utilization <= 10)         delta += 15
  else if (ui.utilization <= 30)    delta += 5
  else if (ui.utilization <= 50)    delta -= 10
  else if (ui.utilization <= 75)    delta -= 30
  else                              delta -= 60
  if (ui.oldestAccountMonths >= 120) delta += 10
  else if (ui.oldestAccountMonths >= 60) delta += 5
  else if (ui.oldestAccountMonths < 24)  delta -= 10
  if (ui.newAccounts > 3)           delta -= (ui.newAccounts - 3) * 8
  if (ui.hardInquiries > 2)         delta -= (ui.hardInquiries - 2) * 5
  return Math.min(850, Math.max(300, Math.round(ui.currentScore + delta)))
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreGauge({ score }) {
  const band = getBand(score)
  const pct  = (score - 300) / 550

  const cx = 120, cy = 115, r = 88
  const startAngle = -210
  const sweepAngle = 240

  function polarToXY(deg, radius) {
    const rad = (deg * Math.PI) / 180
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) }
  }

  function describeArc(startDeg, endDeg, radius) {
    const s = polarToXY(endDeg, radius)
    const e = polarToXY(startDeg, radius)
    return `M ${s.x} ${s.y} A ${radius} ${radius} 0 ${endDeg - startDeg > 180 ? 1 : 0} 0 ${e.x} ${e.y}`
  }

  const bandArcs = SCORE_BANDS.map(b => ({
    ...b,
    path: describeArc(
      startAngle + ((b.min - 300) / 550) * sweepAngle,
      startAngle + ((b.max - 300) / 550) * sweepAngle,
      r,
    ),
  }))

  const needleAngle = startAngle + pct * sweepAngle
  const tip = polarToXY(needleAngle, r - 10)

  return (
    <div className="flex flex-col items-center gap-3">
      <svg viewBox="0 0 240 175" className="w-64 h-44 drop-shadow-lg">
        {bandArcs.map(b => (
          <path key={b.label} d={b.path} fill="none" stroke={b.color}
            strokeWidth="14" strokeLinecap="round" opacity="0.85" />
        ))}
        <line x1={cx} y1={cy} x2={tip.x} y2={tip.y}
          stroke={band.color} strokeWidth="3" strokeLinecap="round"
          style={{ transition: 'all 0.6s ease-out' }} />
        <circle cx={cx} cy={cy} r="7" fill={band.color} />
        <text x={cx} y={cy + 28} textAnchor="middle" fontSize="30" fontWeight="700" fill={band.color}>
          {score}
        </text>
        <text x={cx} y={cy + 46} textAnchor="middle" fontSize="11" fill="#94a3b8">
          {band.label}
        </text>
        <text x="16" y="158" fontSize="9" fill="#64748b">300</text>
        <text x="206" y="158" fontSize="9" fill="#64748b">850</text>
      </svg>

      <div className="flex gap-1.5 flex-wrap justify-center">
        {SCORE_BANDS.map(b => (
          <span key={b.label} className="px-2 py-0.5 rounded-full text-xs font-medium text-white"
            style={{ backgroundColor: b.color, opacity: score >= b.min && score <= b.max ? 1 : 0.3 }}>
            {b.label}
          </span>
        ))}
      </div>
    </div>
  )
}

function FicoBreakdown({ breakdown }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">FICO Factor Weights</h3>
      {FICO_FACTORS.map(f => {
        const live = breakdown?.[f.key]
        return (
          <div key={f.key} className="space-y-0.5">
            <div className="flex items-center gap-3">
              <div className="w-36 text-xs text-slate-300 truncate">{f.label}</div>
              <div className="flex-1 bg-slate-700 rounded-full h-3 overflow-hidden">
                <div className="h-3 rounded-full transition-all duration-500"
                  style={{ width: `${f.weight}%`, backgroundColor: f.color }} />
              </div>
              <div className="text-xs font-bold w-8 text-right" style={{ color: f.color }}>{f.weight}%</div>
            </div>
            {live && (
              <div className="flex items-center gap-3 pl-0">
                <div className="w-36" />
                <div className="text-xs text-slate-500 italic">{live.label} — {live.details}</div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Slider({ label, value, min, max, step = 1, unit = '', onChange }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <label className="text-slate-300 font-medium">{label}</label>
        <span className="text-white font-bold">{value.toLocaleString()}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-indigo-500 cursor-pointer" />
      <div className="flex justify-between text-xs text-slate-500">
        <span>{min.toLocaleString()}{unit}</span>
        <span>{max.toLocaleString()}{unit}</span>
      </div>
    </div>
  )
}

function NumberInput({ label, value, min, max, onChange, prefix }) {
  return (
    <div className="space-y-1">
      <label className="text-sm text-slate-300 font-medium">{label}</label>
      <div className="flex items-center bg-slate-700 border border-slate-600 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500">
        {prefix && <span className="px-3 text-slate-400 text-sm select-none">{prefix}</span>}
        <input type="number" min={min} max={max} value={value}
          onChange={e => onChange(Math.min(max, Math.max(min, Number(e.target.value))))}
          className="flex-1 bg-transparent px-3 py-2 text-white text-sm focus:outline-none" />
      </div>
    </div>
  )
}

function ProjectionCard({ label, projectedScore, baseScore }) {
  const band  = getBand(projectedScore)
  const delta = projectedScore - baseScore
  return (
    <div className="bg-slate-700/50 border border-slate-600 rounded-xl p-4 flex items-center justify-between gap-4">
      <p className="text-sm text-slate-300 flex-1">{label}</p>
      <div className="text-right flex-shrink-0">
        <div className="text-2xl font-bold" style={{ color: band.color }}>{projectedScore}</div>
        <div className={`text-xs font-semibold ${delta >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          {delta >= 0 ? '+' : ''}{delta} pts
        </div>
      </div>
    </div>
  )
}

function RecommendationList({ recommendations, inputs, score }) {
  // Use backend recommendations if available, otherwise generate locally
  const tips = recommendations?.length > 0
    ? recommendations.map((t, i) => ({ icon: null, text: t, key: i }))
    : buildLocalTips(inputs, score)

  return (
    <div className="space-y-2">
      {tips.map((tip, i) => (
        <div key={i} className="flex gap-3 items-start bg-slate-700/40 rounded-lg p-3 border border-slate-600">
          {tip.icon && <span className="text-xl flex-shrink-0">{tip.icon}</span>}
          <p className="text-sm text-slate-300">{tip.text}</p>
        </div>
      ))}
    </div>
  )
}

function buildLocalTips(inputs, score) {
  const tips = []
  if (inputs.utilization > 30)
    tips.push({ icon: '💳', text: `Pay down balances to bring utilization below 30% (currently ${inputs.utilization}%).` })
  if (inputs.utilization > 10)
    tips.push({ icon: '🎯', text: 'Aim for under 10% utilization for maximum score impact.' })
  if (inputs.latePayments > 0)
    tips.push({ icon: '⏰', text: `${inputs.latePayments} late payment(s) on record. Set up autopay to prevent future misses.` })
  if (inputs.onTimePaymentsPct < 95)
    tips.push({ icon: '✅', text: `On-time rate is ${inputs.onTimePaymentsPct}%. Consistent on-time payments are the #1 factor.` })
  if (inputs.hardInquiries > 2)
    tips.push({ icon: '🔍', text: `${inputs.hardInquiries} hard inquiries. Avoid new credit apps for 6-12 months.` })
  if (inputs.newAccounts > 3)
    tips.push({ icon: '🆕', text: `${inputs.newAccounts} new accounts lowers your average age. Slow down on new applications.` })
  if (inputs.oldestAccountMonths < 60)
    tips.push({ icon: '📅', text: 'Keep your oldest account open to preserve credit history length.' })
  if (score >= 740)
    tips.push({ icon: '🌟', text: 'Great score! You likely qualify for the best rates and premium credit cards.' })
  if (tips.length === 0)
    tips.push({ icon: '✨', text: 'Your credit profile looks solid. Keep maintaining good habits!' })
  return tips
}

function BureauCard({ bureau }) {
  return (
    <div className={`bg-slate-800 border-2 ${bureau.accent} rounded-xl p-5 flex flex-col gap-3`}>
      <div className="flex items-center gap-3">
        <span className="text-2xl">{bureau.logo}</span>
        <div>
          <h3 className="font-bold text-white">{bureau.name}</h3>
          <p className="text-xs text-slate-400">{bureau.model}</p>
        </div>
      </div>
      <div className="space-y-1.5">
        {bureau.factors.map(f => (
          <div key={f.label} className="flex items-center gap-2">
            <div className="text-xs text-slate-400 w-36 truncate">{f.label}</div>
            <div className="flex-1 bg-slate-700 rounded-full h-2 overflow-hidden">
              <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${f.weight}%` }} />
            </div>
            <div className="text-xs text-slate-300 w-7 text-right font-semibold">{f.weight}%</div>
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-400 italic border-t border-slate-700 pt-2">{bureau.notes}</p>
    </div>
  )
}

function BureauSection({ bureauData }) {
  const [activeTab, setActiveTab] = useState('main')
  const allModels = bureauData.scoringModels ?? []
  const mainBureaus  = BUREAUS  // the 3 main bureau objects already built
  const allModelCards = allModels.map(m => ({
    id:      m.id,
    name:    m.name,
    model:   m.shortName ?? m.name,
    logo:    BUREAU_LOGO[m.id] ?? '🏛️',
    accent:  BUREAU_ACCENT[m.id] ?? 'border-slate-500',
    factors: m.factors.map(f => ({ label: f.name, weight: f.weight })),
    notes:   (m.keyDifferences ?? [])[0] ?? (m.notes ?? ''),
  }))

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-indigo-400">🏛️ Credit Bureau Scoring Models</h2>
          <p className="text-slate-400 text-sm mt-1">
            Each scoring model weights your factors differently. Compare how bureaus and FICO versions stack up.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('main')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeTab === 'main'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            Major Bureaus
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeTab === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            All {allModelCards.length} Models
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(activeTab === 'main' ? mainBureaus : allModelCards).map(b => (
          <BureauCard key={b.id ?? b.name} bureau={b} />
        ))}
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CreditScoreSimulator() {
  const [inputs, setInputs] = useState({
    currentScore:        680,
    totalCreditLimit:    10000,
    utilization:         35,
    onTimePaymentsPct:   92,
    latePayments:        1,
    oldestAccountMonths: 72,
    newAccounts:         2,
    hardInquiries:       1,
  })

  const [result, setResult]       = useState(null)
  const [displayScore, setScore]  = useState(680)
  const [loading, setLoading]     = useState(false)
  const [apiError, setApiError]   = useState(false)
  const debounceRef = useRef(null)

  const set = key => val => setInputs(prev => ({ ...prev, [key]: val }))

  const calculate = useCallback(async (ui) => {
    setLoading(true)
    try {
      const payload = toApiPayload(ui)
      const res = await fetch('/api/simulator/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000),
      })
      if (!res.ok) throw new Error('API error')
      const data = await res.json()
      const r = data.result ?? data
      setScore(r.estimatedFICO ?? approximateScore(ui))
      setResult(r)
      setApiError(false)
    } catch {
      setApiError(true)
      const base = approximateScore(ui)
      setScore(base)
      setResult({
        estimatedFICO: base,
        recommendations: [],
        projections: {
          utilUnder10pct: { projectedScore: approximateScore({ ...ui, utilization: 10 }),  scoreDelta: 0 },
          utilUnder20pct: { projectedScore: approximateScore({ ...ui, utilization: 20 }),  scoreDelta: 0 },
          sixMoreOnTime:  { projectedScore: approximateScore({ ...ui, onTimePaymentsPct: Math.min(100, ui.onTimePaymentsPct + 10), latePayments: Math.max(0, ui.latePayments - 1) }), scoreDelta: 0 },
        },
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => calculate(inputs), 400)
    return () => clearTimeout(debounceRef.current)
  }, [inputs, calculate])

  // Normalize projections regardless of API format
  const projections = result?.projections
    ? {
        utilization10: result.projections.utilUnder10pct?.projectedScore
          ?? approximateScore({ ...inputs, utilization: 10 }),
        utilization20: result.projections.utilUnder20pct?.projectedScore
          ?? approximateScore({ ...inputs, utilization: 20 }),
        sixMoreOnTime: result.projections.sixMoreOnTime?.projectedScore
          ?? approximateScore({ ...inputs, onTimePaymentsPct: Math.min(100, inputs.onTimePaymentsPct + 10) }),
      }
    : null

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Credit Score <span className="text-indigo-400">Simulator</span>
          </h1>
          <p className="text-slate-400 text-sm">
            Adjust the sliders to see how each factor impacts your score in real-time.
          </p>
          {apiError && (
            <span className="inline-flex items-center gap-2 bg-amber-900/40 border border-amber-600 rounded-lg px-4 py-2 text-amber-300 text-xs">
              ⚠️ Backend offline — showing local estimate
            </span>
          )}
        </div>

        {/* Main 3-col grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Left: Inputs ── */}
          <div className="lg:col-span-1 bg-slate-800 rounded-2xl p-6 border border-slate-700 space-y-5">
            <h2 className="text-lg font-bold text-indigo-400">📋 Your Credit Factors</h2>

            <Slider label="Current Credit Score" value={inputs.currentScore}
              min={300} max={850} onChange={set('currentScore')} />

            <NumberInput label="Total Credit Limit" value={inputs.totalCreditLimit}
              min={500} max={500000} onChange={set('totalCreditLimit')} prefix="$" />

            <Slider label="Credit Utilization" value={inputs.utilization}
              min={0} max={100} unit="%" onChange={set('utilization')} />

            <div className="text-xs text-slate-500 -mt-2">
              Balance ≈ ${Math.round(inputs.utilization / 100 * inputs.totalCreditLimit).toLocaleString()}
            </div>

            <hr className="border-slate-700" />

            <Slider label="On-Time Payments" value={inputs.onTimePaymentsPct}
              min={0} max={100} unit="%" onChange={set('onTimePaymentsPct')} />

            <NumberInput label="Late Payments (count)" value={inputs.latePayments}
              min={0} max={50} onChange={set('latePayments')} />

            <hr className="border-slate-700" />

            <NumberInput label="Age of Oldest Account (months)" value={inputs.oldestAccountMonths}
              min={0} max={600} onChange={set('oldestAccountMonths')} />

            <hr className="border-slate-700" />

            <NumberInput label="New Accounts (last 12 mo.)" value={inputs.newAccounts}
              min={0} max={20} onChange={set('newAccounts')} />

            <NumberInput label="Hard Inquiries" value={inputs.hardInquiries}
              min={0} max={20} onChange={set('hardInquiries')} />
          </div>

          {/* ── Center: Gauge + FICO chart ── */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 flex flex-col items-center gap-4">
              <h2 className="text-lg font-bold text-indigo-400 self-start">📈 Your Estimated Score</h2>
              {loading
                ? <div className="h-48 flex items-center justify-center">
                    <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                : <ScoreGauge score={displayScore} />
              }
            </div>
            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
              <FicoBreakdown breakdown={result?.breakdown} />
            </div>
          </div>

          {/* ── Right: Projections + Recs ── */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 space-y-4">
              <h2 className="text-lg font-bold text-indigo-400">🔮 What-If Projections</h2>
              {projections
                ? <div className="space-y-3">
                    <ProjectionCard label="If I pay down to 10% utilization"
                      projectedScore={projections.utilization10} baseScore={displayScore} />
                    <ProjectionCard label="If I pay down to 20% utilization"
                      projectedScore={projections.utilization20} baseScore={displayScore} />
                    <ProjectionCard label="If I make 6 more on-time payments"
                      projectedScore={projections.sixMoreOnTime} baseScore={displayScore} />
                  </div>
                : <p className="text-slate-500 text-sm animate-pulse">Calculating projections…</p>
              }
            </div>

            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 space-y-4">
              <h2 className="text-lg font-bold text-indigo-400">💡 Recommendations</h2>
              <RecommendationList
                recommendations={result?.recommendations}
                inputs={inputs}
                score={displayScore}
              />
            </div>
          </div>
        </div>

        {/* Bureau Cards */}
        <BureauSection bureauData={bureauData} />

        {/* Footer */}
        <p className="text-center text-xs text-slate-600 pb-6">
          Scores are estimates based on FICO® Score 8 methodology. Actual scores may vary by bureau and model version.
        </p>
      </div>
    </div>
  )
}
