import {
  ExerciseRecord,
  PRRewardEvent,
  PRType,
  ProgressionRule,
  SetType,
  WorkoutSession,
} from '../types';

export function calculateE1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Number(weightKg.toFixed(1));
  return Number((weightKg * (1 + reps / 30)).toFixed(1));
}

export function formatKg(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
}

export function getBestRepsAtWeight(
  bestRepsByWeight: Record<string, number>,
  weight: number
): number {
  let best = 0;
  for (const [k, v] of Object.entries(bestRepsByWeight)) {
    if (Math.abs(Number(k) - weight) < 0.001) {
      if (v > best) best = v;
    }
  }
  return best;
}

export function isWorkingSet(type: SetType): boolean {
  return type !== 'warmup';
}

export interface PREvaluationResult {
  isPR: boolean;
  reward: PRRewardEvent | null;
  updatedRecord: ExerciseRecord;
}

/**
 * Evaluates a completed working set against exerciseRecords[exerciseName].
 * Triggers WEIGHT_PR, REP_PR, and/or E1RM_PR and returns the immediately updated record
 * so subsequent sets in the same session can also trigger new PRs!
 */
export function evaluateSetForPR(
  exerciseName: string,
  setType: SetType,
  loggedWeight: number,
  loggedReps: number,
  currentRecord?: ExerciseRecord
): PREvaluationResult {
  const existing: ExerciseRecord = currentRecord
    ? {
        ...currentRecord,
        bestRepsByWeight: { ...currentRecord.bestRepsByWeight },
        lastSets: [...currentRecord.lastSets],
      }
    : {
        maxWeightKg: 0,
        maxRepsAtMaxWeight: 0,
        maxRepsOverall: 0,
        bestE1rmKg: 0,
        bestRepsByWeight: {},
        lastDate: new Date().toISOString().slice(0, 10),
        lastSets: [],
      };

  if (!isWorkingSet(setType) || loggedReps <= 0) {
    return { isPR: false, reward: null, updatedRecord: existing };
  }

  const prTypes: PRType[] = [];
  const prevMaxWeight = existing.maxWeightKg;
  const prevBestRepsAtWeight = getBestRepsAtWeight(existing.bestRepsByWeight, loggedWeight);
  const prevMaxRepsOverall = existing.maxRepsOverall;
  const prevBestE1rm = existing.bestE1rmKg;
  const newE1rm = calculateE1RM(loggedWeight, loggedReps);

  // Trigger 1 — Gewichts-PR
  const isWeightPR = loggedWeight > 0 && loggedWeight > prevMaxWeight + 0.001;
  if (isWeightPR) {
    prTypes.push('WEIGHT_PR');
  }

  // Trigger 2 — Rep-PR (at this weight OR overall reps including bodyweight)
  const isRepAtWeightPR =
    (prevBestRepsAtWeight > 0 && loggedReps > prevBestRepsAtWeight) ||
    (loggedWeight === 0 && loggedReps > prevBestRepsAtWeight);
  const isOverallRepPR = loggedReps > prevMaxRepsOverall;
  const isRepPR = isRepAtWeightPR || isOverallRepPR;
  if (isRepPR) {
    prTypes.push('REP_PR');
  }

  // Trigger 3 — Kracht / e1RM-PR
  const isE1rmPR = loggedWeight > 0 && newE1rm > prevBestE1rm + 0.05;
  if (isE1rmPR) {
    prTypes.push('E1RM_PR');
  }

  // Update record immediately
  const updatedRecord: ExerciseRecord = {
    ...existing,
    bestRepsByWeight: { ...existing.bestRepsByWeight },
  };

  if (loggedWeight > updatedRecord.maxWeightKg) {
    updatedRecord.maxWeightKg = loggedWeight;
    updatedRecord.maxRepsAtMaxWeight = loggedReps;
  } else if (Math.abs(loggedWeight - updatedRecord.maxWeightKg) < 0.001 && loggedReps > updatedRecord.maxRepsAtMaxWeight) {
    updatedRecord.maxRepsAtMaxWeight = loggedReps;
  }

  if (loggedReps > updatedRecord.maxRepsOverall) {
    updatedRecord.maxRepsOverall = loggedReps;
  }

  if (newE1rm > updatedRecord.bestE1rmKg) {
    updatedRecord.bestE1rmKg = newE1rm;
  }

  // Normalize key storage: update matching key or create clean key
  const weightKey = String(loggedWeight);
  const matchingKey = Object.keys(updatedRecord.bestRepsByWeight).find(
    (k) => Math.abs(Number(k) - loggedWeight) < 0.001
  );
  const targetKey = matchingKey ?? weightKey;
  if (loggedReps > (updatedRecord.bestRepsByWeight[targetKey] ?? 0)) {
    updatedRecord.bestRepsByWeight[targetKey] = loggedReps;
  }

  if (prTypes.length === 0) {
    return { isPR: false, reward: null, updatedRecord };
  }

  // Build crisp Dutch headline & delta message
  let primaryType: PRType = prTypes[0];
  let headline = '';
  let detail = '';
  let deltaText = '';

  if (isWeightPR) {
    primaryType = 'WEIGHT_PR';
    const diff = Number((loggedWeight - prevMaxWeight).toFixed(2));
    headline = '🏆 NIEUW GEWICHTS-PR!';
    detail = `${exerciseName}: ${formatKg(prevMaxWeight)} kg → ${formatKg(loggedWeight)} kg`;
    deltaText = `+${formatKg(diff)} kg`;
  } else if (isRepPR) {
    primaryType = 'REP_PR';
    const baseReps = prevBestRepsAtWeight > 0 ? prevBestRepsAtWeight : prevMaxRepsOverall;
    const diff = loggedReps - baseReps;
    headline = '🔥 NIEUW REP-PR!';
    detail =
      loggedWeight > 0
        ? `${exerciseName} @ ${formatKg(loggedWeight)} kg: ${baseReps} → ${loggedReps} reps`
        : `${exerciseName} (BW): ${baseReps} → ${loggedReps} reps`;
    deltaText = `+${diff} ${diff === 1 ? 'rep' : 'reps'}`;
  } else {
    primaryType = 'E1RM_PR';
    const diff = Number((newE1rm - prevBestE1rm).toFixed(1));
    headline = '⚡ NIEUW KRACHT-PR!';
    detail = `${exerciseName}: Geschatte 1RM gestegen naar ${formatKg(newE1rm)} kg`;
    deltaText = `+${formatKg(diff)} kg e1RM`;
  }

  const reward: PRRewardEvent = {
    id: `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    exerciseName,
    types: prTypes,
    primaryType,
    headline,
    detail,
    loggedWeight,
    loggedReps,
    newE1rm,
    deltaText,
  };

  return { isPR: true, reward, updatedRecord };
}

/**
 * Subtle synthesized celebratory chime using Web Audio API (no external audio assets required)
 */
export function playPRChime(enabled: boolean): void {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6 bright triad
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.0001, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.065 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.065 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.38);
    });
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export function triggerPRHaptics(enabled: boolean): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([50, 30, 80]);
    }
  } catch {
    // Ignore unsupported devices
  }
}

export function getProgressionAdvice(
  exerciseName: string,
  record: ExerciseRecord | undefined,
  rule?: ProgressionRule
): string {
  if (!record || record.lastSets.length === 0) {
    return 'Eerste sessie — kies een gecontroleerd startgewicht (RIR 2).';
  }
  const workingSets = record.lastSets.filter((s) => s.t !== 'warmup');
  if (workingSets.length === 0) return 'Klaar voor werksets.';

  const topSet = workingSets.reduce((best, s) => (s.w > best.w || (s.w === best.w && s.r > best.r) ? s : best), workingSets[0]);

  const activeRule: ProgressionRule = rule ?? {
    mode: 'double',
    targetRepMin: 6,
    targetRepMax: 8,
    incrementKg: topSet.w >= 80 ? 5 : topSet.w >= 25 ? 2 : 1,
  };

  if (activeRule.mode === 'custom' && activeRule.customConditionReps && activeRule.customConditionWeight !== undefined && activeRule.customNextWeight !== undefined) {
    if (topSet.w >= activeRule.customConditionWeight && topSet.r >= activeRule.customConditionReps) {
      return `Custom regel bereikt! Verhoog vandaag naar ${formatKg(activeRule.customNextWeight)} kg.`;
    }
    return `Custom doel: haal ${activeRule.customConditionReps} reps op ${formatKg(activeRule.customConditionWeight)} kg → dan ${formatKg(activeRule.customNextWeight)} kg.`;
  }

  if (activeRule.mode === 'linear') {
    const nextW = Number((topSet.w + activeRule.incrementKg).toFixed(2));
    return `Lineaire progressie: probeer vandaag ${formatKg(nextW)} kg × ${topSet.r} reps.`;
  }

  if (activeRule.mode === 'rir') {
    return `RIR-advies (doel RIR ${activeRule.targetRir ?? 1}): behoud ${formatKg(topSet.w)} kg of +${formatKg(activeRule.incrementKg)} kg als laatste set RIR ≥ 2 voelde.`;
  }

  // Double progression default
  if (topSet.r >= activeRule.targetRepMax) {
    const nextW = Number((topSet.w + activeRule.incrementKg).toFixed(2));
    return `Double Progression: top-range (${activeRule.targetRepMax} reps) gehaald! Verhoog naar ${formatKg(nextW)} kg voor ${activeRule.targetRepMin}+ reps.`;
  }
  const targetReps = topSet.r + 1;
  return topSet.w > 0
    ? `Double Progression: mik op ${targetReps} reps @ ${formatKg(topSet.w)} kg (+1 rep voor Rep-PR).`
    : `Double Progression: mik op ${targetReps} reps (bodyweight Rep-PR).`;
}

export function recomputeExerciseRecords(history: WorkoutSession[]): Record<string, ExerciseRecord> {
  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  const records: Record<string, ExerciseRecord> = {};

  for (const session of sorted) {
    for (const ex of session.exercises) {
      const rec: ExerciseRecord = records[ex.name] ?? {
        maxWeightKg: 0,
        maxRepsAtMaxWeight: 0,
        maxRepsOverall: 0,
        bestE1rmKg: 0,
        bestRepsByWeight: {},
        lastDate: session.date.slice(0, 10),
        lastSets: [],
      };

      rec.lastDate = session.date.slice(0, 10);
      rec.lastSets = ex.sets.map((s) => ({ t: s.type, w: s.w, r: s.r }));

      for (const s of ex.sets) {
        if (!isWorkingSet(s.type) || s.r <= 0) continue;
        if (s.w > rec.maxWeightKg) {
          rec.maxWeightKg = s.w;
          rec.maxRepsAtMaxWeight = s.r;
        } else if (Math.abs(s.w - rec.maxWeightKg) < 0.001 && s.r > rec.maxRepsAtMaxWeight) {
          rec.maxRepsAtMaxWeight = s.r;
        }
        if (s.r > rec.maxRepsOverall) rec.maxRepsOverall = s.r;
        const e1rm = calculateE1RM(s.w, s.r);
        if (e1rm > rec.bestE1rmKg) rec.bestE1rmKg = e1rm;

        const key = String(s.w);
        const matchKey = Object.keys(rec.bestRepsByWeight).find((k) => Math.abs(Number(k) - s.w) < 0.001) ?? key;
        if (s.r > (rec.bestRepsByWeight[matchKey] ?? 0)) {
          rec.bestRepsByWeight[matchKey] = s.r;
        }
      }
      records[ex.name] = rec;
    }
  }
  return records;
}
