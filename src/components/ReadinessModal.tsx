import React, { useState } from 'react';
import { Activity, Moon, BatteryCharging, HeartPulse, Play } from 'lucide-react';
import { ReadinessCheck } from '../types';

interface Props {
  routineTitle: string;
  onStart: (readiness?: ReadinessCheck) => void;
  onCancel: () => void;
}

export const ReadinessModal: React.FC<Props> = ({ routineTitle, onStart, onCancel }) => {
  const [sleep, setSleep] = useState(4);
  const [energy, setEnergy] = useState(4);
  const [soreness, setSoreness] = useState(4);

  const score = Math.round(((sleep + energy + soreness) / 15) * 100);
  const scalingFactor = score < 50 ? 0.92 : score < 68 ? 0.95 : 1.0;

  const handleConfirm = () => {
    onStart({ sleep, energy, soreness, score, scalingFactor });
  };

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Activity size={20} color="#38bdf8" />
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
            Pre-Workout Readiness Check
          </h3>
        </div>
        <p style={{ margin: '0 0 18px', fontSize: '0.85rem', color: '#9ca3af' }}>
          10-seconden check-in voor <strong style={{ color: '#f4f5f7' }}>{routineTitle}</strong>. Bij lage readiness schaalt ApexLift je doelgewicht licht terug.
        </p>

        {[
          { label: 'Slaapkwaliteit', val: sleep, set: setSleep, icon: Moon, low: 'Slecht', high: 'Uitgerust' },
          { label: 'Energie & Focus', val: energy, set: setEnergy, icon: BatteryCharging, low: 'Laag', high: 'Piek' },
          { label: 'Herstel / Spierpijn', val: soreness, set: setSoreness, icon: HeartPulse, low: 'Veel spierpijn', high: 'Fris' },
        ].map(({ label, val, set, icon: Icon, low, high }) => (
          <div key={label} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.85rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <Icon size={15} color="#38bdf8" /> {label}
              </span>
              <span className="mono" style={{ color: '#7dd3fc', fontWeight: 700 }}>{val}/5</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => set(n)}
                  className="btn btn-sm mono"
                  style={{
                    background: val === n ? 'rgba(56, 189, 248, 0.2)' : '#0f121a',
                    borderColor: val === n ? '#38bdf8' : 'rgba(255,255,255,0.08)',
                    color: val === n ? '#7dd3fc' : '#9ca3af',
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#6b7280', marginTop: 3 }}>
              <span>{low}</span>
              <span>{high}</span>
            </div>
          </div>
        ))}

        <div
          className="card"
          style={{
            background: '#080a0f',
            marginBottom: 18,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', color: '#9ca3af' }}>Readiness Score</div>
            <div className="mono" style={{ fontSize: '1.35rem', fontWeight: 800, color: score >= 70 ? '#34d399' : score >= 50 ? '#fbbf24' : '#fb7185' }}>
              {score}%
            </div>
          </div>
          <div style={{ textAlign: 'right', maxWidth: 250 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              {scalingFactor === 1
                ? 'Volle kracht vooruit!'
                : `Autoregulatie: doelgewicht ${Math.round((1 - scalingFactor) * 100)}% lichter`}
            </div>
            <div style={{ fontSize: '0.73rem', color: '#9ca3af' }}>
              {scalingFactor === 1 ? 'PR-pogingen aanbevolen vandaag' : 'Focus op strakke techniek & herstel'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => onStart(undefined)}>
            Sla over
          </button>
          <button className="btn btn-primary" style={{ flex: 1.4 }} onClick={handleConfirm}>
            <Play size={17} /> Start Workout
          </button>
        </div>
      </div>
    </div>
  );
};
