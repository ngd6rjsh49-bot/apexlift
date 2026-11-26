import React, { useEffect, useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  Timer,
  Calculator,
  Flame,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  Watch,
  Trophy,
  Sparkles,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  ActiveWorkoutState,
  ExerciseRecord,
  MuscleFeedback,
  MuscleGroup,
  ProgressionRule,
  SetType,
} from '../types';
import { ALL_MUSCLE_GROUPS, EXERCISE_MUSCLE_MAP, getMuscleGroup } from '../data/seedData';
import { formatKg, getProgressionAdvice } from '../utils/prEngine';
import { GymToolsModal } from './GymToolsModal';

interface Props {
  workout: ActiveWorkoutState;
  exerciseRecords: Record<string, ExerciseRecord>;
  customExerciseMuscles?: Record<string, MuscleGroup>;
  progressionRules: Record<string, ProgressionRule>;
  soundEnabled: boolean;
  barbellWeightKg: number;
  watchOpen: boolean;
  onToggleWatch: () => void;
  onToggleSound: () => void;
  onChangeBarbellWeight: (kg: number) => void;
  onUpdateSet: (exId: string, setId: string, patch: Partial<{ w: number; r: number; type: SetType; side: 'both' | 'L' | 'R' }>) => void;
  onToggleSetComplete: (exId: string, setId: string) => void;
  onAddSet: (exId: string) => void;
  onRemoveSet: (exId: string, setId: string) => void;
  onAddExercise: (name: string, muscle: MuscleGroup) => void;
  onRemoveExercise: (exId: string) => void;
  onSwapExercise: (exId: string, newName: string) => void;
  onInsertWarmups: (exId: string, sets: { w: number; r: number }[]) => void;
  onUpdateRule: (exerciseName: string, rule: ProgressionRule) => void;
  onUpdateFeedback: (muscle: string, fb: MuscleFeedback) => void;
  onAdjustRestTimer: (deltaSec: number | null, presetSec?: number) => void;
  onFinishWorkout: (applyToRoutine: boolean) => void;
  onDiscardWorkout: () => void;
}

const SET_TYPES: { id: SetType; short: string; label: string; color: string }[] = [
  { id: 'warmup', short: 'W', label: 'Warmup', color: '#9ca3af' },
  { id: 'normal', short: 'N', label: 'Normal', color: '#38bdf8' },
  { id: 'failure', short: 'F', label: 'Failure', color: '#fb7185' },
  { id: 'drop', short: 'D', label: 'Drop', color: '#a78bfa' },
  { id: 'superset', short: 'S', label: 'Superset', color: '#34d399' },
  { id: 'myoreps', short: 'M', label: 'Myoreps', color: '#fbbf24' },
  { id: 'amrap', short: 'A', label: 'AMRAP', color: '#f97316' },
];

export const ActiveWorkoutView: React.FC<Props> = ({
  workout,
  exerciseRecords,
  customExerciseMuscles,
  progressionRules,
  soundEnabled,
  barbellWeightKg,
  watchOpen,
  onToggleWatch,
  onToggleSound,
  onChangeBarbellWeight,
  onUpdateSet,
  onToggleSetComplete,
  onAddSet,
  onRemoveSet,
  onAddExercise,
  onRemoveExercise,
  onSwapExercise,
  onInsertWarmups,
  onUpdateRule,
  onUpdateFeedback,
  onAdjustRestTimer,
  onFinishWorkout,
  onDiscardWorkout,
}) => {
  const [now, setNow] = useState(Date.now());
  const [expandedAdvanced, setExpandedAdvanced] = useState<Record<string, boolean>>({});
  const [toolModal, setToolModal] = useState<{
    mode: 'plate' | 'warmup' | 'swap';
    exId: string;
    exName: string;
    weight: number;
  } | null>(null);
  const [addExOpen, setAddExOpen] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('Quads');
  const [finishPromptOpen, setFinishPromptOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsedSec = Math.max(0, Math.floor((now - workout.startedAt) / 1000));
  const elapsedStr = `${Math.floor(elapsedSec / 60)}:${String(elapsedSec % 60).padStart(2, '0')}`;

  const restRemaining = workout.restTimerEndAt
    ? Math.max(0, Math.ceil((workout.restTimerEndAt - now) / 1000))
    : 0;

  const completedSets = workout.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );
  const totalSets = workout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  const cycleSetType = (current: SetType): SetType => {
    const idx = SET_TYPES.findIndex((t) => t.id === current);
    return SET_TYPES[(idx + 1) % SET_TYPES.length].id;
  };

  const knownExercises = Object.keys(EXERCISE_MUSCLE_MAP);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Sticky Workout Bar */}
      <div
        className="card"
        style={{
          position: 'sticky',
          top: 10,
          zIndex: 30,
          background: 'rgba(11, 13, 18, 0.94)',
          backdropFilter: 'blur(16px)',
          borderColor: 'rgba(56, 189, 248, 0.25)',
          padding: '14px 16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: '#10b981',
                  boxShadow: '0 0 10px #10b981',
                }}
              />
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{workout.title}</h2>
              <span className="badge badge-blue mono">{elapsedStr}</span>
              <span className="badge badge-muted mono">
                {completedSets}/{totalSets} sets
              </span>
              {workout.prEvents.length > 0 && (
                <span className="badge badge-gold mono">
                  <Trophy size={12} /> {workout.prEvents.length} PR
                </span>
              )}
              {workout.readiness && (
                <span className="badge badge-emerald mono">
                  Readiness {workout.readiness.score}%
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className={`btn btn-sm ${watchOpen ? 'btn-primary' : 'btn-ghost'}`}
              onClick={onToggleWatch}
              title="Smartwatch Companion View"
            >
              <Watch size={15} /> Watch
            </button>
            <button
              className="btn btn-ghost btn-icon"
              onClick={onToggleSound}
              title={soundEnabled ? 'PR-geluid dempen' : 'PR-geluid aanzetten'}
              aria-label="Geluid schakelen"
            >
              {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} color="#6b7280" />}
            </button>
            <button
              className="btn btn-emerald btn-sm"
              onClick={() => setFinishPromptOpen(true)}
            >
              <CheckCircle2 size={16} /> Afronden
            </button>
          </div>
        </div>

        {/* Live Rest Timer Bar */}
        {restRemaining > 0 && (
          <div
            style={{
              marginTop: 12,
              padding: '9px 12px',
              borderRadius: 12,
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Timer size={17} color="#38bdf8" />
              <span style={{ fontSize: '0.84rem', color: '#bae6fd', fontWeight: 600 }}>Rusttimer</span>
              <span className="mono" style={{ fontSize: '1.15rem', fontWeight: 800, color: '#38bdf8' }}>
                {Math.floor(restRemaining / 60)}:{String(restRemaining % 60).padStart(2, '0')}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-ghost btn-sm mono" onClick={() => onAdjustRestTimer(-15)}>
                -15s
              </button>
              <button className="btn btn-ghost btn-sm mono" onClick={() => onAdjustRestTimer(15)}>
                +15s
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => onAdjustRestTimer(null)}>
                Overslaan
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Exercise Cards */}
      {workout.exercises.map((ex) => {
        const record = exerciseRecords[ex.name];
        const muscle = getMuscleGroup(ex.name, customExerciseMuscles);
        const advice = getProgressionAdvice(ex.name, record, progressionRules[ex.name]);
        const isAdvOpen = !!expandedAdvanced[ex.id];
        const topWeight = ex.sets.reduce((m, s) => Math.max(m, s.w), 0);
        const rule: ProgressionRule = progressionRules[ex.name] ?? {
          mode: 'double',
          targetRepMin: 6,
          targetRepMax: 8,
          incrementKg: topWeight >= 80 ? 5 : 2,
        };
        const fb: MuscleFeedback = workout.feedback[muscle] ?? { pump: 3, soreness: 2, jointStress: 1 };

        return (
          <div key={ex.id} className="card" style={{ padding: '16px 16px 14px' }}>
            {/* Exercise Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#f4f5f7' }}>
                    {ex.name}
                  </h3>
                  <span className="badge badge-muted">{muscle}</span>
                  {ex.originalName && ex.originalName !== ex.name && (
                    <span className="badge badge-violet">Swap van {ex.originalName}</span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 5, fontSize: '0.78rem', color: '#9ca3af', flexWrap: 'wrap' }}>
                  {record ? (
                    <>
                      <span>
                        PR: <strong className="mono" style={{ color: '#fbbf24' }}>{record.maxWeightKg > 0 ? `${formatKg(record.maxWeightKg)} kg` : `${record.maxRepsOverall} reps`}</strong>
                      </span>
                      {record.bestE1rmKg > 0 && (
                        <span>
                          Best e1RM: <strong className="mono" style={{ color: '#e5e7eb' }}>{formatKg(record.bestE1rmKg)} kg</strong>
                        </span>
                      )}
                    </>
                  ) : (
                    <span>Nieuwe oefening — eerste werkset zet direct je baseline</span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                <button
                  className="btn btn-ghost btn-icon"
                  title="Plate Calculator"
                  onClick={() => setToolModal({ mode: 'plate', exId: ex.id, exName: ex.name, weight: topWeight })}
                >
                  <Calculator size={15} />
                </button>
                <button
                  className="btn btn-ghost btn-icon"
                  title="Warm-up Calculator"
                  onClick={() => setToolModal({ mode: 'warmup', exId: ex.id, exName: ex.name, weight: topWeight })}
                >
                  <Flame size={15} />
                </button>
                <button
                  className="btn btn-ghost btn-icon"
                  title="Mid-set Smart Swap"
                  onClick={() => setToolModal({ mode: 'swap', exId: ex.id, exName: ex.name, weight: topWeight })}
                >
                  <ArrowLeftRight size={15} />
                </button>
                <button
                  className="btn btn-ghost btn-icon"
                  title="Progressieregels & RP Feedback"
                  onClick={() => setExpandedAdvanced((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))}
                >
                  {isAdvOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
              </div>
            </div>

            {/* 1-line Progression Hint */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                fontSize: '0.78rem',
                color: '#7dd3fc',
                background: 'rgba(56, 189, 248, 0.07)',
                border: '1px solid rgba(56, 189, 248, 0.16)',
                borderRadius: 10,
                padding: '7px 10px',
                marginBottom: 12,
              }}
            >
              <Sparkles size={14} style={{ flexShrink: 0 }} />
              <span>{advice}</span>
            </div>

            {/* Collapsible Zero-Clutter Advanced Panel (Progression Rules + RP Feedback) */}
            {isAdvOpen && (
              <div
                style={{
                  background: '#0a0c12',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#d1d5db' }}>
                    Progressieregel ({ex.name})
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(['double', 'linear', 'rir', 'custom'] as const).map((m) => (
                      <button
                        key={m}
                        className={`btn btn-sm ${rule.mode === m ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => onUpdateRule(ex.name, { ...rule, mode: m })}
                      >
                        {m === 'double' ? 'Double' : m === 'linear' ? 'Linear' : m === 'rir' ? 'RIR/RPE' : 'If/Then'}
                      </button>
                    ))}
                  </div>
                </div>

                {rule.mode === 'custom' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: '0.75rem' }}>
                    <div>
                      <label style={{ color: '#9ca3af' }}>Als reps ≥</label>
                      <input
                        type="number"
                        className="input mono"
                        value={rule.customConditionReps ?? 8}
                        onChange={(e) =>
                          onUpdateRule(ex.name, { ...rule, customConditionReps: parseInt(e.target.value, 10) || 8 })
                        }
                      />
                    </div>
                    <div>
                      <label style={{ color: '#9ca3af' }}>Op gewicht (kg)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="input mono"
                        value={rule.customConditionWeight ?? topWeight}
                        onChange={(e) =>
                          onUpdateRule(ex.name, { ...rule, customConditionWeight: parseFloat(e.target.value) || 0 })
                        }
                      />
                    </div>
                    <div>
                      <label style={{ color: '#9ca3af' }}>Volgende keer (kg)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="input mono"
                        value={rule.customNextWeight ?? topWeight + 2}
                        onChange={(e) =>
                          onUpdateRule(ex.name, { ...rule, customNextWeight: parseFloat(e.target.value) || 0 })
                        }
                      />
                    </div>
                  </div>
                )}

                {/* RP Hypertrophy Intra-workout feedback */}
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: 10 }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#9ca3af', marginBottom: 8 }}>
                    RP Hypertrophy Micro-Check ({muscle})
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {[
                      { key: 'pump' as const, label: 'Pomp' },
                      { key: 'soreness' as const, label: 'Spierpijn' },
                      { key: 'jointStress' as const, label: 'Gewricht' },
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <div style={{ fontSize: '0.72rem', color: '#9ca3af', marginBottom: 4 }}>
                          {label}: <strong className="mono" style={{ color: '#f4f5f7' }}>{fb[key]}/5</strong>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={5}
                          value={fb[key]}
                          onChange={(e) =>
                            onUpdateFeedback(muscle, { ...fb, [key]: Number(e.target.value) })
                          }
                          style={{ width: '100%', accentColor: '#38bdf8' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn btn-danger btn-sm" onClick={() => onRemoveExercise(ex.id)}>
                    <Trash2 size={14} /> Verwijder oefening
                  </button>
                </div>
              </div>
            )}

            {/* Table Column Headers */}
            <div
              className="set-row"
              style={{
                paddingTop: 0,
                paddingBottom: 6,
                fontSize: '0.7rem',
                fontWeight: 700,
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              <div>Set</div>
              <div>Vorige keer</div>
              <div style={{ textAlign: 'center' }}>Kg</div>
              <div style={{ textAlign: 'center' }}>Reps</div>
              <div style={{ textAlign: 'center' }}>✓</div>
            </div>

            {/* Sets List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ex.sets.map((s, idx) => {
                const typeMeta = SET_TYPES.find((t) => t.id === s.type) ?? SET_TYPES[1];
                const prevSet = record?.lastSets[idx];
                const hasPR = s.completed && s.prBadges && s.prBadges.length > 0;

                return (
                  <div
                    key={s.id}
                    className={`set-row ${s.completed ? 'completed' : ''} ${hasPR ? 'pr-achieved' : ''}`}
                  >
                    {/* Set Type Pill + Optional L/R */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <button
                        type="button"
                        onClick={() => onUpdateSet(ex.id, s.id, { type: cycleSetType(s.type) })}
                        title={`Set-type: ${typeMeta.label} (klik om te wisselen)`}
                        style={{
                          minWidth: 32,
                          height: 32,
                          borderRadius: 8,
                          border: `1px solid ${typeMeta.color}55`,
                          background: `${typeMeta.color}1c`,
                          color: typeMeta.color,
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        {s.type === 'normal' ? idx + 1 : typeMeta.short}
                      </button>
                      <button
                        type="button"
                        title="Links / Rechts / Beide"
                        onClick={() =>
                          onUpdateSet(ex.id, s.id, {
                            side: !s.side || s.side === 'both' ? 'L' : s.side === 'L' ? 'R' : 'both',
                          })
                        }
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: s.side && s.side !== 'both' ? '#38bdf8' : '#4b5563',
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '2px',
                        }}
                      >
                        {s.side && s.side !== 'both' ? s.side : '•'}
                      </button>
                    </div>

                    {/* "Vorige keer" Column */}
                    <div style={{ fontSize: '0.78rem', color: '#9ca3af', lineHeight: 1.25 }}>
                      {prevSet ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span className="mono" style={{ color: '#d1d5db' }}>
                            {prevSet.w > 0 ? `${formatKg(prevSet.w)}×${prevSet.r}` : `BW×${prevSet.r}`}
                          </span>
                          <span style={{ fontSize: '0.66rem', color: '#6b7280', textTransform: 'capitalize' }}>
                            {prevSet.t}
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: '#4b5563' }}>—</span>
                      )}
                    </div>

                    {/* Weight Input */}
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      aria-label={`Gewicht set ${idx + 1} ${ex.name}`}
                      className="set-input"
                      value={s.w}
                      onChange={(e) => onUpdateSet(ex.id, s.id, { w: parseFloat(e.target.value) || 0 })}
                    />

                    {/* Reps Input */}
                    <input
                      type="number"
                      step="1"
                      min="0"
                      aria-label={`Reps set ${idx + 1} ${ex.name}`}
                      className="set-input"
                      value={s.r}
                      onChange={(e) => onUpdateSet(ex.id, s.id, { r: parseInt(e.target.value, 10) || 0 })}
                    />

                    {/* Complete Check Button */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                      <button
                        type="button"
                        aria-label={`Vink set ${idx + 1} ${ex.name} af`}
                        onClick={() => onToggleSetComplete(ex.id, s.id)}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          border: hasPR
                            ? '1.5px solid #fbbf24'
                            : s.completed
                            ? '1.5px solid #10b981'
                            : '1px solid rgba(255,255,255,0.14)',
                          background: hasPR
                            ? 'linear-gradient(135deg, #d97706, #fbbf24)'
                            : s.completed
                            ? '#10b981'
                            : '#151924',
                          color: s.completed ? '#06110c' : '#9ca3af',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {hasPR ? <Trophy size={20} strokeWidth={2.5} /> : <Check size={20} strokeWidth={2.6} />}
                      </button>
                      {hasPR && (
                        <span
                          style={{
                            fontSize: '0.62rem',
                            fontWeight: 800,
                            color: '#fbbf24',
                            letterSpacing: '0.03em',
                          }}
                        >
                          🏆 PR
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add / Remove Set Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => onAddSet(ex.id)}>
                <Plus size={14} /> Set toevoegen
              </button>
              {ex.sets.length > 1 && (
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ color: '#6b7280' }}
                  onClick={() => onRemoveSet(ex.id, ex.sets[ex.sets.length - 1].id)}
                >
                  Laatste set wissen
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Bottom Actions */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setAddExOpen(true)}>
          <Plus size={17} /> Oefening toevoegen
        </button>
        <button className="btn btn-danger" onClick={onDiscardWorkout}>
          Annuleren
        </button>
      </div>

      {/* Add Exercise Modal */}
      {addExOpen && (
        <div className="modal-backdrop" onClick={() => setAddExOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Oefening toevoegen</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setAddExOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  placeholder="Zoek of typ nieuwe oefening..."
                  value={newExName}
                  onChange={(e) => {
                    setNewExName(e.target.value);
                    if (e.target.value.trim()) {
                      setNewExMuscle(getMuscleGroup(e.target.value, customExerciseMuscles));
                    }
                  }}
                  autoFocus
                />
                <select
                  className="input"
                  style={{ width: 'auto', minWidth: 126 }}
                  value={newExMuscle}
                  onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)}
                  aria-label="Spiergroep"
                >
                  {ALL_MUSCLE_GROUPS.map((mg) => (
                    <option key={mg} value={mg}>
                      {mg}
                    </option>
                  ))}
                </select>
              </div>
              <button
                className="btn btn-primary"
                disabled={!newExName.trim()}
                onClick={() => {
                  if (newExName.trim()) {
                    onAddExercise(newExName.trim(), newExMuscle);
                    setNewExName('');
                    setAddExOpen(false);
                  }
                }}
              >
                <Plus size={16} /> Voeg toe & koppel aan e1RM / MEV-MRV
              </button>
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {Array.from(new Set([...knownExercises, ...Object.keys(exerciseRecords)]))
                .sort()
                .filter((n) => n.toLowerCase().includes(newExName.toLowerCase()))
                .map((name) => {
                  const mg = getMuscleGroup(name, customExerciseMuscles);
                  return (
                    <button
                      key={name}
                      className="btn btn-ghost"
                      style={{ justifyContent: 'space-between', width: '100%' }}
                      onClick={() => {
                        onAddExercise(name, mg);
                        setNewExName('');
                        setAddExOpen(false);
                      }}
                    >
                      <span>{name}</span>
                      <span className="badge badge-muted">{mg}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Finish & Routine Inheritance Modal */}
      {finishPromptOpen && (
        <div className="modal-backdrop" onClick={() => setFinishPromptOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Workout afronden?</h3>
            <p style={{ color: '#9ca3af', fontSize: '0.88rem' }}>
              Wil je eventuele aanpassingen aan gewichten, sets of oefeningen <strong>alleen voor deze sessie</strong> opslaan, of ook <strong>doorvoeren in je routine voor volgende weken</strong>?
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setFinishPromptOpen(false);
                  onFinishWorkout(true);
                }}
              >
                Opslaan & Doorvoeren in volgende weken
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setFinishPromptOpen(false);
                  onFinishWorkout(false);
                }}
              >
                Alleen deze sessie opslaan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gym Tools Modal */}
      {toolModal && (
        <GymToolsModal
          mode={toolModal.mode}
          exerciseName={toolModal.exName}
          targetWeight={toolModal.weight}
          barbellWeightKg={barbellWeightKg}
          exerciseRecords={exerciseRecords}
          onChangeBarbellWeight={onChangeBarbellWeight}
          onInsertWarmups={(sets) => onInsertWarmups(toolModal.exId, sets)}
          onSwapExercise={(newName) => onSwapExercise(toolModal.exId, newName)}
          onClose={() => setToolModal(null)}
        />
      )}
    </div>
  );
};
