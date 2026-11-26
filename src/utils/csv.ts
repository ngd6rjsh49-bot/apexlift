import { SetType, WorkoutSession } from '../types';

/**
 * Exports workout history to Hevy-compatible CSV format
 */
export function exportWorkoutsToHevyCSV(history: WorkoutSession[]): string {
  const headers = [
    'title',
    'start_time',
    'end_time',
    'description',
    'exercise_title',
    'superset_id',
    'exercise_notes',
    'set_index',
    'set_type',
    'weight_kg',
    'reps',
    'distance_km',
    'duration_seconds',
    'rpe',
  ];

  const rows: string[] = [headers.join(',')];

  const esc = (v: string | number | undefined) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };

  for (const w of history) {
    const startMs = new Date(w.date).getTime();
    const endIso = isNaN(startMs)
      ? w.date
      : new Date(startMs + (w.durationMin || 45) * 60000).toISOString().slice(0, 16);

    for (const ex of w.exercises) {
      ex.sets.forEach((s, idx) => {
        rows.push(
          [
            esc(w.title),
            esc(w.date),
            esc(endIso),
            esc(''),
            esc(ex.name),
            esc(ex.supersetGroup ?? ''),
            esc(ex.notes ?? ''),
            idx,
            esc(s.type),
            s.w,
            s.r,
            '',
            '',
            s.rpe ?? '',
          ].join(',')
        );
      });
    }
  }

  return rows.join('\n');
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

/**
 * Imports Hevy CSV and merges with existing history without duplicate sessions.
 */
export function importHevyCSV(
  csvText: string,
  existingHistory: WorkoutSession[]
): { mergedHistory: WorkoutSession[]; addedCount: number; skippedCount: number } {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { mergedHistory: existingHistory, addedCount: 0, skippedCount: 0 };
  }

  const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  const iTitle = idx('title');
  const iStart = idx('start_time');
  const iEnd = idx('end_time');
  const iEx = idx('exercise_title');
  const iType = idx('set_type');
  const iWeight = idx('weight_kg');
  const iReps = idx('reps');

  if (iTitle === -1 || iStart === -1 || iEx === -1) {
    throw new Error('Ongeldig Hevy CSV-formaat: kolommen title, start_time en exercise_title zijn vereist.');
  }

  const grouped = new Map<string, WorkoutSession>();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const title = cols[iTitle] || 'Workout';
    const rawStart = cols[iStart] || '';
    const dateKey = normalizeDate(rawStart);
    const sessionKey = `${dateKey}|${title.toLowerCase()}`;

    let session = grouped.get(sessionKey);
    if (!session) {
      let durationMin = 45;
      if (iEnd !== -1 && cols[iEnd]) {
        const diff = (new Date(cols[iEnd]).getTime() - new Date(rawStart).getTime()) / 60000;
        if (!isNaN(diff) && diff > 0 && diff < 300) durationMin = Math.round(diff);
      }
      session = {
        id: `csv-${Date.now()}-${grouped.size}`,
        date: dateKey,
        title,
        durationMin,
        exercises: [],
      };
      grouped.set(sessionKey, session);
    }

    const exName = cols[iEx];
    if (!exName) continue;

    let ex = session.exercises.find((e) => e.name === exName);
    if (!ex) {
      ex = { id: `${session.id}-e-${session.exercises.length}`, name: exName, sets: [] };
      session.exercises.push(ex);
    }

    const rawType = (cols[iType] || 'normal').toLowerCase();
    const validTypes: SetType[] = ['warmup', 'normal', 'failure', 'drop', 'superset', 'myoreps', 'amrap'];
    const setType: SetType = validTypes.includes(rawType as SetType) ? (rawType as SetType) : 'normal';

    ex.sets.push({
      id: `${ex.id}-s-${ex.sets.length}`,
      type: setType,
      w: parseFloat(cols[iWeight] || '0') || 0,
      r: parseInt(cols[iReps] || '0', 10) || 0,
      completed: true,
    });
  }

  const existingKeys = new Set(
    existingHistory.map((w) => `${w.date.slice(0, 16)}|${w.title.toLowerCase()}`)
  );

  let addedCount = 0;
  let skippedCount = 0;
  const newSessions: WorkoutSession[] = [];

  for (const [key, sess] of grouped.entries()) {
    if (existingKeys.has(key)) {
      skippedCount++;
    } else {
      addedCount++;
      newSessions.push(sess);
    }
  }

  const mergedHistory = [...existingHistory, ...newSessions].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  return { mergedHistory, addedCount, skippedCount };
}

function normalizeDate(raw: string): string {
  // Handle ISO or Hevy "22 Oct 2026, 14:34"
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw)) return raw.slice(0, 16);
  const d = new Date(raw);
  if (!isNaN(d.getTime())) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return raw.slice(0, 16);
}
