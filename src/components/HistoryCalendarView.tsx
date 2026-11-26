import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Dumbbell, Trophy } from 'lucide-react';
import { WorkoutSession } from '../types';
import { formatKg } from '../utils/prEngine';

interface Props {
  workoutHistory: WorkoutSession[];
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maart', 'April', 'Mei', 'Juni',
  'Juli', 'Augustus', 'September', 'Oktober', 'November', 'December',
];

export const HistoryCalendarView: React.FC<Props> = ({ workoutHistory }) => {
  // Default to November 2026 so the seeded data (22 Oct - 26 Nov 2026) is immediately visible
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(10); // 0-indexed -> 10 = November
  const [filterSplit, setFilterSplit] = useState<string>('Alle');
  const [expandedId, setExpandedId] = useState<string | null>(workoutHistory[workoutHistory.length - 1]?.id ?? null);

  const workoutDaysMap = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const w of workoutHistory) {
      const dayKey = w.date.slice(0, 10);
      const list = map.get(dayKey) ?? [];
      list.push(w);
      map.set(dayKey, list);
    }
    return map;
  }, [workoutHistory]);

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const changeMonth = (delta: number) => {
    let nextM = month + delta;
    let nextY = year;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setMonth(nextM);
    setYear(nextY);
  };

  const splits = useMemo(() => {
    const set = new Set(workoutHistory.map((w) => w.title));
    return ['Alle', ...Array.from(set)];
  }, [workoutHistory]);

  const filteredHistory = useMemo(() => {
    return [...workoutHistory]
      .filter((w) => filterSplit === 'Alle' || w.title === filterSplit)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [workoutHistory, filterSplit]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>Geschiedenis & Kalender</h1>
        <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.88rem' }}>
          {workoutHistory.length} gelogde trainingen (22 okt 2026 – heden)
        </p>
      </div>

      {/* Interactive Calendar */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarIcon size={18} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
              {MONTH_NAMES[month]} {year}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-ghost btn-icon" onClick={() => changeMonth(-1)} aria-label="Vorige maand">
              <ChevronLeft size={16} />
            </button>
            <button className="btn btn-ghost btn-icon" onClick={() => changeMonth(1)} aria-label="Volgende maand">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center', marginBottom: 6, fontSize: '0.72rem', color: '#6b7280', fontWeight: 700 }}>
          {['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {Array.from({ length: startOffset }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const sessions = workoutDaysMap.get(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => sessions && setExpandedId(sessions[0].id)}
                style={{
                  minHeight: 46,
                  borderRadius: 10,
                  border: sessions ? '1px solid rgba(56, 189, 248, 0.5)' : '1px solid rgba(255,255,255,0.05)',
                  background: sessions ? 'rgba(56, 189, 248, 0.14)' : '#0b0d12',
                  color: sessions ? '#f4f5f7' : '#6b7280',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: sessions ? 'pointer' : 'default',
                  padding: 4,
                }}
              >
                <span className="mono" style={{ fontSize: '0.8rem', fontWeight: sessions ? 800 : 500 }}>
                  {day}
                </span>
                {sessions && (
                  <span style={{ fontSize: '0.6rem', color: '#7dd3fc', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                    {sessions[0].title}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {splits.map((s) => (
          <button
            key={s}
            className={`btn btn-sm ${filterSplit === s ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilterSplit(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Workout History List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filteredHistory.map((w) => {
          const isOpen = expandedId === w.id;
          const totalVol = w.exercises.reduce(
            (acc, ex) => acc + ex.sets.reduce((sAcc, s) => sAcc + s.w * s.r, 0),
            0
          );
          return (
            <div key={w.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : w.id)}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  color: 'inherit',
                  padding: '15px 18px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  textAlign: 'left',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 800, fontSize: '1rem' }}>{w.title}</span>
                    <span className="badge badge-muted mono">{w.date.replace('T', ' · ')}</span>
                    {w.prsCount && w.prsCount > 0 && (
                      <span className="badge badge-gold mono">
                        <Trophy size={11} /> {w.prsCount} PR
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#9ca3af', marginTop: 4 }}>
                    {w.exercises.map((e) => e.name).join(' · ')}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 14, flexShrink: 0, fontSize: '0.8rem', color: '#d1d5db' }} className="mono">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={14} color="#38bdf8" /> {w.durationMin}m
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Dumbbell size={14} color="#34d399" /> {formatKg(Math.round(totalVol))} kg
                  </span>
                </div>
              </button>

              {isOpen && (
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', padding: '14px 18px', background: '#0b0d12', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {w.exercises.map((ex) => (
                    <div key={ex.id}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 5, color: '#e5e7eb' }}>
                        {ex.name}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {ex.sets.map((s, idx) => (
                          <span
                            key={s.id}
                            className={`badge mono ${s.type === 'warmup' ? 'badge-muted' : s.type === 'failure' ? 'badge-rose' : 'badge-blue'}`}
                          >
                            {idx + 1}. {s.w > 0 ? `${formatKg(s.w)}kg` : 'BW'}×{s.r} ({s.type})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
