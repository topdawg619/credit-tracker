import { format, parseISO, addDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns';
import { daysUntil, parseDate } from '../lib/utils';
import { useState } from 'react';

function EventDot({ color }) {
  return <span className={`inline-block w-2 h-2 rounded-full ${color} shrink-0`} />;
}

export default function PaymentTimeline({ cards }) {
  const [viewDate] = useState(new Date());

  // Build event map
  const events = {};
  const addEvent = (dateStr, event) => {
    if (!dateStr) return;
    const key = dateStr.substring(0, 10);
    if (!events[key]) events[key] = [];
    events[key].push(event);
  };

  cards.forEach((card) => {
    if (card.statement_date) {
      const daysAway = daysUntil(card.statement_date);
      const isAtRisk = daysAway !== null && daysAway <= 5 && card.balance > 0;
      addEvent(card.statement_date, {
        type: 'statement',
        label: `${card.name} closes`,
        card: card.name,
        color: isAtRisk ? 'bg-red-500' : daysAway !== null && daysAway <= 10 ? 'bg-yellow-500' : 'bg-blue-500',
        textColor: isAtRisk ? 'text-red-400' : daysAway !== null && daysAway <= 10 ? 'text-yellow-400' : 'text-blue-400',
        urgent: isAtRisk,
      });
    }
    if (card.due_date) {
      const daysAway = daysUntil(card.due_date);
      const isOverdue = card.status === 'overdue';
      const isDueSoon = daysAway !== null && daysAway <= 7;
      addEvent(card.due_date, {
        type: 'due',
        label: `${card.name} due`,
        card: card.name,
        color: isOverdue ? 'bg-red-500' : isDueSoon ? 'bg-orange-500' : 'bg-emerald-500',
        textColor: isOverdue ? 'text-red-400' : isDueSoon ? 'text-orange-400' : 'text-emerald-400',
        urgent: isOverdue || isDueSoon,
      });
    }
  });

  const monthStart = startOfMonth(viewDate);
  const monthEnd = endOfMonth(viewDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Pad start with empty cells
  const startDow = monthStart.getDay(); // 0=Sun
  const padded = [...Array(startDow).fill(null), ...days];

  // Upcoming events list (next 30 days)
  const today = new Date();
  const upcoming = Object.entries(events)
    .filter(([d]) => {
      const dt = parseDate(d);
      if (!dt) return false;
      const diff = Math.ceil((dt - today) / 86400000);
      return diff >= -1 && diff <= 30;
    })
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([date, evts]) => evts.map(e => ({ ...e, date })));

  return (
    <div className="space-y-6">
      {/* Upcoming events list */}
      <div>
        <h3 className="text-sm font-semibold text-slate-300 mb-3">Upcoming (Next 30 Days)</h3>
        {upcoming.length === 0 ? (
          <div className="text-sm text-slate-500 text-center py-8">No upcoming events</div>
        ) : (
          <div className="space-y-2">
            {upcoming.map((ev, i) => {
              const daysAway = daysUntil(ev.date);
              return (
                <div
                  key={i}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm ${
                    ev.urgent
                      ? 'bg-red-950/30 border-red-700/40'
                      : 'bg-[#0a1628] border-[#1e3a6e]/40'
                  }`}
                >
                  <EventDot color={ev.color} />
                  <div className="flex-1">
                    <span className={`font-medium ${ev.textColor}`}>{ev.card}</span>
                    <span className="text-slate-400 ml-2">
                      {ev.type === 'statement' ? '📋 Statement closes' : '💳 Payment due'}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">{format(parseISO(ev.date), 'MMM d, yyyy')}</div>
                    <div className={`text-xs font-semibold ${ev.urgent ? 'text-red-400' : 'text-slate-400'}`}>
                      {daysAway === 0 ? 'Today!' : daysAway === 1 ? 'Tomorrow' : daysAway < 0 ? `${Math.abs(daysAway)}d overdue` : `In ${daysAway} days`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Calendar */}
      <div>
        <h3 className="text-sm font-semibold text-slate-300 mb-3">{format(viewDate, 'MMMM yyyy')}</h3>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="text-xs text-slate-500 py-1 font-medium">{d}</div>
          ))}
          {padded.map((day, i) => {
            if (!day) return <div key={`pad-${i}`} />;
            const key = format(day, 'yyyy-MM-dd');
            const dayEvents = events[key] || [];
            const today_ = isToday(day);
            const hasDanger = dayEvents.some(e => e.urgent);

            return (
              <div
                key={key}
                className={`relative rounded-lg p-1.5 min-h-[52px] text-xs transition-colors ${
                  today_ ? 'bg-emerald-900/40 border border-emerald-700/60' :
                  hasDanger ? 'bg-red-950/30 border border-red-700/30' :
                  dayEvents.length > 0 ? 'bg-[#0f2040]/60 border border-[#1e3a6e]/40' :
                  'bg-[#050d1a]/30 border border-transparent'
                }`}
              >
                <div className={`font-medium mb-1 ${today_ ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {format(day, 'd')}
                </div>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 2).map((ev, j) => (
                    <div key={j} className={`flex items-center gap-0.5 truncate ${ev.textColor}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${ev.color} shrink-0`} />
                      <span className="truncate text-[10px]">{ev.card.split(' ')[0]}</span>
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-[10px] text-slate-500">+{dayEvents.length - 2} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-400">
          <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> Statement Date</div>
          <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Payment Due</div>
          <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-500" /> Due Soon</div>
          <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500" /> Urgent</div>
        </div>
      </div>
    </div>
  );
}
