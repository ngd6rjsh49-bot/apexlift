import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, Watch, X, Trophy } from 'lucide-react';
import { ActiveWorkoutState } from '../types';
import { formatKg } from '../utils/prEngine';

interface Props {
  workout: ActiveWorkoutState;
  onUpdateSet: (exId: string, setId: string, patch: { w?: number; r?: number }) => void;
  onToggleSetComplete: (exId: string, setId: string) => void;
  onClose: () => void;
}

/**
 * Interactive Smartwatch Companion View with bi-directional Live Sync
 */
export const SmartwatchCompanion: React.FC<Props> = ({
  workout,
  onUpdateSet,
  onToggleSetComplete,
  onClose,
}) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Find first uncompleted set, or fallback to last set
  let currentEx = workout.exercises[0];
  let currentSet = currentEx?.sets[0];
  let currentSetIndex = 0;

  outer: for (const ex of workout.exercises) {
    for (let i = 0; i < ex.sets.length; i++) {
      if (!ex.sets[i].completed) {
        currentEx = ex;
        currentSet = ex.sets[i];
        currentSetIndex = i;
        break outer;
      }
    }
  }

  const restRemaining = workout.restTimerEndAt
    ? Math.max(0, Math.ceil((workout.restTimerEndAt - now) / 1000))
    : 0;

  if (!currentEx || !currentSet) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 84,
        right: 20,
        zIndex: 60,
        width: 236,
        borderRadius: 42,
        padding: 14,
        background: '#050608',
        border: '3px solid #272c3a',
        boxShadow: '0 20px 54px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(255,255,255,0.08)',
      }}
    >
      {/* Top Watch Status Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.68rem', color: '#34d399', fontWeight: 700 }}>
          <Watch size={12} /> LIVE SYNC
        </div>
        <button
          onClick={onClose}
          aria-label="Sluit Smartwatch View"
          style={{ background: 'transparent', border: 'none', color: '#6b7280', cursor: 'pointer', padding: 2 }}
        >
          <X size={14} />
        </button>
      </div>

      {/* Exercise Title */}
      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f4f5f7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {currentEx.name}
      </div>
      <div style={{ fontSize: '0.68rem', color: '#9ca3af', marginBottom: 10 }}>
        Set {currentSetIndex + 1} van {currentEx.sets.length} · {currentSet.type}
      </div>

      {/* Rest Timer Pill */}
      {restRemaining > 0 && (
        <div
          className="mono"
          style={{
            textAlign: 'center',
            padding: '4px 8px',
            borderRadius: 99,
            background: 'rgba(56, 189, 248, 0.16)',
            color: '#38bdf8',
            fontSize: '0.78rem',
            fontWeight: 800,
            marginBottom: 8,
          }}
        >
          Rust {Math.floor(restRemaining / 60)}:{String(restRemaining % 60).padStart(2, '0')}
        </div>
      )}

      {/* Weight & Reps Steppers */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#11141c', borderRadius: 10, padding: '4px 6px' }}>
          <button
            className="btn btn-ghost btn-icon"
            style={{ width: 28, height: 28, minHeight: 28 }}
            onClick={() => onUpdateSet(currentEx.id, currentSet.id, { w: Math.max(0, Number((currentSet.w - 2.5).toFixed(2))) })}
          >
            <Minus size={13} />
          </button>
          <span className="mono" style={{ fontSize: '0.84rem', fontWeight: 800 }}>
            {formatKg(currentSet.w)} kg
          </span>
          <button
            className="btn btn-ghost btn-icon"
            style={{ width: 28, height: 28, minHeight: 28 }}
            onClick={() => onUpdateSet(currentEx.id, currentSet.id, { w: Number((currentSet.w + 2.5).toFixed(2)) })}
          >
            <Plus size={13} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#11141c', borderRadius: 10, padding: '4px 6px' }}>
          <button
            className="btn btn-ghost btn-icon"
            style={{ width: 28, height: 28, minHeight: 28 }}
            onClick={() => onUpdateSet(currentEx.id, currentSet.id, { r: Math.max(0, currentSet.r - 1) })}
          >
            <Minus size={13} />
          </button>
          <span className="mono" style={{ fontSize: '0.84rem', fontWeight: 800 }}>
            {currentSet.r} reps
          </span>
          <button
            className="btn btn-ghost btn-icon"
            style={{ width: 28, height: 28, minHeight: 28 }}
            onClick={() => onUpdateSet(currentEx.id, currentSet.id, { r: currentSet.r + 1 })}
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      {/* Big Watch Complete Button */}
      <button
        className="btn btn-emerald"
        style={{ width: '100%', borderRadius: 99, minHeight: 40, fontSize: '0.84rem' }}
        onClick={() => onToggleSetComplete(currentEx.id, currentSet.id)}
      >
        <Check size={16} strokeWidth={3} /> Log Set
      </button>

      {workout.prEvents.length > 0 && (
        <div style={{ marginTop: 8, textAlign: 'center', fontSize: '0.68rem', color: '#fbbf24', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Trophy size={11} /> {workout.prEvents.length} PR vandaag!
        </div>
      )}
    </div>
  );
};
