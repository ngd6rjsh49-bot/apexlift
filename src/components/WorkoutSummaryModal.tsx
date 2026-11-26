import React from 'react';
import { Trophy, Flame, Award, Clock, Dumbbell, CheckCircle2 } from 'lucide-react';
import { WorkoutSession } from '../types';
import { formatKg } from '../utils/prEngine';

interface Props {
  session: WorkoutSession;
  onClose: () => void;
}

export const WorkoutSummaryModal: React.FC<Props> = ({ session, onClose }) => {
  const totalSets = session.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.completed !== false).length, 0);
  const totalVolume = session.exercises.reduce(
    (acc, ex) =>
      acc +
      ex.sets.reduce((sAcc, s) => (s.completed !== false ? sAcc + s.w * s.r : sAcc), 0),
    0
  );
  const prs = session.prEvents ?? [];

  const badges: { label: string; color: string }[] = [];
  if (prs.length >= 2) badges.push({ label: '🏆 Multi-PR Session', color: 'badge-gold' });
  else if (prs.length === 1) badges.push({ label: '🔥 PR Breaker', color: 'badge-gold' });
  if (totalVolume >= 4000) badges.push({ label: '⚡ Volume Beast', color: 'badge-blue' });
  badges.push({ label: '✅ Sessie Voltooid', color: 'badge-emerald' });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 18,
              margin: '0 auto 12px',
              background: prs.length > 0 ? 'linear-gradient(135deg, #d97706, #fbbf24)' : 'linear-gradient(135deg, #059669, #10b981)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#090b10',
              boxShadow: prs.length > 0 ? '0 0 32px rgba(245,158,11,0.4)' : '0 0 28px rgba(16,185,129,0.35)',
            }}
          >
            {prs.length > 0 ? <Trophy size={30} /> : <CheckCircle2 size={30} />}
          </div>
          <h2 style={{ margin: '0 0 4px', fontSize: '1.35rem', fontWeight: 800 }}>
            {session.title} Voltooid!
          </h2>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#9ca3af' }}>
            Opgeslagen in lokale database & analytics bijgewerkt
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
          {badges.map((b) => (
            <span key={b.label} className={`badge ${b.color}`} style={{ padding: '5px 11px', fontSize: '0.78rem' }}>
              {b.label}
            </span>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 18 }}>
          <div className="card" style={{ textAlign: 'center', padding: 12 }}>
            <Clock size={16} color="#38bdf8" style={{ marginBottom: 4 }} />
            <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 800 }}>{session.durationMin}m</div>
            <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Duur</div>
          </div>
          <div className="card" style={{ textAlign: 'center', padding: 12 }}>
            <Dumbbell size={16} color="#34d399" style={{ marginBottom: 4 }} />
            <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 800 }}>{formatKg(Math.round(totalVolume))}</div>
            <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Volume (kg)</div>
          </div>
          <div className="card" style={{ textAlign: 'center', padding: 12 }}>
            <Award size={16} color="#fbbf24" style={{ marginBottom: 4 }} />
            <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 800 }}>{prs.length}</div>
            <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>PR-Trofeeën</div>
          </div>
        </div>

        {prs.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fbbf24', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Flame size={15} /> PR-TROFEEËN DEZE SESSIE
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {prs.map((pr) => (
                <div
                  key={pr.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'rgba(245, 158, 11, 0.1)',
                    border: '1px solid rgba(251, 191, 36, 0.3)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fde68a' }}>{pr.exerciseName}</div>
                    <div style={{ fontSize: '0.76rem', color: '#d1d5db' }}>{pr.detail}</div>
                  </div>
                  <span className="badge badge-gold mono">{pr.deltaText}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ fontSize: '0.78rem', color: '#9ca3af', textAlign: 'center', marginBottom: 14 }}>
          {totalSets} sets gelogd over {session.exercises.length} oefeningen
        </div>

        <button className="btn btn-primary" style={{ width: '100%' }} onClick={onClose}>
          Sluiten & Terug naar Overzicht
        </button>
      </div>
    </div>
  );
};
