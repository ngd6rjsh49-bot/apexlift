export type SetType = 'warmup' | 'normal' | 'failure' | 'drop' | 'superset' | 'myoreps' | 'amrap';

export type MuscleGroup =
  | 'Borst'
  | 'Rug'
  | 'Schouders'
  | 'Biceps'
  | 'Triceps'
  | 'Onderarmen'
  | 'Quads'
  | 'Hamstrings'
  | 'Adductoren';

export interface LoggedSet {
  id: string;
  type: SetType;
  w: number;
  r: number;
  side?: 'both' | 'L' | 'R';
  rpe?: number;
  completed?: boolean;
  prBadges?: PRType[];
  note?: string;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  originalName?: string; // If swapped via Gym Profile or Mid-set Smart Swap
  notes?: string;
  supersetGroup?: string;
  sets: LoggedSet[];
}

export interface WorkoutSession {
  id: string;
  date: string; // ISO local datetime e.g. 2026-11-26T12:37
  title: string;
  durationMin: number;
  exercises: WorkoutExercise[];
  prsCount?: number;
  prEvents?: PRRewardEvent[];
  readiness?: ReadinessCheck;
  feedback?: Record<string, MuscleFeedback>;
}

export interface SeedSet {
  t?: SetType;
  type?: SetType;
  w: number;
  r: number;
}

export interface ExerciseRecord {
  maxWeightKg: number;
  maxRepsAtMaxWeight: number;
  maxRepsOverall: number;
  bestE1rmKg: number;
  bestRepsByWeight: Record<string, number>;
  lastDate: string;
  lastSets: { t: SetType; w: number; r: number }[];
}

export type PRType = 'WEIGHT_PR' | 'REP_PR' | 'E1RM_PR';

export interface PRRewardEvent {
  id: string;
  timestamp: number;
  exerciseName: string;
  types: PRType[];
  primaryType: PRType;
  headline: string;
  detail: string;
  loggedWeight: number;
  loggedReps: number;
  newE1rm: number;
  deltaText: string;
}

export interface RoutineExerciseTemplate {
  name: string;
  sets: { type: SetType; w: number; r: number }[];
  notes?: string;
}

export interface Routine {
  id: string;
  title: string;
  description?: string;
  lastPerformed?: string;
  exercises: RoutineExerciseTemplate[];
  weeks?: number;
}

export type GymProfileId = 'hoofdgym' | 'home_gym' | 'vakantie';

export interface GymProfile {
  id: GymProfileId;
  name: string;
  subtitle: string;
  availableEquipment: ('machine' | 'cable' | 'dumbbell' | 'barbell' | 'smith' | 'bodyweight')[];
}

export interface ReadinessCheck {
  sleep: number; // 1-5
  energy: number; // 1-5
  soreness: number; // 1-5 (5 = geen spierpijn / fris)
  score: number; // 0-100
  scalingFactor: number; // e.g. 1.0 or 0.95 or 0.9
}

export interface MuscleFeedback {
  pump: number; // 1-5
  soreness: number; // 1-5
  jointStress: number; // 1-5
}

export type ProgressionMode = 'double' | 'linear' | 'rir' | 'custom';

export interface ProgressionRule {
  mode: ProgressionMode;
  targetRepMin: number;
  targetRepMax: number;
  incrementKg: number;
  targetRir?: number;
  customConditionReps?: number;
  customConditionWeight?: number;
  customNextWeight?: number;
}

export interface ActiveWorkoutState {
  sessionId: string;
  routineId?: string;
  title: string;
  startedAt: number;
  exercises: WorkoutExercise[];
  readiness?: ReadinessCheck;
  prEvents: PRRewardEvent[];
  feedback: Record<string, MuscleFeedback>;
  restTimerEndAt: number | null;
  restDurationSec: number;
}

export interface BodyMeasurement {
  id: string;
  date: string;
  weightKg: number;
  bodyFatPct?: number;
  armCm?: number;
  chestCm?: number;
  waistCm?: number;
  thighCm?: number;
}

export type NutritionGoalType = 'lean_bulk' | 'bulk' | 'maintenance' | 'cut' | 'aggressive_cut' | 'custom';

export interface NutritionProfile {
  goal: NutritionGoalType;
  heightCm: number;
  age: number;
  activityMultiplier: number; // e.g. 1.55
  proteinPerKg: number; // e.g. 2.0
  fatPct: number; // e.g. 0.25
  customCalories?: number;
  customProteinG?: number;
  customCarbsG?: number;
  customFatG?: number;
}

export interface FoodLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  time: string;
  mealType?: MealType;
}

export type MealType = 'Ontbijt' | 'Lunch' | 'Diner' | 'Snack / Shake' | 'Pre/Post Workout';

export interface FavoriteMeal {
  id: string;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  basePortion?: number; // e.g. 1.0 or 100g
  portionUnit?: string;
  mealType?: MealType;
}

export interface MacroTargetRange {
  minCalories?: number;
  maxCalories?: number;
  minProteinG?: number;
  maxProteinG?: number;
  minCarbsG?: number;
  maxCarbsG?: number;
  minFatG?: number;
  maxFatG?: number;
}

export interface NutritionState {
  profile: NutritionProfile;
  targetRange?: MacroTargetRange;
  logs: FoodLogEntry[];
  favorites?: FavoriteMeal[];
}

export interface AppSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  defaultRestSec: number;
  barbellWeightKg: number;
  activeGymProfile: GymProfileId;
  showReadinessBeforeStart: boolean;
}

export interface AppState {
  version: number;
  seeded: boolean;
  routines: Routine[];
  exerciseRecords: Record<string, ExerciseRecord>;
  customExerciseMuscles?: Record<string, MuscleGroup>;
  workoutHistory: WorkoutSession[];
  activeWorkout: ActiveWorkoutState | null;
  progressionRules: Record<string, ProgressionRule>;
  measurements: BodyMeasurement[];
  nutrition?: NutritionState;
  settings: AppSettings;
}
