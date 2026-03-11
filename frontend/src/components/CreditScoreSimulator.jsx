import { useState, useEffect, useCallback, useRef } from 'react'

// ─── Constants ────────────────────────────────────────────────────────────────

const SCORE_BANDS = [
  { min: 300, max: 579, label: 'Poor',        color: '#ef4444', bg: 'bg-red-500',        text: 'text-red-600',        ring: 'ring-red-400' },
  { min: 580, max: 669, label: 'Fair',        color: '#f97316', bg: 'bg-orange-500',     text: 'text-orange-600',     ring: 'ring-orange-400' },
  { min: 670, max: 739, label: 'Good',        color: '#eab308', bg: 'bg-yellow-500',     text: 'text-yellow-600',     ring: 'ring-yellow-400' },
  { min: 740, max: 799, label: 'Very Good',   color: '#84cc16', bg: 'bg-lime-500',       text: 'text-lime-600',       ring: 'ring-lime-400' },
  { min: 800, max: 850, label: 'Exceptional', color: '#22c55e', bg: 'bg-green-500',      text: 'text-green-600',      ring: 'ring-green-400' },
]

const FICO_FACTORS = [
  { key: 'paymentHistory',    label: 'Payment History',        weight: 35, color: '#6366f1' },
  { key: 'creditUtilization', label: 'Credit Utilization',     weight: 30, color: '#0ea5e9' },
  { key: 'lengthOfHistory',   label: 'Length of History',      weight: 15, color: '#f59e0b' },
  { key: 'newCredit',         label: 'New Credit',             weight: 10, color: '#ec4899' },
  { key: 'creditMix',        label: 'Credit Mix',             weight: 10, color: '#10b981' },
]

const BUREAUS = [
  {
    name: 'Equifax',
    model: 'FICO Score 8',
    logo: '🏦',
    accent: 'border-red-400',
    factors: [
      { label: 'Payment History',    weight: 35 },
      { label: 'Credit Utilization', weight: 30 },
      { label: 'Length of History',  weight: 15 },
      { label: 'New Credit',         weight: 10 },
      { label: 'Credit Mix',         weight: 10 },
    ],
    notes: 'Emphasizes recent payment behavior. Collections under $100 ignored.',
  },
  {
    name: 'Experian',
    model: 'FICO Score 9',
    logo: '💳',
    accent: 'border-blue-400',
    factors: [
      { label: 'Payment History',    weight: 35 },
      { label: 'Credit Utilization', weight: 30 },
      { label: 'Length of History',  weight: 15 },
      { label: 'New Credit',         weight: 10 },
      { label: 'Credit Mix',         weight: 10 },
    ],
    notes: 'Paid collections not penalized. Rental payment history may be included.',
  },
  {
    name: 'TransUnion',
    model: 'VantageScore 3.0',
    logo: '📊',
    accent: 'border-purple-400',
    factors: [
      { label: 'Payment History',    weight: 40 },
      { label: 'Age & Credit Mix',   weight: 21 },
      { label: 'Credit Utilization', weight: 20 },
      { label: 'Balances',           weight: 11 },
      { label: 'Recent Behavior',    weight:  5 },
      { label: 'New Credit',         weight:  3 },
    ],
    notes: 'Uses VantageScore model. Trended data (behavior over time) influences score.',
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getBand(score) {
  return SCORE_BANDS.find(b => score >= b.min && score <= b.max) || SCORE_BANDS[0]
}

/** Simple local FICO approximation used for projections when API is unavailable */
function approximateScore(inputs) {
  const {
    currentScore,
    utilization,
    onTimePaymentsPct,
    latePayments,
    oldestAccountMonths,
    newAccounts,
    hardInquiries,
  } = inputs

  let delta = 0

  // Payment history (35%) — penalise late payments heavily
  if (latePayments > 0) delta -= latePayments * 15
  if (onTimePaymentsPct < 90) delta -= (90 - onTimePaymentsPct) * 0.5

  // Utilization (30%) — ideal <10%, good <30%
  if (utilization <= 10) delta += 15
  else if (utilization <= 30) delta += 5
  else if (utilization <= 50) delta -= 10
  else if (utilization <= 75) delta -= 30
  else delta -= 60

  // Length of history (15%)
  if (oldestAccountMonths >= 120) delta += 10
  else if (oldestAccountMonths >= 60) delta += 5
  else if (oldestAccountMonths < 24) delta -= 10

  // New credit (10%)
  if (newAccounts > 3) delta -= (newAccounts - 3) * 8

  // Hard inquiries (10%)
  if (hardInquiries > 2) delta -= (hardInquiries - 2) * 5

  return Math.min(850, Math.max(300, Math.round(currentScore + delta)))
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreGauge({ score, animated }) {
  const band = getBand(score)
  const pct = (score - 300) / (850 - 300) // 0-1
  const displayRef = useRef(null)

  // SVG arc gauge
  const cx = 120, cy = 120, r = 90
  const startAngle = -210  // degrees from 3 o'clock (right)
  const sweepAngle = 240   // total sweep

  function polarToXY(angleDeg, radius) {
    const rad = (angleDeg * Math.PI) / 180
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) }
  }

  function describeArc(startDeg, endDeg, radius) {
    const start = polarToXY(endDeg, radius)
    const end   = polarToXY(startDeg, radius)
    const large = endDeg - startDeg > 180 ? 1 : 0
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${large} 0 ${end.x} ${end.y}`
  }

  // Draw coloured background bands
  const bandArcs = SCORE_BANDS.map(b => {
    const bStart = startAngle + ((b.min - 300) / 550) * sweepAngle
    const bEnd   = startAngle + ((b.max - 300) / 550) * sweepAngle
    return { ...b, path: describeArc(bStart, bEnd, r) }
  })

  // Needle
  const needleAngle = startAngle + pct * sweepAngle
  const needleTip   = polarToXY(needleAngle, r - 8)

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 240 180" className="w-64 h-48 drop-shadow-lg">
        {/* Band arcs */}
        {bandArcs.map(b => (
          <path
            key={b.label}
            d={b.path}
            fill="none"
            stroke={b.color}
            strokeWidth="14"
            strokeLinecap="round"
            opacity="0.85"
          />
        ))}
        {/* Needle */}
        <line
          x1={cx} y1={cy}
          x2={needleTip.x} y2={needleTip.y}
          stroke={band.color}
          strokeWidth="3"
          strokeLinecap="round"
          className={animated ? 'transition-all duration-700 ease-out' : ''}
        />
        <circle cx={cx} cy={cy} r="7" fill={band.color} />
        {/* Score text */}
        <text x={cx} y={cy + 30} textAnchor="middle" fontSize="28" fontWeight="700" fill={band.color}>
          {score}
        </text>
        <text x={cx} y={cy + 50} textAnchor="middle" fontSize="11" fill="#94a3b8">
          {band.label}
        </text>
        {/* Range labels */}
        <text x="20" y="160" fontSize="9" fill="#64748b">300</text>
        <text x="205" y="160" fontSize="9" fill="#64748b">850</text>
      </svg>

      {/* Color band legend */}
      <div className="flex gap-2 flex-wrap justify-center mt-1">
        {SCORE_BANDS.map(b => (
          <span
            key={b.label}
            className={`px-2 py-0.5 rounded-full text-xs font-medium text-white`}
            style={{ backgroundColor: b.color, opacity: score >= b.min && score <= b.max ? 1 : 0.35 }}
          >
            {b.label}
          </span>
        ))}
      </div>
    </div>
  )
}

function FicoBreakdown() {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">FICO Factor Weights</h3>
      {FICO_FACTORS.map(f => (
        <div key={f.key} className="flex items-center gap-3">
          <div className="w-36 text-xs text-slate-300 truncate">{f.label}</div>
          <div className="flex-1 bg-slate-700 rounded-full h-3 overflow-hidden">
            <div
              className="h-3 rounded-full transition-all duration-500"
              style={{ width: `${f.weight}%`, backgroundColor: f.color }}
            />
          </div>
          <div className="text-xs font-bold w-8 text-right" style={{ color: f.color }}>{f.weight}%</div>
        </div>
      ))}
    </div>
  )
}

function Slider({ label, value, min, max, step = 1, unit = '', onChange, color = 'indigo' }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <label className="text-slate-300 font-medium">{label}</label>
        <span className="text-white font-bold">{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-indigo-500 cursor-pointer"
      />
      <div className="flex justify-between text-xs text-slate-500">
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  )
}

function NumberInput({ label, value, min, max, onChange }) {
  return (
    <div className="space-y-1">
      <label className="text-sm text-slate-300 font-medium">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={e => onChange(Math.min(max, Math.max(min, Number(e.target.value))))}
        className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  )
}

function ProjectionCard({ label, projectedScore, baseScore }) {
  const band = getBand(projectedScore)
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

function RecommendationList({ inputs, score }) {
  const tips = []

  if (inputs.utilization > 30)
    tips.push({ icon: '💳', text: `Pay down balances to bring utilization below 30% (currently ${inputs.utilization}%).` })
  if (inputs.utilization > 10)
    tips.push({ icon: '🎯', text: 'Aim for under 10% utilization for maximum score impact.' })
  if (inputs.latePayments > 0)
    tips.push({ icon: '⏰', text: `You have ${inputs.latePayments} late payment(s). Set up autopay to prevent future misses.` })
  if (inputs.onTimePaymentsPct < 95)
    tips.push({ icon: '✅', text: `On-time payment rate is ${inputs.onTimePaymentsPct}%. Consistent on-time payments are the #1 factor.` })
  if (inputs.hardInquiries > 2)
    tips.push({ icon: '🔍', text: `${inputs.hardInquiries} hard inquiries detected. Avoid applying for new credit for 6-12 months.` })
  if (inputs.newAccounts > 3)
    tips.push({ icon: '🆕', text: `${inputs.newAccounts} new accounts in the last year lowers your average account age.` })
  if (inputs.oldestAccountMonths < 60)
    tips.push({ icon: '📅', text: 'Keep your oldest account open to preserve credit history length.' })
  if (score >= 740)
    tips.push({ icon: '🌟', text: 'Great score! You qualify for the best interest rates and premium credit cards.' })
  if (tips.length === 0)
    tips.push({ icon: '✨', text: 'Your credit profile looks solid. Keep maintaining good habits!' })

  return (
    <div className="space-y-2">
      {tips.map((tip, i) => (
        <div key={i} className="flex gap-3 items-start bg-slate-700/40 rounded-lg p-3 border border-slate-600">
          <span className="text-xl flex-shrink-0">{tip.icon}</span>
          <p className="text-sm text-slate-300">{tip.text}</p>
        </div>
      ))}
    </div>
  )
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
              <div
                className="h-2 rounded-full bg-indigo-500"
                style={{ width: `${f.weight}%` }}
              />
            </div>
            <div className="text-xs text-slate-300 w-7 text-right font-semibold">{f.weight}%</div>
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-400 italic border-t border-slate-700 pt-2">{bureau.notes}</p>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CreditScoreSimulator() {
  const [inputs, setInputs] = useState({
    currentScore:        680,
    utilization:         35,
    onTimePaymentsPct:   92,
    latePayments:        1,
    oldestAccountMonths: 72,
    newAccounts:         2,
    hardInquiries:       1,
  })

  const [calculatedScore, setCalculatedScore] = useState(680)
  const [projections, setProjections]         = useState(null)
  const [loading, setLoading]                 = useState(false)
  const [apiError, setApiError]               = useState(false)
  const debounceRef = useRef(null)

  // Helper to update a single input field
  const set = (key) => (val) => setInputs(prev => ({ ...prev, [key]: val }))

  // Call backend API (falls back to local calc on error)
  const calculate = useCallback(async (inp) => {
    setLoading(true)
    try {
      const res = await fetch('http://localhost:3001/api/simulator/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inp),
        signal: AbortSignal.timeout(4000),
      })
      if (!res.ok) throw new Error('API error')
      const data = await res.json()
      setCalculatedScore(data.score ?? approximateScore(inp))
      setProjections(data.projections ?? null)
      setApiError(false)
    } catch {
      // Fallback: calculate locally
      setApiError(true)
      const base = approximateScore(inp)
      setCalculatedScore(base)
      setProjections({
        utilization10: approximateScore({ ...inp, utilization: 10 }),
        utilization20: approximateScore({ ...inp, utilization: 20 }),
        sixMoreOnTime: approximateScore({ ...inp, onTimePaymentsPct: Math.min(100, inp.onTimePaymentsPct + 6), latePayments: Math.max(0, inp.latePayments - 1) }),
      })
    } finally {
      setLoading(false)
    }
  }, [])

  // Debounce API calls on input change
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => calculate(inputs), 400)
    return () => clearTimeout(debounceRef.current)
  }, [inputs, calculate])

  const band = getBand(calculatedScore)

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Credit Score <span className="text-indigo-400">Simulator</span>
          </h1>
          <p className="text-slate-400">Adjust the factors below to see how they impact your credit score in real-time.</p>
          {apiError && (
            <div className="inline-flex items-center gap-2 bg-amber-900/40 border border-amber-600 rounded-lg px-4 py-2 text-amber-300 text-sm">
              ⚠️ Backend offline — using local estimate
            </div>
          )}
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left: Inputs */}
          <div className="lg:col-span-1 space-y-6 bg-slate-800 rounded-2xl p-6 border border-slate-700">
            <h2 className="text-lg font-bold text-indigo-400">📋 Your Credit Factors</h2>

            <Slider
              label="Current Credit Score"
              value={inputs.currentScore}
              min={300} max={850}
              onChange={set('currentScore')}
            />

            <hr className="border-slate-700" />

            <Slider
              label="Credit Utilization"
              value={inputs.utilization}
              min={0} max={100}
              unit="%"
              onChange={set('utilization')}
            />

            <hr className="border-slate-700" />

            <Slider
              label="On-Time Payments"
              value={inputs.onTimePaymentsPct}
              min={0} max={100}
              unit="%"
              onChange={set('onTimePaymentsPct')}
            />

            <NumberInput
              label="Late Payments (count)"
              value={inputs.latePayments}
              min={0} max={50}
              onChange={set('latePayments')}
            />

            <hr className="border-slate-700" />

            <NumberInput
              label="Age of Oldest Account (months)"
              value={inputs.oldestAccountMonths}
              min={0} max={600}
              onChange={set('oldestAccountMonths')}
            />

            <hr className="border-slate-700" />

            <NumberInput
              label="New Accounts (last 12 months)"
              value={inputs.newAccounts}
              min={0} max={20}
              onChange={set('newAccounts')}
            />

            <NumberInput
              label="Hard Inquiries"
              value={inputs.hardInquiries}
              min={0} max={20}
              onChange={set('hardInquiries')}
            />
          </div>

          {/* Center: Score Gauge + FICO Breakdown */}
          <div className="lg:col-span-1 space-y-6">
            {/* Score Gauge */}
            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 flex flex-col items-center gap-4">
              <h2 className="text-lg font-bold text-indigo-400 self-start">📈 Your Score</h2>
              {loading ? (
                <div className="h-48 flex items-center justify-center">
                  <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <ScoreGauge score={calculatedScore} animated />
              )}
            </div>

            {/* FICO Breakdown */}
            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700">
              <FicoBreakdown />
            </div>
          </div>

          {/* Right: Projections + Recommendations */}
          <div className="lg:col-span-1 space-y-6">
            {/* Projections */}
            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 space-y-4">
              <h2 className="text-lg font-bold text-indigo-400">🔮 What-If Projections</h2>
              {projections ? (
                <div className="space-y-3">
                  <ProjectionCard
                    label="If I pay down to 10% utilization"
                    projectedScore={projections.utilization10}
                    baseScore={calculatedScore}
                  />
                  <ProjectionCard
                    label="If I pay down to 20% utilization"
                    projectedScore={projections.utilization20}
                    baseScore={calculatedScore}
                  />
                  <ProjectionCard
                    label="If I make 6 more on-time payments"
                    projectedScore={projections.sixMoreOnTime}
                    baseScore={calculatedScore}
                  />
                </div>
              ) : (
                <p className="text-slate-500 text-sm">Calculating projections…</p>
              )}
            </div>

            {/* Recommendations */}
            <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 space-y-4">
              <h2 className="text-lg font-bold text-indigo-400">💡 Recommendations</h2>
              <RecommendationList inputs={inputs} score={calculatedScore} />
            </div>
          </div>
        </div>

        {/* Bureau Cards */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-indigo-400">🏛️ Credit Bureau Scoring Models</h2>
          <p className="text-slate-400 text-sm">Each bureau uses a slightly different model. Here's how they weigh your credit factors.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BUREAUS.map(b => <BureauCard key={b.name} bureau={b} />)}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-600 pb-4">
          Scores shown are estimates based on FICO® Score 8 methodology. Actual scores may vary by bureau and model.
        </p>
      </div>
    </div>
  )
}
