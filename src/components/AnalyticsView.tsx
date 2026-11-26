import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { TrendingUp, Trophy, Scale, Plus, Layers } from 'lucide-react';
import {
  ActiveWorkoutState,
  BodyMeasurement,
  ExerciseRecord,
  MuscleGroup,
  WorkoutSession,
} from '../types';
import { VOLUME_LANDMARKS, getMuscleGroup } from '../data/seedData';
import { calculateE1RM, formatKg, isWorkingSet } from '../utils/prEngine';

interface Props {
  workoutHistory: WorkoutSession[];
  activeWorkout?: ActiveWorkoutState | null;
  exerciseRecords: Record<string, ExerciseRecord>;
  customExerciseMuscles?: Record<string, MuscleGroup>;
  measurements: BodyMeasurement[];
  onAddMeasurement: (m: Omit<BodyMeasurement, 'id'>) => void;
}

export const AnalyticsView: React.FC<Props> = ({
  workoutHistory,
  activeWorkout,
  exerciseRecords,
  customExerciseMuscles,
  measurements,
  onAddMeasurement,
}) => {
  // Include ALL exercises from records, history, active workout, and custom registrations
  const exerciseNames = useMemo(() => {
    const names = new Set<string>(Object.keys(exerciseRecords));
    for (const w of workoutHistory) {
      for (const ex of w.exercises) names.add(ex.name);
    }
    if (activeWorkout) {
      for (const ex of activeWorkout.exercises) names.add(ex.name);
    }
    if (customExerciseMuscles) {
      for (const name of Object.keys(customExerciseMuscles)) names.add(name);
    }
    return Array.from(names).sort();
  }, [exerciseRecords, workoutHistory, activeWorkout, customExerciseMuscles]);

  const [selectedEx, setSelectedEx] = useState<string>('Leg Press (Machine)');
  const [newWeight, setNewWeight] = useState('83.6');
  const [newFat, setNewFat] = useState('14.4');

  // e1RM progression time series for selected exercise (including live active workout sets!)
  const e1rmSeries = useMemo(() => {
    const points: { date: string; e1rm: number; maxW: number; topReps: number }[] = [];
    const sorted = [...workoutHistory].sort((a, b) => a.date.localeCompare(b.date));
    for (const w of sorted) {
      const ex = w.exercises.find((e) => e.name === selectedEx);
      if (!ex) continue;
      let bestE1rm = 0;
      let maxW = 0;
      let topReps = 0;
      for (const s of ex.sets) {
        if (!isWorkingSet(s.type) || s.r <= 0) continue;
        const e1 = calculateE1RM(s.w, s.r);
        if (e1 > bestE1rm) bestE1rm = e1;
        if (s.w > maxW) maxW = s.w;
        if (s.r > topReps) topReps = s.r;
      }
      if (bestE1rm > 0 || topReps > 0) {
        points.push({
          date: w.date.slice(5, 10),
          e1rm: bestE1rm > 0 ? bestE1rm : topReps,
          maxW,
          topReps,
        });
      }
    }

    // Live point from active workout if any completed set exists
    if (activeWorkout) {
      const liveEx = activeWorkout.exercises.find((e) => e.name === selectedEx);
      if (liveEx) {
        let bestE1rm = 0;
        let maxW = 0;
        let topReps = 0;
        for (const s of liveEx.sets) {
          if (!s.completed || !isWorkingSet(s.type) || s.r <= 0) continue;
          const e1 = calculateE1RM(s.w, s.r);
          if (e1 > bestE1rm) bestE1rm = e1;
          if (s.w > maxW) maxW = s.w;
          if (s.r > topReps) topReps = s.r;
        }
        if (bestE1rm > 0 || topReps > 0) {
          points.push({
            date: 'Live',
            e1rm: bestE1rm > 0 ? bestE1rm : topReps,
            maxW,
            topReps,
          });
        }
      }
    }
    return points;
  }, [workoutHistory, activeWorkout, selectedEx]);

  // Weekly average working sets per muscle group (using customExerciseMuscles + activeWorkout!)
  const muscleVolume = useMemo(() => {
    const counts: Record<MuscleGroup, number> = {
      Borst: 0,
      Rug: 0,
      Schouders: 0,
      Biceps: 0,
      Triceps: 0,
      Onderarmen: 0,
      Quads: 0,
      Hamstrings: 0,
      Adductoren: 0,
    };

    const sorted = [...workoutHistory].sort((a, b) => a.date.localeCompare(b.date));
    const spanWeeks = Math.max(
      1,
      sorted.length >= 2
        ? (new Date(sorted[sorted.length - 1].date).getTime() - new Date(sorted[0].date).getTime()) /
            (7 * 86400000)
        : 1
    );

    for (const w of workoutHistory) {
      for (const ex of w.exercises) {
        const mg = getMuscleGroup(ex.name, customExerciseMuscles);
        const working = ex.sets.filter((s) => isWorkingSet(s.type) && s.r > 0).length;
        counts[mg] = (counts[mg] ?? 0) + working;
      }
    }

    if (activeWorkout) {
      for (const ex of activeWorkout.exercises) {
        const mg = getMuscleGroup(ex.name, customExerciseMuscles);
        const working = ex.sets.filter((s) => s.completed && isWorkingSet(s.type) && s.r > 0).length;
        counts[mg] = (counts[mg] ?? 0) + working;
      }
    }

    return (Object.keys(counts) as MuscleGroup[]).map((mg) => {
      const totalSets = counts[mg];
      const weeklyAvg = Number((totalSets / spanWeeks).toFixed(1));
      const lm = VOLUME_LANDMARKS[mg];
      const status =
        weeklyAvg < lm.mev
          ? { label: 'Onder MEV', color: '#fbbf24' }
          : weeklyAvg <= lm.mav
          ? { label: 'Optimaal (MAV)', color: '#34d399' }
          : { label: 'Richting MRV', color: '#fb7185' };
      return { muscle: mg, totalSets, weeklyAvg, ...lm, status };
    });
  }, [workoutHistory, activeWorkout, customExerciseMuscles]);

  const activeRec = exerciseRecords[selectedEx];
  const selectedMuscle = getMuscleGroup(selectedEx, customExerciseMuscles);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>Analytics & Progressie</h1>
        <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.88rem' }}>
          e1RM-progressie, wekelijks spiergroepvolume (MEV/MAV/MRV) & PR-overzicht ({exerciseNames.length} oefeningen)
        </p>
      </div>

      {/* e1RM Progression Chart */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>e1RM Progressiegrafiek</h2>
            <span className="badge badge-muted">{selectedMuscle}</span>
          </div>
          <select
            className="input"
            style={{ width: 'auto', minWidth: 240 }}
            value={selectedEx}
            onChange={(e) => setSelectedEx(e.target.value)}
          >
            {exerciseNames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        {activeRec && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14, fontSize: '0.82rem' }}>
            <span className="badge badge-gold mono">
              Max Gewicht: {activeRec.maxWeightKg > 0 ? `${formatKg(activeRec.maxWeightKg)} kg` : activeRec.maxRepsOverall > 0 ? 'Bodyweight' : 'Nog geen sets'}
            </span>
            <span className="badge badge-blue mono">
              Best e1RM: {formatKg(activeRec.bestE1rmKg)} kg
            </span>
            <span className="badge badge-emerald mono">
              Max Reps: {activeRec.maxRepsOverall}
            </span>
          </div>
        )}

        <div style={{ width: '100%', height: 240 }}>
          {e1rmSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={e1rmSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="e1rmGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    background: '#0b0d12',
                    border: '1px solid rgba(56,189,248,0.3)',
                    borderRadius: 12,
                    fontSize: '0.82rem',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="e1rm"
                  name={activeRec?.maxWeightKg === 0 ? 'Max Reps' : 'Geschatte 1RM (kg)'}
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  fill="url(#e1rmGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', textAlign: 'center', padding: 16 }}>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>Oefening geregistreerd in e1RM-tracker!</div>
              <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                Vink je eerste werkset af in een workout om direct je e1RM-grafiek en MEV/MAV/MRV-volume te vullen.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Weekly Volume Landmarks (MEV / MAV / MRV) */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Layers size={18} color="#34d399" />
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
            Wekelijks Volume per Spiergroep (MEV / MAV / MRV)
          </h2>
        </div>

        <div className="grid-2">
          {muscleVolume.map((mv) => {
            const pct = Math.min(100, Math.round((mv.weeklyAvg / mv.mrv) * 100));
            return (
              <div
                key={mv.muscle}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: '#0b0d12',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{mv.muscle}</span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: mv.status.color }}>
                    {mv.status.label}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4, fontSize: '0.74rem', color: '#9ca3af', marginBottom: 6 }} className="mono">
                  <span>{mv.weeklyAvg} sets/wk ({mv.totalSets} totaal)</span>
                  <span>MEV {mv.mev} · MAV {mv.mav} · MRV {mv.mrv}</span>
                </div>
                <div style={{ height: 7, borderRadius: 99, background: '#181c27', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: mv.status.color,
                      borderRadius: 99,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PR Hall of Fame & Body Measurements */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Trophy size={18} color="#fbbf24" />
            <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700 }}>
              PR Hall of Fame ({exerciseNames.length} Oefeningen)
            </h2>
          </div>
          <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 7 }}>
            {exerciseNames
              .map((name) => [name, exerciseRecords[name]] as const)
              .sort((a, b) => (b[1]?.bestE1rmKg ?? 0) - (a[1]?.bestE1rmKg ?? 0))
              .map(([name, rec]) => (
                <div
                  key={name}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: '#0b0d12',
                    border: '1px solid rgba(255,255,255,0.05)',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>
                      {getMuscleGroup(name, customExerciseMuscles)} · {rec?.lastDate ? `Laatst: ${rec.lastDate}` : 'Nieuw'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }} className="mono">
                    <div style={{ color: '#fbbf24', fontWeight: 700 }}>
                      {rec && rec.maxWeightKg > 0
                        ? `${formatKg(rec.maxWeightKg)} kg × ${rec.maxRepsAtMaxWeight}`
                        : rec && rec.maxRepsOverall > 0
                        ? `BW × ${rec.maxRepsOverall}`
                        : '—'}
                    </div>
                    {rec && rec.bestE1rmKg > 0 && (
                      <div style={{ fontSize: '0.7rem', color: '#9ca3af' }}>e1RM {formatKg(rec.bestE1rmKg)} kg</div>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Scale size={18} color="#a78bfa" />
            <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700 }}>Lichaamsmetingen</h2>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              type="number"
              step="0.1"
              className="input mono"
              placeholder="Gewicht (kg)"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
            />
            <input
              type="number"
              step="0.1"
              className="input mono"
              placeholder="Vet %"
              value={newFat}
              onChange={(e) => setNewFat(e.target.value)}
            />
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const w = parseFloat(newWeight);
                if (!w) return;
                onAddMeasurement({
                  date: new Date().toISOString().slice(0, 10),
                  weightKg: w,
                  bodyFatPct: parseFloat(newFat) || undefined,
                });
              }}
            >
              <Plus size={15} /> Log
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[...measurements].reverse().map((m) => (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: '#0b0d12',
                  border: '1px solid rgba(255,255,255,0.06)',
                  fontSize: '0.84rem',
                }}
              >
                <span className="mono" style={{ color: '#9ca3af' }}>{m.date}</span>
                <div style={{ display: 'flex', gap: 12 }} className="mono">
                  <strong>{formatKg(m.weightKg)} kg</strong>
                  {m.bodyFatPct && <span style={{ color: '#a78bfa' }}>{m.bodyFatPct}% vet</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
