import { useState } from 'react';
import {
  CreditCard, LayoutDashboard, Calendar, Upload,
  Plus, RefreshCw, Wifi, WifiOff, ChevronRight, BarChart2
} from 'lucide-react';
import CreditScoreSimulator from './components/CreditScoreSimulator';
import useDashboard from './hooks/useDashboard';
import socket from './lib/socket';
import { fmt$, fmtPct } from './lib/utils';
import StatCard from './components/StatCard';
import UtilizationGauge from './components/UtilizationGauge';
import AlertBanner from './components/AlertBanner';
import CardRow from './components/CardRow';
import CardForm from './components/CardForm';
import PaymentTimeline from './components/PaymentTimeline';
import UploadModal from './components/UploadModal';
import { useEffect } from 'react';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'cards',     label: 'Cards',     icon: CreditCard },
  { id: 'timeline',  label: 'Timeline',  icon: Calendar },
  { id: 'simulator', label: 'Simulator', icon: BarChart2 },
];

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [connected, setConnected] = useState(socket.connected);
  const [showAdd, setShowAdd] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const { cards, totals, alerts, loading, error, refresh } = useDashboard();

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    return () => { socket.off('connect', onConnect); socket.off('disconnect', onDisconnect); };
  }, []);

  const overUtilization = totals.overall_utilization >= 30;

  return (
    <div className="min-h-screen bg-[#050d1a] text-slate-200">
      {/* Header */}
      <header className="border-b border-[#1e3a6e]/40 bg-[#0a1628]/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-700/30 border border-emerald-700/40 flex items-center justify-center">
              <CreditCard className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h1 className="font-bold text-white text-sm leading-tight">Credit Tracker</h1>
              <p className="text-[10px] text-slate-500">by Chris · Pay before statement date!</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-full ${
              connected
                ? 'text-emerald-400 bg-emerald-900/30'
                : 'text-red-400 bg-red-900/30'
            }`}>
              {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              <span className="hidden sm:inline">{connected ? 'Live' : 'Offline'}</span>
            </div>
            <button
              onClick={refresh}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-[#162a54] rounded-lg transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowUpload(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[#162a54] hover:bg-[#1e3a6e] text-slate-300 rounded-lg border border-[#1e3a6e]/60 transition-colors"
            >
              <Upload className="w-3 h-3" /> Import
            </button>
            <button
              onClick={() => { setShowAdd(true); setTab('cards'); }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg transition-colors font-medium"
            >
              <Plus className="w-3 h-3" /> Add Card
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4 flex gap-0">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                tab === id
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="text-center py-20 text-red-400">
            <p className="font-semibold">Failed to load data</p>
            <p className="text-sm text-slate-500 mt-1">{error}</p>
            <button onClick={refresh} className="mt-3 text-xs text-emerald-400 hover:underline">Try again</button>
          </div>
        )}

        {!loading && !error && tab !== 'simulator' && (
          <>
            <AlertBanner alerts={alerts} />

            {/* DASHBOARD TAB */}
            {tab === 'dashboard' && (
              <div className="space-y-6">
                {/* Stats grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    label="Total Balance"
                    value={fmt$(totals.total_balance)}
                    icon={CreditCard}
                    color="text-white"
                  />
                  <StatCard
                    label="Total Credit Limit"
                    value={fmt$(totals.total_limit)}
                    icon={CreditCard}
                    color="text-blue-400"
                  />
                  <StatCard
                    label="Available Credit"
                    value={fmt$(totals.available_credit)}
                    sub={`${fmtPct(100 - (totals.overall_utilization || 0))} of limit free`}
                    icon={CreditCard}
                    color="text-emerald-400"
                  />
                  <StatCard
                    label="Overall Utilization"
                    value={fmtPct(totals.overall_utilization)}
                    sub={overUtilization ? 'Pay down — over 30% target!' : 'Under 30% target ✓'}
                    icon={CreditCard}
                    color={overUtilization ? 'text-red-400' : 'text-emerald-400'}
                    warning={overUtilization}
                  />
                </div>

                {/* Gauge + Cards overview */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="rounded-2xl border border-[#1e3a6e]/40 bg-[#0a1628] p-5 flex flex-col items-center justify-center">
                    <h2 className="text-xs text-slate-400 font-medium tracking-wide uppercase mb-4">Credit Utilization</h2>
                    <UtilizationGauge pct={totals.overall_utilization} />
                    <p className="text-xs text-slate-500 text-center mt-3 max-w-[200px]">
                      Keep below 30% to maximize your credit score. Pay balances BEFORE statement dates.
                    </p>
                  </div>

                  <div className="lg:col-span-2 rounded-2xl border border-[#1e3a6e]/40 bg-[#0a1628] p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xs text-slate-400 font-medium tracking-wide uppercase">Cards Overview</h2>
                      <button
                        onClick={() => setTab('cards')}
                        className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                      >
                        View All <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>

                    {cards.length === 0 ? (
                      <div className="text-center py-8 text-slate-500">
                        <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-20" />
                        <p className="text-sm">No cards yet. Add one or import from Excel.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {cards.map((card) => {
                          const util = card.utilization_pct || 0;
                          const color = util >= 30 ? '#f97316' : util >= 15 ? '#eab308' : '#10b981';
                          return (
                            <div key={card.id} className="flex items-center gap-3">
                              <div className="w-28 text-xs text-slate-300 truncate">{card.name}</div>
                              <div className="flex-1 h-2 rounded-full bg-[#162a54] overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{ width: `${Math.min(100, util)}%`, backgroundColor: color }}
                                />
                              </div>
                              <div className="w-12 text-xs text-right font-medium" style={{ color }}>
                                {util.toFixed(1)}%
                              </div>
                              <div className="w-20 text-xs text-right text-slate-400">{fmt$(card.balance)}</div>
                            </div>
                          );
                        })}
                        {/* 30% line indicator */}
                        <div className="flex items-center gap-3 pt-1 border-t border-[#1e3a6e]/30">
                          <div className="w-28 text-[10px] text-orange-400/60">30% target</div>
                          <div className="flex-1 relative h-1">
                            <div className="absolute left-[30%] top-0 w-px h-3 bg-orange-500/50" style={{ top: '-2px' }} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Upcoming payments */}
                {cards.length > 0 && (
                  <div className="rounded-2xl border border-[#1e3a6e]/40 bg-[#0a1628] p-5">
                    <h2 className="text-xs text-slate-400 font-medium tracking-wide uppercase mb-4">Upcoming Deadlines</h2>
                    <PaymentTimeline cards={cards} />
                  </div>
                )}
              </div>
            )}

            {/* CARDS TAB */}
            {tab === 'cards' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">{cards.length} Credit Card{cards.length !== 1 ? 's' : ''}</h2>
                </div>

                <div className="rounded-2xl border border-orange-700/30 bg-orange-950/20 px-4 py-3 text-xs text-orange-300 flex items-start gap-2">
                  <span className="text-lg leading-none">⚡</span>
                  <div>
                    <strong>Important:</strong> Pay the FULL balance BEFORE the statement closing date — not just the minimum, not just by the due date.
                    The balance reported to credit bureaus is locked in on the statement closing date. Pay before it to report $0.
                  </div>
                </div>

                {showAdd && (
                  <div className="rounded-2xl border border-emerald-700/40 bg-[#0a1628] p-5">
                    <CardForm
                      onSave={() => { setShowAdd(false); refresh(); }}
                      onCancel={() => setShowAdd(false)}
                    />
                  </div>
                )}

                {cards.length === 0 && !showAdd ? (
                  <div className="text-center py-16 text-slate-500 border border-dashed border-[#1e3a6e]/40 rounded-2xl">
                    <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p className="font-medium text-slate-400">No cards added yet</p>
                    <p className="text-sm mt-1">Add a card manually or import from Excel</p>
                    <div className="flex gap-3 justify-center mt-4">
                      <button
                        onClick={() => setShowAdd(true)}
                        className="flex items-center gap-1.5 px-4 py-2 text-sm bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg"
                      >
                        <Plus className="w-4 h-4" /> Add Card
                      </button>
                      <button
                        onClick={() => setShowUpload(true)}
                        className="flex items-center gap-1.5 px-4 py-2 text-sm bg-[#162a54] hover:bg-[#1e3a6e] text-slate-300 rounded-lg border border-[#1e3a6e]/60"
                      >
                        <Upload className="w-4 h-4" /> Import
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cards.map((card) => (
                      <CardRow key={card.id} card={card} onRefresh={refresh} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TIMELINE TAB */}
            {tab === 'timeline' && (
              <div className="rounded-2xl border border-[#1e3a6e]/40 bg-[#0a1628] p-5">
                <h2 className="text-sm font-semibold text-white mb-5">Payment Timeline</h2>
                {cards.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <Calendar className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p>No cards to display. Add cards with due dates to see the timeline.</p>
                  </div>
                ) : (
                  <PaymentTimeline cards={cards} />
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* SIMULATOR TAB — full-width, rendered outside main container */}
      {!loading && !error && tab === 'simulator' && (
        <div className="max-w-7xl mx-auto px-4 py-6">
          <CreditScoreSimulator />
        </div>
      )}

      {showUpload && (
        <UploadModal
          onClose={() => setShowUpload(false)}
          onImported={refresh}
        />
      )}
    </div>
  );
}
