import React, { useState } from 'react';
import { Play, Plus, ArrowUp, ArrowDown, Trash2, Sparkles, BookOpen, Terminal, Sliders, Wand2 } from 'lucide-react';
import { ExerciseRecord, MuscleGroup, Routine, SetType } from '../types';
import { ALL_MUSCLE_GROUPS, PROGRAM_TEMPLATES, getMuscleGroup } from '../data/seedData';
import { formatKg } from '../utils/prEngine';

interface Props {
  routines: Routine[];
  exerciseRecords: Record<string, ExerciseRecord>;
  customExerciseMuscles?: Record<string, MuscleGroup>;
  onStartRoutine: (routine: Routine) => void;
  onSaveRoutine: (routine: Routine) => void;
  onImportTemplate: (routines: Omit<Routine, 'id'>[]) => void;
  onRegisterExercise?: (name: string, muscle: MuscleGroup) => void;
}

/**
 * Estimates percentage of 1RM from reps + RIR using Epley/RPE equivalence:
 * Effective reps to failure = reps + rir -> %1RM ≈ 1 / (1 + (reps + rir) / 30)
 */
function calcWeightFromE1RM(e1rm: number, reps: number, rir: number, step = 1.0): number {
  if (e1rm <= 0) return 0;
  const effectiveReps = Math.max(1, reps + Math.max(0, rir));
  const raw = e1rm / (1 + effectiveReps / 30);
  const s = e1rm >= 50 ? 2.5 : step;
  return Math.max(0, Number((Math.round(raw / s) * s).toFixed(2)));
}

function parseQuickLine(line: string): { name: string; sets: { type: SetType; w: number; r: number }[] } | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(.*?)\s+(\d+)\s*[x×]\s*(\d+)(?:\s+(\d+(?:[.,]\d+)?)\s*(?:kg)?)?$/i);
  if (!match) {
    return {
      name: trimmed,
      sets: [
        { type: 'normal', w: 20, r: 8 },
        { type: 'normal', w: 20, r: 8 },
        { type: 'failure', w: 20, r: 8 },
      ],
    };
  }
  const name = match[1].trim();
  const count = Math.min(12, Math.max(1, parseInt(match[2], 10)));
  const reps = Math.max(1, parseInt(match[3], 10));
  const weight = match[4] ? parseFloat(match[4].replace(',', '.')) : 0;
  return {
    name,
    sets: Array.from({ length: count }, (_, i) => ({
      type: i === count - 1 ? 'failure' : 'normal',
      w: weight,
      r: reps,
    })),
  };
}

export const ProgramsView: React.FC<Props> = ({
  routines,
  exerciseRecords,
  customExerciseMuscles,
  onStartRoutine,
  onSaveRoutine,
  onImportTemplate,
  onRegisterExercise,
}) => {
  const [selectedId, setSelectedId] = useState<string>(routines[0]?.id ?? '');
  const [quickInput, setQuickInput] = useState('');
  const [quickMuscle, setQuickMuscle] = useState<MuscleGroup>('Quads');
  const [bulkScope, setBulkScope] = useState<'all_weeks' | 'session_only'>('all_weeks');
  const [toast, setToast] = useState<string | null>(null);

  // RPE / RIR / Training Max Programming Engine state
  const [progMethod, setProgMethod] = useState<'rpe' | 'rir' | 'tm'>('rpe');
  const [targetRpe, setTargetRpe] = useState<number>(8.5);
  const [targetRir, setTargetRir] = useState<number>(2);
  const [tmPercent, setTmPercent] = useState<number>(90);
  const [weekWave, setWeekWave] = useState<number>(1); // Week 1-4
  const [genSplit, setGenSplit] = useState<'upper_lower' | 'ppl' | 'full_body'>('upper_lower');

  const selected = routines.find((r) => r.id === selectedId) ?? routines[0];

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  const computeTargetWeight = (exerciseName: string, reps: number, fallbackWeight: number): number => {
    const rec = exerciseRecords[exerciseName];
    const baseE1rm = rec && rec.bestE1rmKg > 0 ? rec.bestE1rmKg : fallbackWeight * (1 + reps / 30);
    if (baseE1rm <= 0) return fallbackWeight;

    if (progMethod === 'rpe') {
      const rirFromRpe = Math.max(0, 10 - targetRpe);
      return calcWeightFromE1RM(baseE1rm, reps, rirFromRpe);
    }
    if (progMethod === 'rir') {
      return calcWeightFromE1RM(baseE1rm, reps, targetRir);
    }
    // Training Max (TM% of e1RM, modulated by wave week 1..4)
    const tm = baseE1rm * (tmPercent / 100);
    const waveMult = weekWave === 1 ? 0.8 : weekWave === 2 ? 0.85 : weekWave === 3 ? 0.9 : 0.65; // Week 4 = deload
    const step = tm >= 50 ? 2.5 : 1;
    return Number((Math.round((tm * waveMult) / step) * step).toFixed(2));
  };

  const handleApplyProgrammingToSelected = () => {
    if (!selected) return;
    const updated: Routine = {
      ...selected,
      exercises: selected.exercises.map((ex) => ({
        ...ex,
        sets: ex.sets.map((s) => {
          if (s.type === 'warmup' || s.w === 0) return s;
          return {
            ...s,
            w: computeTargetWeight(ex.name, s.r, s.w),
          };
        }),
      })),
    };
    onSaveRoutine(updated);
    const label =
      progMethod === 'rpe'
        ? `RPE ${targetRpe}`
        : progMethod === 'rir'
        ? `RIR ${targetRir}`
        : `TM ${tmPercent}% (Week ${weekWave})`;
    showToast(`"${selected.title}" aangepast op basis van ${label}!`);
  };

  const handleGenerateProgram = () => {
    const label =
      progMethod === 'rpe'
        ? `RPE ${targetRpe}`
        : progMethod === 'rir'
        ? `RIR ${targetRir}`
        : `TM ${tmPercent}% W${weekWave}`;

    const buildEx = (name: string, setsCount: number, reps: number) => {
      const rec = exerciseRecords[name];
      const w = computeTargetWeight(name, reps, rec?.maxWeightKg ?? 40);
      return {
        name,
        sets: [
          ...(w >= 40 ? [{ type: 'warmup' as SetType, w: Math.round((w * 0.55) / 2.5) * 2.5, r: 10 }] : []),
          ...Array.from({ length: setsCount }, (_, i) => ({
            type: (i === setsCount - 1 && (progMethod === 'rir' ? targetRir === 0 : targetRpe >= 9.5)
              ? 'failure'
              : 'normal') as SetType,
            w,
            r: reps,
          })),
        ],
      };
    };

    const generated: Omit<Routine, 'id'>[] =
      genSplit === 'upper_lower'
        ? [
            {
              title: `Upper (${label})`,
              description: `Gegenereerd met ${label} op basis van jouw e1RM's`,
              exercises: [
                buildEx('Incline Bench Press (Dumbbell)', 3, 7),
                buildEx('Lat Pulldown (Cable)', 3, 8),
                buildEx('Overhead Press (Smith Machine)', 3, 7),
                buildEx('Single Arm Cable Row', 3, 8),
                buildEx('Single Arm Preacher', 2, 8),
              ],
            },
            {
              title: `Lower (${label})`,
              description: `Gegenereerd met ${label} op basis van jouw e1RM's`,
              exercises: [
                buildEx('Leg Press (Machine)', 3, 7),
                buildEx('Seated Leg Curl (Machine)', 3, 8),
                buildEx('Leg Extension (Machine)', 3, 8),
                buildEx('Hip Adduction (Machine)', 2, 8),
              ],
            },
          ]
        : genSplit === 'ppl'
        ? [
            {
              title: `Push (${label})`,
              description: `Gegenereerd met ${label}`,
              exercises: [
                buildEx('Incline Bench Press (Dumbbell)', 3, 7),
                buildEx('Chest Fly (Machine)', 3, 8),
                buildEx('Overhead Press (Smith Machine)', 3, 7),
                buildEx('Single Arm Triceps Pushdown (Cable)', 3, 9),
              ],
            },
            {
              title: `Pull (${label})`,
              description: `Gegenereerd met ${label}`,
              exercises: [
                buildEx('Lat Pulldown (Cable)', 3, 7),
                buildEx('T Bar Row', 3, 8),
                buildEx('Single Arm Cable Row', 2, 8),
                buildEx('Behind the Back Curl (Cable)', 3, 9),
              ],
            },
          ]
        : [
            {
              title: `Full Body (${label})`,
              description: `Gegenereerd met ${label}`,
              exercises: [
                buildEx('Leg Press (Machine)', 3, 8),
                buildEx('Incline Bench Press (Dumbbell)', 3, 7),
                buildEx('Lat Pulldown (Cable)', 3, 8),
                buildEx('Seated Leg Curl (Machine)', 2, 8),
                buildEx('Overhead Press (Smith Machine)', 2, 7),
              ],
            },
          ];

    onImportTemplate(generated);
    showToast(`${generated.length} nieuwe routine(s) gegenereerd op basis van ${label}!`);
  };

  const handleQuickAdd = () => {
    if (!selected || !quickInput.trim()) return;
    const lines = quickInput.split('\n').map(parseQuickLine).filter(Boolean) as {
      name: string;
      sets: { type: SetType; w: number; r: number }[];
    }[];
    if (lines.length === 0) return;

    lines.forEach((l) => onRegisterExercise?.(l.name, quickMuscle));
    onSaveRoutine({
      ...selected,
      exercises: [...selected.exercises, ...lines],
    });
    setQuickInput('');
    showToast(
      `${lines.length} oefening(en) toegevoegd (${bulkScope === 'all_weeks' ? 'alle volgende weken' : 'alleen komende sessie'}) & gekoppeld aan Analytics.`
    );
  };

  const moveExercise = (idx: number, dir: -1 | 1) => {
    if (!selected) return;
    const target = idx + dir;
    if (target < 0 || target >= selected.exercises.length) return;
    const copy = [...selected.exercises];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onSaveRoutine({ ...selected, exercises: copy });
  };

  const removeExercise = (idx: number) => {
    if (!selected) return;
    onSaveRoutine({
      ...selected,
      exercises: selected.exercises.filter((_, i) => i !== idx),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>Programma-Builder & Programmering</h1>
          <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.88rem' }}>
            Genereer of pas schema&apos;s aan op basis van RPE, RIR of Training Max (TM)
          </p>
        </div>
        {toast && <span className="badge badge-emerald">{toast}</span>}
      </div>

      {/* RPE / RIR / Training Max Programming Engine */}
      <div className="card" style={{ borderColor: 'rgba(56, 189, 248, 0.25)', background: 'linear-gradient(180deg, #111520 0%, #0e1118 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sliders size={18} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
              Slimme Programmering (RPE / RIR / Training Max)
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {([
              { id: 'rpe', label: 'RPE-schaal' },
              { id: 'rir', label: 'RIR-doel' },
              { id: 'tm', label: 'Training Max (%)' },
            ] as const).map((m) => (
              <button
                key={m.id}
                className={`btn btn-sm ${progMethod === m.id ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setProgMethod(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 14 }}>
          {progMethod === 'rpe' && (
            <div>
              <label style={{ fontSize: '0.76rem', color: '#9ca3af', display: 'block', marginBottom: 5 }}>
                Doel-RPE: <strong className="mono" style={{ color: '#38bdf8' }}>RPE {targetRpe}</strong> (≈ {10 - targetRpe} RIR)
              </label>
              <input
                type="range"
                min={6.5}
                max={10}
                step={0.5}
                value={targetRpe}
                onChange={(e) => setTargetRpe(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#38bdf8' }}
              />
            </div>
          )}

          {progMethod === 'rir' && (
            <div>
              <label style={{ fontSize: '0.76rem', color: '#9ca3af', display: 'block', marginBottom: 5 }}>
                Reps In Reserve (RIR): <strong className="mono" style={{ color: '#34d399' }}>{targetRir} RIR</strong>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                {[0, 1, 2, 3, 4].map((v) => (
                  <button
                    key={v}
                    className={`btn btn-sm mono ${targetRir === v ? 'btn-emerald' : 'btn-ghost'}`}
                    onClick={() => setTargetRir(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          {progMethod === 'tm' && (
            <>
              <div>
                <label style={{ fontSize: '0.76rem', color: '#9ca3af', display: 'block', marginBottom: 5 }}>
                  Training Max (% van e1RM): <strong className="mono" style={{ color: '#fbbf24' }}>{tmPercent}%</strong>
                </label>
                <input
                  type="range"
                  min={80}
                  max={95}
                  step={5}
                  value={tmPercent}
                  onChange={(e) => setTmPercent(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#fbbf24' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', color: '#9ca3af', display: 'block', marginBottom: 5 }}>
                  Mesocyclus Golf-week
                </label>
                <select className="input" value={weekWave} onChange={(e) => setWeekWave(Number(e.target.value))}>
                  <option value={1}>Week 1 — Volume (80% TM)</option>
                  <option value={2}>Week 2 — Opbouw (85% TM)</option>
                  <option value={3}>Week 3 — Piek (90% TM)</option>
                  <option value={4}>Week 4 — Deload (65% TM)</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label style={{ fontSize: '0.76rem', color: '#9ca3af', display: 'block', marginBottom: 5 }}>
              Split om te genereren
            </label>
            <select
              className="input"
              value={genSplit}
              onChange={(e) => setGenSplit(e.target.value as 'upper_lower' | 'ppl' | 'full_body')}
            >
              <option value="upper_lower">Upper / Lower (2 routines)</option>
              <option value="ppl">Push / Pull (2 routines)</option>
              <option value="full_body">Full Body (1 routine)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={handleGenerateProgram}>
            <Wand2 size={16} /> Genereer Schema op basis van mijn e1RM&apos;s
          </button>
          {selected && (
            <button className="btn btn-gold" onClick={handleApplyProgrammingToSelected}>
              <Sparkles size={16} /> Pas &ldquo;{selected.title}&rdquo; aan naar deze instelling
            </button>
          )}
        </div>
      </div>

      {/* Desktop Split Builder */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 280px) 1fr', gap: 16 }} className="builder-grid">
        <style>{`@media (max-width: 760px) { .builder-grid { grid-template-columns: 1fr !important; } }`}</style>

        {/* Routine List */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', marginBottom: 4 }}>
            Jouw Splits ({routines.length})
          </div>
          {routines.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelectedId(r.id)}
              style={{
                textAlign: 'left',
                padding: '11px 12px',
                borderRadius: 12,
                border: selected?.id === r.id ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.06)',
                background: selected?.id === r.id ? 'rgba(56, 189, 248, 0.12)' : '#0a0c12',
                color: '#f4f5f7',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{r.title}</div>
              <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 2 }}>
                {r.exercises.length} oefeningen · {r.exercises.reduce((a, e) => a + e.sets.length, 0)} sets
              </div>
            </button>
          ))}
        </div>

        {/* Selected Routine Editor */}
        {selected && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{selected.title}</h2>
                <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                  {selected.description || 'Voorgevuld met gewichten & sets van je meest recente sessie'}
                </span>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => onStartRoutine(selected)}>
                <Play size={14} /> Start {selected.title}
              </button>
            </div>

            {/* Bulk Inheritance Scope Selector */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
                padding: '9px 12px',
                borderRadius: 12,
                background: '#0a0c12',
                border: '1px solid rgba(255,255,255,0.07)',
                fontSize: '0.78rem',
              }}
            >
              <span style={{ color: '#9ca3af' }}>Overerving bij wijzigingen:</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className={`btn btn-sm ${bulkScope === 'all_weeks' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setBulkScope('all_weeks')}
                >
                  Alle volgende weken
                </button>
                <button
                  className={`btn btn-sm ${bulkScope === 'session_only' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setBulkScope('session_only')}
                >
                  Alleen deze sessie
                </button>
              </div>
            </div>

            {/* Exercises list with reorder */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {selected.exercises.map((ex, idx) => (
                <div
                  key={`${ex.name}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: '#0d1017',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{ex.name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 2 }} className="mono">
                      {ex.sets.length} sets · {ex.sets.map((s) => `${formatKg(s.w)}×${s.r}`).join(', ')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <span className="badge badge-muted">{getMuscleGroup(ex.name, customExerciseMuscles)}</span>
                    <button className="btn btn-ghost btn-icon" onClick={() => moveExercise(idx, -1)} aria-label="Omhoog">
                      <ArrowUp size={14} />
                    </button>
                    <button className="btn btn-ghost btn-icon" onClick={() => moveExercise(idx, 1)} aria-label="Omlaag">
                      <ArrowDown size={14} />
                    </button>
                    <button className="btn btn-ghost btn-icon" onClick={() => removeExercise(idx)} aria-label="Verwijder">
                      <Trash2 size={14} color="#fb7185" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick-Text Fast Input with Muscle Group Selector */}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: '#7dd3fc', marginBottom: 6 }}>
                <Terminal size={14} /> Tekst-gebaseerde Snel-Invoer (nieuwe oefeningen komen direct in Analytics)
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  className="input mono"
                  style={{ flex: 2, minWidth: 200 }}
                  placeholder="Bijv. Bulgarian Split Squat 3x8 30kg"
                  value={quickInput}
                  onChange={(e) => {
                    setQuickInput(e.target.value);
                    if (e.target.value.trim()) {
                      setQuickMuscle(getMuscleGroup(e.target.value, customExerciseMuscles));
                    }
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
                />
                <select
                  className="input"
                  style={{ width: 'auto', minWidth: 130 }}
                  value={quickMuscle}
                  onChange={(e) => setQuickMuscle(e.target.value as MuscleGroup)}
                  aria-label="Spiergroep voor nieuwe oefening"
                >
                  {ALL_MUSCLE_GROUPS.map((mg) => (
                    <option key={mg} value={mg}>
                      {mg}
                    </option>
                  ))}
                </select>
                <button className="btn btn-primary" onClick={handleQuickAdd}>
                  <Plus size={16} /> Voeg toe
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Scientific Program Library */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <BookOpen size={18} color="#fbbf24" />
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Programmabibliotheek</h2>
        </div>
        <div className="grid-2">
          {PROGRAM_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{tpl.name}</h3>
                  <span className="badge badge-blue mono">{tpl.daysPerWeek}d/wk</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: '#fbbf24', marginTop: 3, fontWeight: 600 }}>
                  {tpl.authorStyle} · {tpl.level}
                </div>
                <p style={{ fontSize: '0.83rem', color: '#9ca3af', margin: '8px 0 0', lineHeight: 1.45 }}>
                  {tpl.description}
                </p>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                style={{ width: '100%' }}
                onClick={() => {
                  onImportTemplate(tpl.routines);
                  showToast(`Template "${tpl.name}" toegevoegd aan jouw splits!`);
                }}
              >
                <Sparkles size={14} /> Importeer in Mijn Splits
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
