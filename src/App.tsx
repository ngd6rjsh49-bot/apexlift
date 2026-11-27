import React, { useEffect, useMemo, useState } from 'react';
import {
  Dumbbell,
  Play,
  BarChart3,
  Calendar,
  Settings,
  Layers,
  Trophy,
  Flame,
  Clock,
  Building2,
  WifiOff,
  Plus,
  Utensils,
} from 'lucide-react';
import {
  ActiveWorkoutState,
  AppSettings,
  AppState,
  BodyMeasurement,
  FoodLogEntry,
  GymProfileId,
  MuscleFeedback,
  MuscleGroup,
  NutritionProfile,
  PRRewardEvent,
  ProgressionRule,
  ReadinessCheck,
  Routine,
  SetType,
  WorkoutSession,
} from './types';
import { EXERCISE_SWAPS, GYM_PROFILES, getMuscleGroup } from './data/seedData';
import { loadStateFromIDB, loadStateSync, resetToSeedData, saveState } from './utils/storage';
import {
  evaluateSetForPR,
  formatKg,
  playPRChime,
  recomputeExerciseRecords,
  triggerPRHaptics,
} from './utils/prEngine';
import { PRCelebrationOverlay } from './components/PRCelebrationOverlay';
import { ReadinessModal } from './components/ReadinessModal';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { SmartwatchCompanion } from './components/SmartwatchCompanion';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';
import { ProgramsView } from './components/ProgramsView';
import { AnalyticsView } from './components/AnalyticsView';
import { HistoryCalendarView } from './components/HistoryCalendarView';
import { SettingsView } from './components/SettingsView';
import { NutritionView } from './components/NutritionView';
import { GymToolsModal } from './components/GymToolsModal';

type Tab = 'home' | 'programs' | 'nutrition' | 'analytics' | 'history' | 'settings';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadStateSync());
  const [tab, setTab] = useState<Tab>('home');
  const [activeReward, setActiveReward] = useState<PRRewardEvent | null>(null);
  const [pendingRoutine, setPendingRoutine] = useState<Routine | null>(null);
  const [summarySession, setSummarySession] = useState<WorkoutSession | null>(null);
  const [watchOpen, setWatchOpen] = useState(false);
  const [standaloneWarmupOpen, setStandaloneWarmupOpen] = useState(false);

  const registerNewExercise = (name: string, muscle?: MuscleGroup) => {
    setState((prev) => {
      const resolvedMuscle = muscle ?? getMuscleGroup(name, prev.customExerciseMuscles);
      const nextMuscles = { ...(prev.customExerciseMuscles ?? {}), [name]: resolvedMuscle };
      const nextRecords = prev.exerciseRecords[name]
        ? prev.exerciseRecords
        : {
            ...prev.exerciseRecords,
            [name]: {
              maxWeightKg: 0,
              maxRepsAtMaxWeight: 0,
              maxRepsOverall: 0,
              bestE1rmKg: 0,
              bestRepsByWeight: {},
              lastDate: new Date().toISOString().slice(0, 10),
              lastSets: [],
            },
          };
      return {
        ...prev,
        customExerciseMuscles: nextMuscles,
        exerciseRecords: nextRecords,
      };
    });
  };

  // Hydrate from IndexedDB if localStorage was wiped
  useEffect(() => {
    loadStateFromIDB().then((idbState) => {
      if (idbState && idbState.seeded && idbState.workoutHistory.length > state.workoutHistory.length) {
        setState(idbState);
      }
    });
  }, []);

  // Persist every state change local-first
  useEffect(() => {
    saveState(state);
  }, [state]);

  const applyGymProfileSwap = (name: string, profile: GymProfileId): { name: string; originalName?: string } => {
    if (profile === 'hoofdgym') return { name };
    const swap = EXERCISE_SWAPS[name];
    if (!swap) return { name };
    const mapped = profile === 'home_gym' ? swap.home_gym : swap.vakantie;
    return mapped !== name ? { name: mapped, originalName: name } : { name };
  };

  const launchWorkout = (routine: Routine | null, readiness?: ReadinessCheck) => {
    const scale = readiness?.scalingFactor ?? 1.0;
    const roundScale = (w: number) => (w <= 0 ? 0 : Number((Math.round((w * scale) / 0.5) * 0.5).toFixed(2)));
    const profile = state.settings.activeGymProfile;

    const exercises = routine
      ? routine.exercises.map((ex, idx) => {
          const swapped = applyGymProfileSwap(ex.name, profile);
          return {
            id: `ex-${Date.now()}-${idx}`,
            name: swapped.name,
            originalName: swapped.originalName,
            sets: ex.sets.map((s, sIdx) => ({
              id: `set-${Date.now()}-${idx}-${sIdx}`,
              type: s.type,
              w: s.type === 'warmup' ? s.w : roundScale(s.w),
              r: s.r,
              completed: false,
            })),
          };
        })
      : [
          {
            id: `ex-${Date.now()}-0`,
            name: 'Leg Press (Machine)',
            sets: [
              { id: `set-${Date.now()}-0-0`, type: 'warmup' as SetType, w: 120, r: 10, completed: false },
              { id: `set-${Date.now()}-0-1`, type: 'failure' as SetType, w: 200, r: 6, completed: false },
            ],
          },
        ];

    const activeWorkout: ActiveWorkoutState = {
      sessionId: `sess-${Date.now()}`,
      routineId: routine?.id,
      title: routine?.title ?? 'Vrije Workout',
      startedAt: Date.now(),
      exercises,
      readiness,
      prEvents: [],
      feedback: {},
      restTimerEndAt: null,
      restDurationSec: state.settings.defaultRestSec,
    };

    setState((prev) => ({ ...prev, activeWorkout }));
    setTab('home');
  };

  const handleRequestStartRoutine = (routine: Routine) => {
    if (state.settings.showReadinessBeforeStart) {
      setPendingRoutine(routine);
    } else {
      launchWorkout(routine);
    }
  };

  const handleUpdateSet = (
    exId: string,
    setId: string,
    patch: Partial<{ w: number; r: number; type: SetType; side: 'both' | 'L' | 'R' }>
  ) => {
    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      return {
        ...prev,
        activeWorkout: {
          ...prev.activeWorkout,
          exercises: prev.activeWorkout.exercises.map((ex) =>
            ex.id !== exId
              ? ex
              : {
                  ...ex,
                  sets: ex.sets.map((s) => (s.id !== setId ? s : { ...s, ...patch })),
                }
          ),
        },
      };
    });
  };

  // CORE FEATURE: Real-Time PR & Progressive Overload Reward Engine
  const handleToggleSetComplete = (exId: string, setId: string) => {
    if (!state.activeWorkout) return;
    const targetEx = state.activeWorkout.exercises.find((e) => e.id === exId);
    const targetSet = targetEx?.sets.find((s) => s.id === setId);
    if (!targetEx || !targetSet) return;

    const becomingCompleted = !targetSet.completed;
    let evalResult: ReturnType<typeof evaluateSetForPR> | null = null;

    if (becomingCompleted) {
      evalResult = evaluateSetForPR(
        targetEx.name,
        targetSet.type,
        targetSet.w,
        targetSet.r,
        state.exerciseRecords[targetEx.name]
      );
    }

    setState((prev) => {
      if (!prev.activeWorkout) return prev;
      let nextRecords = prev.exerciseRecords;
      let nextPrEvents = prev.activeWorkout.prEvents;
      let prBadges = targetSet.prBadges;
      let restTimerEndAt = prev.activeWorkout.restTimerEndAt;

      if (becomingCompleted && evalResult) {
        nextRecords = {
          ...prev.exerciseRecords,
          [targetEx.name]: evalResult.updatedRecord,
        };

        if (evalResult.isPR && evalResult.reward) {
          prBadges = evalResult.reward.types;
          nextPrEvents = [...nextPrEvents, evalResult.reward];
        } else {
          prBadges = undefined;
        }

        // Start rest timer immediately in background
        restTimerEndAt = Date.now() + prev.activeWorkout.restDurationSec * 1000;
      } else {
        prBadges = undefined;
      }

      return {
        ...prev,
        exerciseRecords: nextRecords,
        activeWorkout: {
          ...prev.activeWorkout,
          prEvents: nextPrEvents,
          restTimerEndAt,
          exercises: prev.activeWorkout.exercises.map((ex) =>
            ex.id !== exId
              ? ex
              : {
                  ...ex,
                  sets: ex.sets.map((s) =>
                    s.id !== setId ? s : { ...s, completed: becomingCompleted, prBadges }
                  ),
                }
          ),
        },
      };
    });

    if (becomingCompleted && evalResult?.isPR && evalResult.reward) {
      setActiveReward(evalResult.reward);
      playPRChime(state.settings.soundEnabled);
      triggerPRHaptics(state.settings.hapticsEnabled);
    }
  };

  const handleFinishWorkout = (applyToRoutine: boolean) => {
    if (!state.activeWorkout) return;
    const aw = state.activeWorkout;
    const durationMin = Math.max(1, Math.round((Date.now() - aw.startedAt) / 60000));
    const pad = (n: number) => String(n).padStart(2, '0');
    const d = new Date();
    const dateIso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

    const completedSession: WorkoutSession = {
      id: aw.sessionId,
      date: dateIso,
      title: aw.title,
      durationMin,
      exercises: aw.exercises.map((ex) => ({
        ...ex,
        sets: ex.sets.filter((s) => s.completed || s.r > 0),
      })),
      prsCount: aw.prEvents.length,
      prEvents: aw.prEvents,
      readiness: aw.readiness,
      feedback: aw.feedback,
    };

    setState((prev) => {
      const nextHistory = [...prev.workoutHistory, completedSession];
      const nextRecords = { ...prev.exerciseRecords, ...recomputeExerciseRecords(nextHistory) };
      const nextRoutines = applyToRoutine && aw.routineId
        ? prev.routines.map((r) =>
            r.id !== aw.routineId
              ? r
              : {
                  ...r,
                  lastPerformed: dateIso,
                  description: `${aw.exercises.length} oefeningen · Laatste sessie ${dateIso.slice(0, 10)}`,
                  exercises: aw.exercises.map((ex) => ({
                    name: ex.name,
                    sets: ex.sets.map((s) => ({ type: s.type, w: s.w, r: s.r })),
                  })),
                }
          )
        : prev.routines;

      return {
        ...prev,
        workoutHistory: nextHistory,
        exerciseRecords: nextRecords,
        routines: nextRoutines,
        activeWorkout: null,
      };
    });

    setWatchOpen(false);
    setSummarySession(completedSession);
  };

  const stats = useMemo(() => {
    const totalWorkouts = state.workoutHistory.length;
    const totalExercises = Object.keys(state.exerciseRecords).length;
    const latest = [...state.workoutHistory].sort((a, b) => b.date.localeCompare(a.date))[0];
    const topE1rmEntry = Object.entries(state.exerciseRecords).sort(
      (a, b) => b[1].bestE1rmKg - a[1].bestE1rmKg
    )[0];
    return { totalWorkouts, totalExercises, latest, topE1rmEntry };
  }, [state.workoutHistory, state.exerciseRecords]);

  const navItems: { id: Tab; label: string; icon: React.FC<{ size?: number }> }[] = [
    { id: 'home', label: 'Start', icon: Dumbbell },
    { id: 'programs', label: 'Programma\'s', icon: Layers },
    { id: 'nutrition', label: 'Voeding', icon: Utensils },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'history', label: 'Geschiedenis', icon: Calendar },
    { id: 'settings', label: 'Instellingen', icon: Settings },
  ];

  const activeGym = GYM_PROFILES.find((g) => g.id === state.settings.activeGymProfile) ?? GYM_PROFILES[0];

  return (
    <div className="app-shell">
      {/* Real-Time Non-Blocking PR Celebration Overlay */}
      <PRCelebrationOverlay reward={activeReward} onDismiss={() => setActiveReward(null)} />

      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px 18px' }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              background: 'linear-gradient(135deg, #d97706, #fbbf24)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#090b10',
              fontWeight: 900,
              fontSize: '1.1rem',
            }}
          >
            A
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.02em' }}>ApexLift</div>
            <div style={{ fontSize: '0.68rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: 4 }}>
              <WifiOff size={10} /> Offline-First Engine
            </div>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === 'home' && state.activeWorkout && (
                <span
                  style={{
                    marginLeft: 'auto',
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#10b981',
                    boxShadow: '0 0 8px #10b981',
                  }}
                />
              )}
            </button>
          ))}
        </nav>

        <div className="card" style={{ padding: 12, background: '#080a0f' }}>
          <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginBottom: 4 }}>Actief Gym-Profiel</div>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Building2 size={14} color="#38bdf8" /> {activeGym.name}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {tab === 'home' && state.activeWorkout ? (
          <ActiveWorkoutView
            workout={state.activeWorkout}
            exerciseRecords={state.exerciseRecords}
            customExerciseMuscles={state.customExerciseMuscles}
            progressionRules={state.progressionRules}
            soundEnabled={state.settings.soundEnabled}
            barbellWeightKg={state.settings.barbellWeightKg}
            watchOpen={watchOpen}
            onToggleWatch={() => setWatchOpen((w) => !w)}
            onToggleSound={() =>
              setState((prev) => ({
                ...prev,
                settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
              }))
            }
            onChangeBarbellWeight={(kg) =>
              setState((prev) => ({
                ...prev,
                settings: { ...prev.settings, barbellWeightKg: kg },
              }))
            }
            onUpdateSet={handleUpdateSet}
            onToggleSetComplete={handleToggleSetComplete}
            onAddSet={(exId) =>
              setState((prev) => {
                if (!prev.activeWorkout) return prev;
                return {
                  ...prev,
                  activeWorkout: {
                    ...prev.activeWorkout,
                    exercises: prev.activeWorkout.exercises.map((ex) => {
                      if (ex.id !== exId) return ex;
                      const last = ex.sets[ex.sets.length - 1];
                      return {
                        ...ex,
                        sets: [
                          ...ex.sets,
                          {
                            id: `set-${Date.now()}`,
                            type: last?.type === 'warmup' ? 'normal' : last?.type ?? 'normal',
                            w: last?.w ?? 20,
                            r: last?.r ?? 8,
                            completed: false,
                          },
                        ],
                      };
                    }),
                  },
                };
              })
            }
            onRemoveSet={(exId, setId) =>
              setState((prev) => {
                if (!prev.activeWorkout) return prev;
                return {
                  ...prev,
                  activeWorkout: {
                    ...prev.activeWorkout,
                    exercises: prev.activeWorkout.exercises.map((ex) =>
                      ex.id !== exId ? ex : { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
                    ),
                  },
                };
              })
            }
            onAddExercise={(name, muscle) => {
              registerNewExercise(name, muscle);
              setState((prev) => {
                if (!prev.activeWorkout) return prev;
                const rec = prev.exerciseRecords[name];
                const defaultSets = rec?.lastSets.length
                  ? rec.lastSets.map((s, idx) => ({
                      id: `set-${Date.now()}-${idx}`,
                      type: s.t,
                      w: s.w,
                      r: s.r,
                      completed: false,
                    }))
                  : [
                      { id: `set-${Date.now()}-0`, type: 'normal' as SetType, w: 20, r: 8, completed: false },
                      { id: `set-${Date.now()}-1`, type: 'failure' as SetType, w: 20, r: 8, completed: false },
                    ];
                return {
                  ...prev,
                  activeWorkout: {
                    ...prev.activeWorkout,
                    exercises: [
                      ...prev.activeWorkout.exercises,
                      { id: `ex-${Date.now()}`, name, sets: defaultSets },
                    ],
                  },
                };
              });
            }}
            onRemoveExercise={(exId) =>
              setState((prev) => {
                if (!prev.activeWorkout) return prev;
                return {
                  ...prev,
                  activeWorkout: {
                    ...prev.activeWorkout,
                    exercises: prev.activeWorkout.exercises.filter((e) => e.id !== exId),
                  },
                };
              })
            }
            onSwapExercise={(exId, newName) => {
              registerNewExercise(newName);
              setState((prev) => {
                if (!prev.activeWorkout) return prev;
                return {
                  ...prev,
                  activeWorkout: {
                    ...prev.activeWorkout,
                    exercises: prev.activeWorkout.exercises.map((ex) =>
                      ex.id !== exId
                        ? ex
                        : { ...ex, originalName: ex.originalName ?? ex.name, name: newName }
                    ),
                  },
                };
              });
            }}
            onInsertWarmups={(exId, warmups) =>
              setState((prev) => {
                if (!prev.activeWorkout) return prev;
                return {
                  ...prev,
                  activeWorkout: {
                    ...prev.activeWorkout,
                    exercises: prev.activeWorkout.exercises.map((ex) =>
                      ex.id !== exId
                        ? ex
                        : {
                            ...ex,
                            sets: [
                              ...warmups.map((w, i) => ({
                                id: `wu-${Date.now()}-${i}`,
                                type: 'warmup' as SetType,
                                w: w.w,
                                r: w.r,
                                completed: false,
                              })),
                              ...ex.sets,
                            ],
                          }
                    ),
                  },
                };
              })
            }
            onUpdateRule={(exName, rule: ProgressionRule) =>
              setState((prev) => ({
                ...prev,
                progressionRules: { ...prev.progressionRules, [exName]: rule },
              }))
            }
            onUpdateFeedback={(muscle, fb: MuscleFeedback) =>
              setState((prev) => {
                if (!prev.activeWorkout) return prev;
                return {
                  ...prev,
                  activeWorkout: {
                    ...prev.activeWorkout,
                    feedback: { ...prev.activeWorkout.feedback, [muscle]: fb },
                  },
                };
              })
            }
            onAdjustRestTimer={(deltaSec) =>
              setState((prev) => {
                if (!prev.activeWorkout) return prev;
                if (deltaSec === null) {
                  return { ...prev, activeWorkout: { ...prev.activeWorkout, restTimerEndAt: null } };
                }
                const base = prev.activeWorkout.restTimerEndAt ?? Date.now();
                return {
                  ...prev,
                  activeWorkout: {
                    ...prev.activeWorkout,
                    restTimerEndAt: Math.max(Date.now(), base + deltaSec * 1000),
                  },
                };
              })
            }
            onFinishWorkout={handleFinishWorkout}
            onDiscardWorkout={() => {
              setWatchOpen(false);
              setState((prev) => ({ ...prev, activeWorkout: null }));
            }}
          />
        ) : tab === 'home' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {/* Top Hero */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span className="badge badge-gold">ApexLift Pro</span>
                  <span className="badge badge-emerald">14 sessies geladen</span>
                </div>
                <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                  Klaar om PR&apos;s te breken?
                </h1>
              </div>

              {/* 1-Tap Gym Profile Switcher */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {GYM_PROFILES.map((p) => (
                  <button
                    key={p.id}
                    className={`btn btn-sm ${state.settings.activeGymProfile === p.id ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, activeGymProfile: p.id },
                      }))
                    }
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            {/* KPI Row */}
            <div className="grid-4">
              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.74rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Flame size={14} color="#38bdf8" /> Gelogde Sessies
                </div>
                <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: 4 }}>
                  {stats.totalWorkouts}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>22 okt – 26 nov 2026</div>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.74rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Dumbbell size={14} color="#34d399" /> Oefeningen
                </div>
                <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: 4 }}>
                  {stats.totalExercises}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>Met PR-historiek</div>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.74rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Trophy size={14} color="#fbbf24" /> Hoogste e1RM
                </div>
                <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: 4, color: '#fbbf24' }}>
                  {stats.topE1rmEntry ? `${formatKg(stats.topE1rmEntry[1].bestE1rmKg)} kg` : '—'}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {stats.topE1rmEntry?.[0]}
                </div>
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.74rem', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} color="#a78bfa" /> Laatste Training
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 6 }}>
                  {stats.latest?.title ?? '—'}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#6b7280' }} className="mono">
                  {stats.latest?.date.slice(0, 10)} · {stats.latest?.durationMin}m
                </div>
              </div>
            </div>

            {/* Quick-Start Routines */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Snelstart Splits</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-gold btn-sm" onClick={() => setStandaloneWarmupOpen(true)}>
                    <Flame size={15} /> Warm-up Calculator
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => launchWorkout(null)}>
                    <Plus size={15} /> Lege Workout
                  </button>
                </div>
              </div>

              <div className="grid-2">
                {state.routines.map((r) => (
                  <div
                    key={r.id}
                    className="card-interactive"
                    onClick={() => handleRequestStartRoutine(r)}
                    style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{r.title}</h3>
                        <span className="badge badge-blue mono">{r.exercises.length} oef.</span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#9ca3af', marginBottom: 10 }}>
                        {r.lastPerformed ? `Laatst uitgevoerd: ${r.lastPerformed.slice(0, 10)}` : r.description}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        {r.exercises.slice(0, 4).map((ex, i) => {
                          const swapped = applyGymProfileSwap(ex.name, state.settings.activeGymProfile);
                          const topSet = ex.sets[ex.sets.length - 1];
                          return (
                            <div
                              key={`${ex.name}-${i}`}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '0.8rem',
                                color: '#d1d5db',
                                gap: 8,
                              }}
                            >
                              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {swapped.name}
                                {swapped.originalName && (
                                  <span style={{ color: '#a78bfa', fontSize: '0.7rem' }}> (swap)</span>
                                )}
                              </span>
                              <span className="mono" style={{ color: '#9ca3af', flexShrink: 0 }}>
                                {ex.sets.length}× · {topSet.w > 0 ? `${formatKg(topSet.w)}kg` : 'BW'}
                              </span>
                            </div>
                          );
                        })}
                        {r.exercises.length > 4 && (
                          <div style={{ fontSize: '0.74rem', color: '#6b7280' }}>
                            +{r.exercises.length - 4} meer...
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRequestStartRoutine(r);
                      }}
                    >
                      <Play size={16} fill="currentColor" /> Start {r.title}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {tab === 'programs' && (
          <ProgramsView
            routines={state.routines}
            exerciseRecords={state.exerciseRecords}
            customExerciseMuscles={state.customExerciseMuscles}
            onStartRoutine={handleRequestStartRoutine}
            onSaveRoutine={(updated) =>
              setState((prev) => ({
                ...prev,
                routines: prev.routines.map((r) => (r.id === updated.id ? updated : r)),
              }))
            }
            onImportTemplate={(tplRoutines) =>
              setState((prev) => ({
                ...prev,
                routines: [
                  ...prev.routines,
                  ...tplRoutines.map((tr, i) => ({
                    ...tr,
                    id: `tpl-${Date.now()}-${i}`,
                  })),
                ],
              }))
            }
            onRegisterExercise={registerNewExercise}
          />
        )}

        {tab === 'nutrition' && state.nutrition && (
          <NutritionView
            nutrition={state.nutrition}
            measurements={state.measurements}
            onUpdateProfile={(patch: Partial<NutritionProfile>) =>
              setState((prev) => ({
                ...prev,
                nutrition: {
                  ...(prev.nutrition ?? {
                    profile: { goal: 'lean_bulk', heightCm: 180, age: 26, activityMultiplier: 1.55, proteinPerKg: 2.0, fatPct: 0.25 },
                    logs: [],
                  }),
                  profile: {
                    ...(prev.nutrition?.profile ?? { goal: 'lean_bulk', heightCm: 180, age: 26, activityMultiplier: 1.55, proteinPerKg: 2.0, fatPct: 0.25 }),
                    ...patch,
                  },
                },
              }))
            }
            onUpdateTargetRange={(patch) =>
              setState((prev) => ({
                ...prev,
                nutrition: {
                  ...(prev.nutrition ?? {
                    profile: { goal: 'lean_bulk', heightCm: 180, age: 26, activityMultiplier: 1.55, proteinPerKg: 2.0, fatPct: 0.25 },
                    logs: [],
                  }),
                  targetRange: {
                    ...(prev.nutrition?.targetRange ?? {}),
                    ...patch,
                  },
                },
              }))
            }
            onAddFood={(entry: Omit<FoodLogEntry, 'id'>) =>
              setState((prev) => ({
                ...prev,
                nutrition: {
                  ...(prev.nutrition ?? {
                    profile: { goal: 'lean_bulk', heightCm: 180, age: 26, activityMultiplier: 1.55, proteinPerKg: 2.0, fatPct: 0.25 },
                    logs: [],
                  }),
                  logs: [...(prev.nutrition?.logs ?? []), { ...entry, id: `food-${Date.now()}` }],
                },
              }))
            }
            onUpdateFood={(entry: FoodLogEntry) =>
              setState((prev) => ({
                ...prev,
                nutrition: prev.nutrition
                  ? {
                      ...prev.nutrition,
                      logs: prev.nutrition.logs.map((l) => (l.id === entry.id ? entry : l)),
                    }
                  : prev.nutrition,
              }))
            }
            onDeleteFood={(id: string) =>
              setState((prev) => ({
                ...prev,
                nutrition: prev.nutrition
                  ? { ...prev.nutrition, logs: prev.nutrition.logs.filter((l) => l.id !== id) }
                  : prev.nutrition,
              }))
            }
            onRestoreFoods={(entries: FoodLogEntry[]) =>
              setState((prev) => ({
                ...prev,
                nutrition: prev.nutrition
                  ? { ...prev.nutrition, logs: [...prev.nutrition.logs, ...entries] }
                  : prev.nutrition,
              }))
            }
            onAddFavorite={(fav) =>
              setState((prev) => ({
                ...prev,
                nutrition: {
                  ...(prev.nutrition ?? {
                    profile: { goal: 'lean_bulk', heightCm: 180, age: 26, activityMultiplier: 1.55, proteinPerKg: 2.0, fatPct: 0.25 },
                    logs: [],
                  }),
                  favorites: [...(prev.nutrition?.favorites ?? []), { ...fav, id: `fav-${Date.now()}` }],
                },
              }))
            }
            onDeleteFavorite={(id: string) =>
              setState((prev) => ({
                ...prev,
                nutrition: prev.nutrition
                  ? {
                      ...prev.nutrition,
                      favorites: (prev.nutrition.favorites ?? []).filter((f) => f.id !== id),
                    }
                  : prev.nutrition,
              }))
            }
            onCopyDayLogs={(fromDate: string, toDate: string) =>
              setState((prev) => {
                if (!prev.nutrition) return prev;
                const sourceLogs = prev.nutrition.logs.filter((l) => l.date === fromDate);
                if (sourceLogs.length === 0) return prev;
                const cloned = sourceLogs.map((l, i) => ({
                  ...l,
                  id: `food-copied-${Date.now()}-${i}`,
                  date: toDate,
                }));
                return {
                  ...prev,
                  nutrition: {
                    ...prev.nutrition,
                    logs: [...prev.nutrition.logs, ...cloned],
                  },
                };
              })
            }
            onImportNutritionState={(importedState) =>
              setState((prev) => ({
                ...prev,
                nutrition: importedState,
              }))
            }
          />
        )}

        {tab === 'analytics' && (
          <AnalyticsView
            workoutHistory={state.workoutHistory}
            activeWorkout={state.activeWorkout}
            exerciseRecords={state.exerciseRecords}
            customExerciseMuscles={state.customExerciseMuscles}
            measurements={state.measurements}
            onAddMeasurement={(m: Omit<BodyMeasurement, 'id'>) =>
              setState((prev) => ({
                ...prev,
                measurements: [...prev.measurements, { ...m, id: `m-${Date.now()}` }],
              }))
            }
          />
        )}

        {tab === 'history' && <HistoryCalendarView workoutHistory={state.workoutHistory} />}

        {tab === 'settings' && (
          <SettingsView
            settings={state.settings}
            workoutHistory={state.workoutHistory}
            onUpdateSettings={(patch: Partial<AppSettings>) =>
              setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
            }
            onImportHistory={(merged) =>
              setState((prev) => ({
                ...prev,
                workoutHistory: merged,
                exerciseRecords: recomputeExerciseRecords(merged),
              }))
            }
            onResetSeed={() => setState(resetToSeedData())}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-nav">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`mobile-nav-item ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* Smartwatch Companion Live Sync Overlay */}
      {watchOpen && state.activeWorkout && (
        <SmartwatchCompanion
          workout={state.activeWorkout}
          onUpdateSet={handleUpdateSet}
          onToggleSetComplete={handleToggleSetComplete}
          onClose={() => setWatchOpen(false)}
        />
      )}

      {/* Pre-Workout Readiness Check Modal */}
      {pendingRoutine && (
        <ReadinessModal
          routineTitle={pendingRoutine.title}
          onStart={(readiness) => {
            const r = pendingRoutine;
            setPendingRoutine(null);
            launchWorkout(r, readiness);
          }}
          onCancel={() => setPendingRoutine(null)}
        />
      )}

      {/* Standalone Warm-up Calculator Modal */}
      {standaloneWarmupOpen && (
        <GymToolsModal
          mode="warmup"
          exerciseName="Leg Press (Machine)"
          targetWeight={state.exerciseRecords['Leg Press (Machine)']?.maxWeightKg ?? 200}
          barbellWeightKg={state.settings.barbellWeightKg}
          exerciseRecords={state.exerciseRecords}
          allowExerciseSelect
          onChangeBarbellWeight={(kg) =>
            setState((prev) => ({
              ...prev,
              settings: { ...prev.settings, barbellWeightKg: kg },
            }))
          }
          onClose={() => setStandaloneWarmupOpen(false)}
        />
      )}

      {/* Post-Workout Summary & PR Trophies Modal */}
      {summarySession && (
        <WorkoutSummaryModal session={summarySession} onClose={() => setSummarySession(null)} />
      )}
    </div>
  );
}
