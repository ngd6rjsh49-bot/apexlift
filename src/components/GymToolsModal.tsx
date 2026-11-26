import React, { useMemo, useState } from 'react';
import { Calculator, Flame, ArrowLeftRight, X, Plus, Sparkles } from 'lucide-react';
import { EXERCISE_SWAPS } from '../data/seedData';
import { ExerciseRecord } from '../types';
import { formatKg } from '../utils/prEngine';

interface Props {
  mode: 'plate' | 'warmup' | 'swap';
  exerciseName: string;
  targetWeight: number;
  barbellWeightKg: number;
  exerciseRecords?: Record<string, ExerciseRecord>;
  allowExerciseSelect?: boolean;
  onChangeBarbellWeight: (kg: number) => void;
  onInsertWarmups?: (sets: { w: number; r: number }[]) => void;
  onSwapExercise?: (newName: string) => void;
  onClose: () => void;
}

const PLATE_SIZES = [
  { kg: 25, color: '#ef4444', h: 64 },
  { kg: 20, color: '#3b82f6', h: 60 },
  { kg: 15, color: '#eab308', h: 54 },
  { kg: 10, color: '#22c55e', h: 48 },
  { kg: 5, color: '#f8fafc', h: 40 },
  { kg: 2.5, color: '#a855f7', h: 34 },
  { kg: 1.25, color: '#9ca3af', h: 28 },
];

export const GymToolsModal: React.FC<Props> = ({
  mode,
  exerciseName,
  targetWeight,
  barbellWeightKg,
  exerciseRecords,
  allowExerciseSelect,
  onChangeBarbellWeight,
  onInsertWarmups,
  onSwapExercise,
  onClose,
}) => {
  const exerciseList = useMemo(
    () => (exerciseRecords ? Object.keys(exerciseRecords).sort() : []),
    [exerciseRecords]
  );

  const [selectedEx, setSelectedEx] = useState(exerciseName || exerciseList[0] || 'Leg Press (Machine)');
  const [weight, setWeight] = useState(
    targetWeight > 0
      ? targetWeight
      : exerciseRecords?.[exerciseName]?.maxWeightKg || 100
  );
  const [warmupStyle, setWarmupStyle] = useState<'compound' | 'isolation'>(
    (targetWeight || 100) >= 45 ? 'compound' : 'isolation'
  );
  const [stepKg, setStepKg] = useState<number>(2.5);
  const [customSwap, setCustomSwap] = useState('');

  const handleSelectExercise = (name: string) => {
    setSelectedEx(name);
    const rec = exerciseRecords?.[name];
    if (rec && rec.maxWeightKg > 0) {
      setWeight(rec.maxWeightKg);
      setWarmupStyle(rec.maxWeightKg >= 45 ? 'compound' : 'isolation');
      setStepKg(rec.maxWeightKg >= 40 ? 2.5 : rec.maxWeightKg >= 15 ? 1.25 : 0.5);
    }
  };

  // Plate calculation per side
  const perSide = Math.max(0, (weight - barbellWeightKg) / 2);
  let rem = perSide;
  const plates: { kg: number; color: string; h: number }[] = [];
  for (const p of PLATE_SIZES) {
    while (rem >= p.kg - 0.001) {
      plates.push(p);
      rem = Number((rem - p.kg).toFixed(2));
    }
  }

  // Scientific Warm-up Ramp calculation
  const roundToStep = (v: number) => Math.max(stepKg, Number((Math.round(v / stepKg) * stepKg).toFixed(2)));
  const warmupSets =
    warmupStyle === 'compound'
      ? [
          { w: roundToStep(weight * 0.4), r: 10, pct: '40%', rest: '45s', purpose: 'Doorbloeding & gewrichten smeren' },
          { w: roundToStep(weight * 0.6), r: 6, pct: '60%', rest: '60s', purpose: 'Bewegingspatroon & snelheid' },
          { w: roundToStep(weight * 0.76), r: 3, pct: '76%', rest: '90s', purpose: 'Zenuwstelsel (CNS) activeren' },
          { w: roundToStep(weight * 0.88), r: 1, pct: '88%', rest: '120s', purpose: 'PAP-primer (zonder vermoeidheid)' },
        ]
      : [
          { w: roundToStep(weight * 0.5), r: 10, pct: '50%', rest: '45s', purpose: 'Mind-muscle & doorbloeding' },
          { w: roundToStep(weight * 0.75), r: 5, pct: '75%', rest: '60s', purpose: 'Spiervezels op spanning brengen' },
        ];

  const swapOptions = EXERCISE_SWAPS[selectedEx]?.alts ?? [
    'Incline Bench Press (Dumbbell)',
    'Chest Press (Machine)',
    'Lat Pulldown (Cable)',
    'Leg Press (Machine)',
    'Single Arm Cable Row',
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {mode === 'plate' && <Calculator size={20} color="#38bdf8" />}
            {mode === 'warmup' && <Flame size={20} color="#fbbf24" />}
            {mode === 'swap' && <ArrowLeftRight size={20} color="#a78bfa" />}
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
              {mode === 'plate' && 'Plate Calculator'}
              {mode === 'warmup' && 'Warm-up Calculator'}
              {mode === 'swap' && 'Mid-Set Smart Swap'}
            </h3>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Sluiten">
            <X size={18} />
          </button>
        </div>

        {mode === 'plate' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#9ca3af', display: 'block', marginBottom: 5 }}>
                  Doelgewicht (kg)
                </label>
                <input
                  type="number"
                  step="2.5"
                  className="input mono"
                  value={weight}
                  onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', color: '#9ca3af', display: 'block', marginBottom: 5 }}>
                  Stang / Slede (kg)
                </label>
                <select
                  className="input mono"
                  value={barbellWeightKg}
                  onChange={(e) => onChangeBarbellWeight(Number(e.target.value))}
                >
                  <option value={20}>20 kg (Olympische stang)</option>
                  <option value={15}>15 kg (Dames/Techniek)</option>
                  <option value={10}>10 kg (EZ-bar / Smith)</option>
                  <option value={0}>0 kg (Slede / Pin-loaded)</option>
                </select>
              </div>
            </div>

            <div
              className="card"
              style={{
                background: '#080a0f',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div style={{ fontSize: '0.84rem', color: '#9ca3af' }}>
                Per kant laden: <strong className="mono" style={{ color: '#f4f5f7' }}>{formatKg(perSide)} kg</strong>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: 72 }}>
                <div style={{ width: 42, height: 10, background: '#4b5563', borderRadius: 3 }} />
                <div style={{ width: 8, height: 22, background: '#9ca3af', borderRadius: 2 }} />
                {plates.length === 0 ? (
                  <span style={{ fontSize: '0.8rem', color: '#6b7280', marginLeft: 8 }}>Alleen de stang</span>
                ) : (
                  plates.map((p, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: 18,
                        height: p.h,
                        background: p.color,
                        borderRadius: 4,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: p.kg === 5 || p.kg === 15 ? '#090b10' : '#fff',
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        writingMode: 'vertical-rl',
                      }}
                    >
                      {p.kg}
                    </div>
                  ))
                )}
              </div>

              {rem > 0 && (
                <div style={{ fontSize: '0.78rem', color: '#fbbf24' }}>
                  Restant niet exact te laden met standaard schijven: {formatKg(rem)} kg per kant
                </div>
              )}
            </div>
          </div>
        )}

        {mode === 'warmup' && (
          <div>
            <p style={{ fontSize: '0.84rem', color: '#9ca3af', marginTop: 0, marginBottom: 14 }}>
              Bereken het perfecte opwarmschema zonder je werksets te vermoeien (Post-Activation Potentiation).
            </p>

            {allowExerciseSelect && exerciseList.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: '0.76rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
                  Kies oefening (vult jouw werkgewicht automatisch in)
                </label>
                <select
                  className="input"
                  value={selectedEx}
                  onChange={(e) => handleSelectExercise(e.target.value)}
                >
                  {exerciseList.map((name) => (
                    <option key={name} value={name}>
                      {name} {exerciseRecords?.[name]?.maxWeightKg ? `(Max ${formatKg(exerciseRecords[name].maxWeightKg)} kg)` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: '0.76rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
                  Gepland Werkgewicht (kg)
                </label>
                <input
                  type="number"
                  step={stepKg}
                  className="input mono"
                  value={weight}
                  onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
                  Afronden op (kg)
                </label>
                <select
                  className="input mono"
                  value={stepKg}
                  onChange={(e) => setStepKg(Number(e.target.value))}
                >
                  <option value={2.5}>2,5 kg (Barbell / Machine)</option>
                  <option value={1.25}>1,25 kg (Kabel / Micro)</option>
                  <option value={0.5}>0,5 kg (Fijne kabels)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <button
                type="button"
                className={`btn btn-sm ${warmupStyle === 'compound' ? 'btn-gold' : 'btn-ghost'}`}
                style={{ flex: 1 }}
                onClick={() => setWarmupStyle('compound')}
              >
                Compound / Zwaar (4 sets)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${warmupStyle === 'isolation' ? 'btn-gold' : 'btn-ghost'}`}
                style={{ flex: 1 }}
                onClick={() => setWarmupStyle('isolation')}
              >
                Isolatie / Licht (2 sets)
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {warmupSets.map((s, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 13px',
                    borderRadius: 12,
                    background: '#11141c',
                    border: '1px solid rgba(255,255,255,0.07)',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="badge badge-gold mono">Set {i + 1} · {s.pct}</span>
                      <span style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Rust {s.rest}</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 4 }}>{s.purpose}</div>
                  </div>
                  <div className="mono" style={{ fontWeight: 800, fontSize: '0.98rem', color: '#f4f5f7', flexShrink: 0 }}>
                    {formatKg(s.w)} kg × {s.r}
                  </div>
                </div>
              ))}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 13px',
                  borderRadius: 12,
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  fontSize: '0.82rem',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#34d399', fontWeight: 700 }}>
                  <Sparkles size={14} /> Klaar voor Werkset 1
                </span>
                <strong className="mono" style={{ color: '#34d399' }}>{formatKg(weight)} kg</strong>
              </div>
            </div>

            {onInsertWarmups && (
              <button
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => {
                  onInsertWarmups(warmupSets.map(({ w, r }) => ({ w, r })));
                  onClose();
                }}
              >
                <Plus size={18} /> Voeg warm-up sets toe aan {selectedEx}
              </button>
            )}
          </div>
        )}

        {mode === 'swap' && (
          <div>
            <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginTop: 0 }}>
              Vervang <strong style={{ color: '#f4f5f7' }}>{selectedEx}</strong> door een biomechanisch equivalent. Je PR-historiek blijft veilig bewaard!
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {swapOptions.map((alt) => (
                <button
                  key={alt}
                  className="btn btn-ghost"
                  style={{ justifyContent: 'space-between', width: '100%' }}
                  onClick={() => {
                    onSwapExercise?.(alt);
                    onClose();
                  }}
                >
                  <span>{alt}</span>
                  <span className="badge badge-violet">Wissel</span>
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder="Of typ een eigen oefening..."
                value={customSwap}
                onChange={(e) => setCustomSwap(e.target.value)}
              />
              <button
                className="btn btn-primary"
                disabled={!customSwap.trim()}
                onClick={() => {
                  if (customSwap.trim()) {
                    onSwapExercise?.(customSwap.trim());
                    onClose();
                  }
                }}
              >
                Kies
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
