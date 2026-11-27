import {
  AppState,
  BodyMeasurement,
  ExerciseRecord,
  GymProfile,
  MuscleGroup,
  Routine,
  SetType,
  WorkoutSession,
} from '../types';

export const INITIAL_SEED_JSON = {
  importRange: { from: '2026-10-22', to: '2026-11-26' },
  routines: ['Arms', 'Chest back', 'Legs', 'Upper'],
  exerciseRecords: {
    'Behind the Back Curl (Cable)': {
      maxWeightKg: 11.3,
      maxRepsAtMaxWeight: 9,
      maxRepsOverall: 9,
      bestE1rmKg: 14.7,
      bestRepsByWeight: { '11.3': 9 },
      lastDate: '2026-11-23',
      lastSets: [
        { t: 'failure', w: 11.3, r: 7 },
        { t: 'normal', w: 11.3, r: 7 },
        { t: 'failure', w: 11.3, r: 7 },
        { t: 'normal', w: 11.3, r: 7 },
      ],
    },
    'Chest Fly (Machine)': {
      maxWeightKg: 100.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 9,
      bestE1rmKg: 123.3,
      bestRepsByWeight: { '86.0': 9, '93.0': 7, '100.0': 7 },
      lastDate: '2026-11-21',
      lastSets: [
        { t: 'failure', w: 93.0, r: 6 },
        { t: 'failure', w: 93.0, r: 7 },
      ],
    },
    'Chest Press (Machine)': {
      maxWeightKg: 59.0,
      maxRepsAtMaxWeight: 6,
      maxRepsOverall: 6,
      bestE1rmKg: 70.8,
      bestRepsByWeight: { '59.0': 6 },
      lastDate: '2026-10-23',
      lastSets: [
        { t: 'warmup', w: 39.0, r: 10 },
        { t: 'failure', w: 59.0, r: 5 },
        { t: 'failure', w: 59.0, r: 6 },
      ],
    },
    'Chest Supported T Bar Row': {
      maxWeightKg: 40.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 7,
      bestE1rmKg: 49.3,
      bestRepsByWeight: { '40.0': 7 },
      lastDate: '2026-11-02',
      lastSets: [
        { t: 'failure', w: 40.0, r: 7 },
        { t: 'failure', w: 40.0, r: 7 },
      ],
    },
    'Decline Bench Press (Machine)': {
      maxWeightKg: 55.0,
      maxRepsAtMaxWeight: 6,
      maxRepsOverall: 7,
      bestE1rmKg: 66.0,
      bestRepsByWeight: { '40.0': 6, '50.0': 7, '55.0': 6 },
      lastDate: '2026-10-27',
      lastSets: [
        { t: 'failure', w: 50.0, r: 7 },
        { t: 'failure', w: 55.0, r: 6 },
        { t: 'failure', w: 40.0, r: 6 },
      ],
    },
    'Hammer Curl (Cable)': {
      maxWeightKg: 22.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 7,
      bestE1rmKg: 27.1,
      bestRepsByWeight: { '22.0': 7 },
      lastDate: '2026-11-02',
      lastSets: [{ t: 'failure', w: 22.0, r: 7 }],
    },
    'Hip Adduction (Machine)': {
      maxWeightKg: 93.0,
      maxRepsAtMaxWeight: 6,
      maxRepsOverall: 9,
      bestE1rmKg: 111.8,
      bestRepsByWeight: { '86.0': 9, '93.0': 6 },
      lastDate: '2026-11-26',
      lastSets: [
        { t: 'warmup', w: 59.0, r: 10 },
        { t: 'failure', w: 93.0, r: 4 },
        { t: 'failure', w: 86.0, r: 6 },
      ],
    },
    'Incline Bench Press (Dumbbell)': {
      maxWeightKg: 28.0,
      maxRepsAtMaxWeight: 6,
      maxRepsOverall: 9,
      bestE1rmKg: 33.8,
      bestRepsByWeight: { '26.0': 9, '28.0': 6 },
      lastDate: '2026-11-21',
      lastSets: [
        { t: 'failure', w: 28.0, r: 6 },
        { t: 'failure', w: 28.0, r: 5 },
      ],
    },
    'Lat Pulldown (Cable)': {
      maxWeightKg: 79.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 7,
      bestE1rmKg: 97.4,
      bestRepsByWeight: { '73.0': 6, '79.0': 7 },
      lastDate: '2026-11-21',
      lastSets: [
        { t: 'warmup', w: 52.0, r: 12 },
        { t: 'failure', w: 79.0, r: 6 },
        { t: 'failure', w: 79.0, r: 6 },
      ],
    },
    'Leg Extension (Machine)': {
      maxWeightKg: 113.0,
      maxRepsAtMaxWeight: 6,
      maxRepsOverall: 8,
      bestE1rmKg: 135.6,
      bestRepsByWeight: { '100.0': 7, '107.0': 8, '113.0': 6 },
      lastDate: '2026-11-26',
      lastSets: [
        { t: 'warmup', w: 66.0, r: 9 },
        { t: 'failure', w: 107.0, r: 7 },
        { t: 'failure', w: 107.0, r: 6 },
      ],
    },
    'Leg Press (Machine)': {
      maxWeightKg: 200.0,
      maxRepsAtMaxWeight: 6,
      maxRepsOverall: 9,
      bestE1rmKg: 240.0,
      bestRepsByWeight: { '160.0': 9, '180.0': 7, '200.0': 6 },
      lastDate: '2026-11-26',
      lastSets: [
        { t: 'warmup', w: 120.0, r: 10 },
        { t: 'failure', w: 200.0, r: 6 },
        { t: 'failure', w: 200.0, r: 5 },
      ],
    },
    'Overhead Press (Smith Machine)': {
      maxWeightKg: 40.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 7,
      bestE1rmKg: 49.3,
      bestRepsByWeight: { '35.0': 7, '40.0': 7 },
      lastDate: '2026-11-23',
      lastSets: [
        { t: 'warmup', w: 30.0, r: 10 },
        { t: 'failure', w: 40.0, r: 6 },
        { t: 'failure', w: 40.0, r: 5 },
      ],
    },
    'Overhead Triceps Extension (Cable)': {
      maxWeightKg: 36.0,
      maxRepsAtMaxWeight: 6,
      maxRepsOverall: 6,
      bestE1rmKg: 43.2,
      bestRepsByWeight: { '33.8': 6, '36.0': 6 },
      lastDate: '2026-10-22',
      lastSets: [
        { t: 'failure', w: 36.0, r: 6 },
        { t: 'failure', w: 33.8, r: 6 },
      ],
    },
    'Preacher Curl (Dumbbell)': {
      maxWeightKg: 16.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 7,
      bestE1rmKg: 19.7,
      bestRepsByWeight: { '16.0': 7 },
      lastDate: '2026-11-02',
      lastSets: [
        { t: 'failure', w: 16.0, r: 7 },
        { t: 'failure', w: 16.0, r: 6 },
      ],
    },
    'Pull Up': {
      maxWeightKg: 0.0,
      maxRepsAtMaxWeight: 10,
      maxRepsOverall: 10,
      bestE1rmKg: 0.0,
      bestRepsByWeight: { '0': 10 },
      lastDate: '2026-11-08',
      lastSets: [{ t: 'normal', w: 0.0, r: 10 }],
    },
    'Reverse Curl (Cable)': {
      maxWeightKg: 20.3,
      maxRepsAtMaxWeight: 8,
      maxRepsOverall: 11,
      bestE1rmKg: 25.7,
      bestRepsByWeight: { '18.0': 11, '20.3': 8 },
      lastDate: '2026-10-30',
      lastSets: [
        { t: 'failure', w: 20.3, r: 8 },
        { t: 'failure', w: 20.3, r: 6 },
      ],
    },
    'Seated Leg Curl (Machine)': {
      maxWeightKg: 89.0,
      maxRepsAtMaxWeight: 5,
      maxRepsOverall: 7,
      bestE1rmKg: 103.8,
      bestRepsByWeight: { '79.0': 7, '89.0': 5 },
      lastDate: '2026-11-10',
      lastSets: [
        { t: 'failure', w: 79.0, r: 7 },
        { t: 'failure', w: 79.0, r: 7 },
      ],
    },
    'Seated Row (Machine)': {
      maxWeightKg: 86.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 9,
      bestE1rmKg: 106.1,
      bestRepsByWeight: { '73.0': 9, '79.0': 9, '86.0': 7 },
      lastDate: '2026-10-27',
      lastSets: [
        { t: 'failure', w: 79.0, r: 9 },
        { t: 'failure', w: 86.0, r: 7 },
      ],
    },
    'Single Arm Cable Row': {
      maxWeightKg: 34.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 7,
      bestE1rmKg: 41.9,
      bestRepsByWeight: { '31.0': 6, '34.0': 7 },
      lastDate: '2026-11-21',
      lastSets: [
        { t: 'failure', w: 34.0, r: 5 },
        { t: 'failure', w: 31.0, r: 6 },
      ],
    },
    'Single Arm Overhand Grip Bicep Curl': {
      maxWeightKg: 9.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 8,
      bestE1rmKg: 11.1,
      bestRepsByWeight: { '8.2': 8, '9.0': 7 },
      lastDate: '2026-11-23',
      lastSets: [
        { t: 'failure', w: 9.0, r: 7 },
        { t: 'failure', w: 8.2, r: 8 },
        { t: 'failure', w: 8.2, r: 8 },
      ],
    },
    'Single Arm Preacher': {
      maxWeightKg: 16.0,
      maxRepsAtMaxWeight: 8,
      maxRepsOverall: 8,
      bestE1rmKg: 20.3,
      bestRepsByWeight: { '14.0': 7, '16.0': 8 },
      lastDate: '2026-11-23',
      lastSets: [
        { t: 'failure', w: 16.0, r: 6 },
        { t: 'normal', w: 16.0, r: 5 },
        { t: 'failure', w: 16.0, r: 6 },
        { t: 'normal', w: 16.0, r: 4 },
      ],
    },
    'Single Arm Tricep Extension': {
      maxWeightKg: 9.1,
      maxRepsAtMaxWeight: 5,
      maxRepsOverall: 8,
      bestE1rmKg: 10.8,
      bestRepsByWeight: { '6.8': 8, '8.05': 6, '9.0': 6, '9.1': 5 },
      lastDate: '2026-11-23',
      lastSets: [
        { t: 'warmup', w: 6.8, r: 10 },
        { t: 'failure', w: 8.05, r: 6 },
      ],
    },
    'Single Arm Triceps Pushdown (Cable)': {
      maxWeightKg: 11.3,
      maxRepsAtMaxWeight: 5,
      maxRepsOverall: 10,
      bestE1rmKg: 13.2,
      bestRepsByWeight: { '9.0': 10, '9.1': 6, '11.3': 5 },
      lastDate: '2026-11-23',
      lastSets: [
        { t: 'warmup', w: 6.8, r: 12 },
        { t: 'failure', w: 9.0, r: 7 },
        { t: 'normal', w: 9.0, r: 8 },
        { t: 'failure', w: 9.0, r: 7 },
        { t: 'normal', w: 9.0, r: 6 },
      ],
    },
    'T Bar Row': {
      maxWeightKg: 50.0,
      maxRepsAtMaxWeight: 7,
      maxRepsOverall: 10,
      bestE1rmKg: 61.7,
      bestRepsByWeight: { '40.0': 10, '50.0': 7 },
      lastDate: '2026-11-08',
      lastSets: [
        { t: 'failure', w: 40.0, r: 10 },
        { t: 'failure', w: 50.0, r: 7 },
        { t: 'failure', w: 50.0, r: 6 },
      ],
    },
  } as Record<string, ExerciseRecord>,
  workoutHistory: [
    {
      date: '2026-10-22T14:34',
      title: 'Arms',
      durationMin: 46,
      exercises: [
        {
          name: 'Single Arm Preacher',
          sets: [
            { type: 'warmup', w: 10.0, r: 10 },
            { type: 'failure', w: 16.0, r: 7 },
            { type: 'normal', w: 16.0, r: 6 },
            { type: 'failure', w: 14.0, r: 7 },
            { type: 'normal', w: 14.0, r: 6 },
          ],
        },
        {
          name: 'Single Arm Triceps Pushdown (Cable)',
          sets: [
            { type: 'warmup', w: 6.8, r: 12 },
            { type: 'failure', w: 9.0, r: 7 },
            { type: 'normal', w: 9.0, r: 8 },
            { type: 'failure', w: 9.0, r: 7 },
            { type: 'normal', w: 9.0, r: 7 },
          ],
        },
        {
          name: 'Overhead Press (Smith Machine)',
          sets: [
            { type: 'warmup', w: 20.0, r: 8 },
            { type: 'failure', w: 35.0, r: 7 },
            { type: 'failure', w: 35.0, r: 6 },
          ],
        },
        {
          name: 'Behind the Back Curl (Cable)',
          sets: [
            { type: 'failure', w: 11.3, r: 7 },
            { type: 'normal', w: 11.3, r: 8 },
            { type: 'failure', w: 11.3, r: 6 },
            { type: 'normal', w: 11.3, r: 6 },
          ],
        },
        {
          name: 'Overhead Triceps Extension (Cable)',
          sets: [
            { type: 'failure', w: 36.0, r: 6 },
            { type: 'failure', w: 33.8, r: 6 },
          ],
        },
        {
          name: 'Reverse Curl (Cable)',
          sets: [
            { type: 'failure', w: 18.0, r: 11 },
            { type: 'failure', w: 20.3, r: 6 },
          ],
        },
      ],
    },
    {
      date: '2026-10-23T16:37',
      title: 'Chest back',
      durationMin: 46,
      exercises: [
        {
          name: 'Single Arm Cable Row',
          sets: [
            { type: 'warmup', w: 27.0, r: 10 },
            { type: 'failure', w: 34.0, r: 7 },
            { type: 'failure', w: 34.0, r: 6 },
          ],
        },
        {
          name: 'Lat Pulldown (Cable)',
          sets: [
            { type: 'warmup', w: 52.0, r: 12 },
            { type: 'failure', w: 79.0, r: 6 },
            { type: 'failure', w: 79.0, r: 6 },
          ],
        },
        {
          name: 'Chest Press (Machine)',
          sets: [
            { type: 'warmup', w: 39.0, r: 10 },
            { type: 'failure', w: 59.0, r: 5 },
            { type: 'failure', w: 59.0, r: 6 },
          ],
        },
        {
          name: 'Chest Fly (Machine)',
          sets: [
            { type: 'failure', w: 93.0, r: 6 },
            { type: 'failure', w: 93.0, r: 6 },
          ],
        },
        {
          name: 'Seated Row (Machine)',
          sets: [
            { type: 'warmup', w: 52.0, r: 10 },
            { type: 'failure', w: 79.0, r: 9 },
            { type: 'failure', w: 73.0, r: 9 },
          ],
        },
      ],
    },
    {
      date: '2026-10-27T20:13',
      title: 'Chest back',
      durationMin: 58,
      exercises: [
        {
          name: 'Single Arm Cable Row',
          sets: [
            { type: 'warmup', w: 27.0, r: 10 },
            { type: 'failure', w: 34.0, r: 7 },
            { type: 'failure', w: 34.0, r: 6 },
          ],
        },
        {
          name: 'Incline Bench Press (Dumbbell)',
          sets: [
            { type: 'failure', w: 26.0, r: 6 },
            { type: 'failure', w: 26.0, r: 7 },
            { type: 'failure', w: 26.0, r: 6 },
          ],
        },
        {
          name: 'Lat Pulldown (Cable)',
          sets: [
            { type: 'failure', w: 79.0, r: 7 },
            { type: 'failure', w: 79.0, r: 5 },
          ],
        },
        {
          name: 'Chest Fly (Machine)',
          sets: [
            { type: 'failure', w: 93.0, r: 7 },
            { type: 'failure', w: 93.0, r: 6 },
          ],
        },
        {
          name: 'Seated Row (Machine)',
          sets: [
            { type: 'failure', w: 79.0, r: 9 },
            { type: 'failure', w: 86.0, r: 7 },
          ],
        },
        {
          name: 'Decline Bench Press (Machine)',
          sets: [
            { type: 'failure', w: 50.0, r: 7 },
            { type: 'failure', w: 55.0, r: 6 },
            { type: 'failure', w: 40.0, r: 6 },
          ],
        },
      ],
    },
    {
      date: '2026-10-28T20:10',
      title: 'Legs',
      durationMin: 46,
      exercises: [
        {
          name: 'Seated Leg Curl (Machine)',
          sets: [
            { type: 'failure', w: 79.0, r: 7 },
            { type: 'failure', w: 89.0, r: 5 },
          ],
        },
        {
          name: 'Hip Adduction (Machine)',
          sets: [
            { type: 'warmup', w: 52.0, r: 10 },
            { type: 'failure', w: 86.0, r: 9 },
            { type: 'failure', w: 93.0, r: 6 },
          ],
        },
        {
          name: 'Leg Extension (Machine)',
          sets: [
            { type: 'failure', w: 100.0, r: 7 },
            { type: 'failure', w: 107.0, r: 6 },
          ],
        },
        {
          name: 'Leg Press (Machine)',
          sets: [
            { type: 'failure', w: 160.0, r: 7 },
            { type: 'failure', w: 160.0, r: 6 },
          ],
        },
      ],
    },
    {
      date: '2026-10-30T16:45',
      title: 'Arms',
      durationMin: 54,
      exercises: [
        {
          name: 'Single Arm Preacher',
          sets: [
            { type: 'failure', w: 16.0, r: 7 },
            { type: 'normal', w: 16.0, r: 6 },
            { type: 'failure', w: 16.0, r: 6 },
            { type: 'normal', w: 16.0, r: 5 },
          ],
        },
        {
          name: 'Single Arm Triceps Pushdown (Cable)',
          sets: [
            { type: 'warmup', w: 6.8, r: 12 },
            { type: 'failure', w: 9.0, r: 8 },
            { type: 'normal', w: 9.0, r: 10 },
            { type: 'failure', w: 9.0, r: 6 },
            { type: 'normal', w: 9.0, r: 7 },
          ],
        },
        {
          name: 'Overhead Press (Smith Machine)',
          sets: [
            { type: 'warmup', w: 30.0, r: 9 },
            { type: 'failure', w: 40.0, r: 5 },
            { type: 'failure', w: 40.0, r: 5 },
          ],
        },
        {
          name: 'Behind the Back Curl (Cable)',
          sets: [
            { type: 'failure', w: 11.3, r: 7 },
            { type: 'normal', w: 11.3, r: 8 },
            { type: 'failure', w: 11.3, r: 7 },
            { type: 'normal', w: 11.3, r: 5 },
          ],
        },
        {
          name: 'Reverse Curl (Cable)',
          sets: [
            { type: 'failure', w: 20.3, r: 8 },
            { type: 'failure', w: 20.3, r: 6 },
          ],
        },
      ],
    },
    {
      date: '2026-11-02T11:41',
      title: 'Upper',
      durationMin: 46,
      exercises: [
        {
          name: 'Incline Bench Press (Dumbbell)',
          sets: [
            { type: 'failure', w: 26.0, r: 7 },
            { type: 'failure', w: 26.0, r: 6 },
          ],
        },
        {
          name: 'Single Arm Triceps Pushdown (Cable)',
          sets: [
            { type: 'warmup', w: 6.8, r: 10 },
            { type: 'failure', w: 9.1, r: 5 },
            { type: 'failure', w: 9.1, r: 6 },
          ],
        },
        {
          name: 'Preacher Curl (Dumbbell)',
          sets: [
            { type: 'failure', w: 16.0, r: 7 },
            { type: 'failure', w: 16.0, r: 6 },
          ],
        },
        {
          name: 'Lat Pulldown (Cable)',
          sets: [
            { type: 'failure', w: 79.0, r: 5 },
            { type: 'failure', w: 73.0, r: 6 },
          ],
        },
        {
          name: 'Hammer Curl (Cable)',
          sets: [{ type: 'failure', w: 22.0, r: 7 }],
        },
        {
          name: 'Chest Supported T Bar Row',
          sets: [
            { type: 'failure', w: 40.0, r: 7 },
            { type: 'failure', w: 40.0, r: 7 },
          ],
        },
        {
          name: 'Single Arm Tricep Extension',
          sets: [
            { type: 'failure', w: 6.8, r: 8 },
            { type: 'failure', w: 9.1, r: 5 },
          ],
        },
      ],
    },
    {
      date: '2026-11-06T15:43',
      title: 'Legs',
      durationMin: 42,
      exercises: [
        {
          name: 'Hip Adduction (Machine)',
          sets: [
            { type: 'warmup', w: 59.0, r: 10 },
            { type: 'failure', w: 86.0, r: 6 },
            { type: 'failure', w: 86.0, r: 7 },
          ],
        },
        {
          name: 'Leg Extension (Machine)',
          sets: [
            { type: 'warmup', w: 73.0, r: 9 },
            { type: 'failure', w: 107.0, r: 7 },
            { type: 'failure', w: 107.0, r: 6 },
          ],
        },
        {
          name: 'Leg Press (Machine)',
          sets: [
            { type: 'warmup', w: 40.0, r: 10 },
            { type: 'failure', w: 160.0, r: 9 },
            { type: 'failure', w: 180.0, r: 7 },
          ],
        },
      ],
    },
    {
      date: '2026-11-07T13:16',
      title: 'Arms',
      durationMin: 53,
      exercises: [
        {
          name: 'Single Arm Preacher',
          sets: [
            { type: 'failure', w: 16.0, r: 7 },
            { type: 'normal', w: 16.0, r: 5 },
            { type: 'failure', w: 16.0, r: 5 },
            { type: 'normal', w: 16.0, r: 5 },
          ],
        },
        {
          name: 'Single Arm Triceps Pushdown (Cable)',
          sets: [
            { type: 'warmup', w: 6.8, r: 12 },
            { type: 'failure', w: 11.3, r: 5 },
            { type: 'failure', w: 9.0, r: 10 },
            { type: 'normal', w: 9.0, r: 10 },
          ],
        },
        {
          name: 'Overhead Press (Smith Machine)',
          sets: [
            { type: 'warmup', w: 30.0, r: 10 },
            { type: 'failure', w: 40.0, r: 5 },
            { type: 'failure', w: 40.0, r: 5 },
          ],
        },
        {
          name: 'Behind the Back Curl (Cable)',
          sets: [
            { type: 'failure', w: 11.3, r: 8 },
            { type: 'normal', w: 11.3, r: 7 },
            { type: 'failure', w: 11.3, r: 8 },
            { type: 'normal', w: 11.3, r: 7 },
          ],
        },
        {
          name: 'Single Arm Tricep Extension',
          sets: [
            { type: 'failure', w: 6.8, r: 8 },
            { type: 'failure', w: 6.8, r: 7 },
          ],
        },
      ],
    },
    {
      date: '2026-11-08T12:19',
      title: 'Chest back',
      durationMin: 70,
      exercises: [
        {
          name: 'Single Arm Cable Row',
          sets: [
            { type: 'failure', w: 34.0, r: 6 },
            { type: 'failure', w: 34.0, r: 6 },
          ],
        },
        {
          name: 'Incline Bench Press (Dumbbell)',
          sets: [
            { type: 'failure', w: 26.0, r: 6 },
            { type: 'failure', w: 26.0, r: 9 },
          ],
        },
        {
          name: 'Lat Pulldown (Cable)',
          sets: [
            { type: 'failure', w: 79.0, r: 7 },
            { type: 'failure', w: 79.0, r: 5 },
          ],
        },
        {
          name: 'Chest Fly (Machine)',
          sets: [
            { type: 'failure', w: 100.0, r: 7 },
            { type: 'failure', w: 86.0, r: 9 },
          ],
        },
        {
          name: 'Pull Up',
          sets: [{ type: 'normal', w: 0.0, r: 10 }],
        },
        {
          name: 'T Bar Row',
          sets: [
            { type: 'failure', w: 40.0, r: 10 },
            { type: 'failure', w: 50.0, r: 7 },
            { type: 'failure', w: 50.0, r: 6 },
          ],
        },
      ],
    },
    {
      date: '2026-11-10T13:52',
      title: 'Legs',
      durationMin: 33,
      exercises: [
        {
          name: 'Seated Leg Curl (Machine)',
          sets: [
            { type: 'failure', w: 79.0, r: 7 },
            { type: 'failure', w: 79.0, r: 7 },
          ],
        },
        {
          name: 'Hip Adduction (Machine)',
          sets: [
            { type: 'warmup', w: 59.0, r: 10 },
            { type: 'failure', w: 93.0, r: 5 },
            { type: 'failure', w: 93.0, r: 0 },
          ],
        },
        {
          name: 'Leg Extension (Machine)',
          sets: [
            { type: 'warmup', w: 66.0, r: 9 },
            { type: 'failure', w: 107.0, r: 8 },
            { type: 'failure', w: 113.0, r: 6 },
          ],
        },
        {
          name: 'Leg Press (Machine)',
          sets: [
            { type: 'warmup', w: 80.0, r: 10 },
            { type: 'failure', w: 200.0, r: 6 },
            { type: 'failure', w: 200.0, r: 6 },
          ],
        },
      ],
    },
    {
      date: '2026-11-16T10:41',
      title: 'Arms',
      durationMin: 45,
      exercises: [
        {
          name: 'Single Arm Preacher',
          sets: [
            { type: 'failure', w: 16.0, r: 8 },
            { type: 'normal', w: 16.0, r: 5 },
            { type: 'failure', w: 16.0, r: 7 },
            { type: 'normal', w: 16.0, r: 5 },
          ],
        },
        {
          name: 'Single Arm Triceps Pushdown (Cable)',
          sets: [
            { type: 'warmup', w: 6.8, r: 12 },
            { type: 'failure', w: 9.0, r: 9 },
            { type: 'normal', w: 9.0, r: 10 },
            { type: 'failure', w: 9.0, r: 9 },
            { type: 'normal', w: 9.0, r: 7 },
          ],
        },
        {
          name: 'Overhead Press (Smith Machine)',
          sets: [
            { type: 'warmup', w: 30.0, r: 10 },
            { type: 'failure', w: 40.0, r: 7 },
            { type: 'failure', w: 40.0, r: 6 },
          ],
        },
        {
          name: 'Behind the Back Curl (Cable)',
          sets: [
            { type: 'failure', w: 11.3, r: 9 },
            { type: 'normal', w: 11.3, r: 9 },
            { type: 'failure', w: 11.3, r: 8 },
            { type: 'normal', w: 11.3, r: 7 },
          ],
        },
        {
          name: 'Single Arm Tricep Extension',
          sets: [
            { type: 'warmup', w: 6.8, r: 10 },
            { type: 'failure', w: 9.0, r: 5 },
            { type: 'normal', w: 9.0, r: 6 },
          ],
        },
      ],
    },
    {
      date: '2026-11-21T21:04',
      title: 'Chest back',
      durationMin: 60,
      exercises: [
        {
          name: 'Single Arm Cable Row',
          sets: [
            { type: 'failure', w: 34.0, r: 5 },
            { type: 'failure', w: 31.0, r: 6 },
          ],
        },
        {
          name: 'Incline Bench Press (Dumbbell)',
          sets: [
            { type: 'failure', w: 28.0, r: 6 },
            { type: 'failure', w: 28.0, r: 5 },
          ],
        },
        {
          name: 'Lat Pulldown (Cable)',
          sets: [
            { type: 'warmup', w: 52.0, r: 12 },
            { type: 'failure', w: 79.0, r: 6 },
            { type: 'failure', w: 79.0, r: 6 },
          ],
        },
        {
          name: 'Chest Fly (Machine)',
          sets: [
            { type: 'failure', w: 93.0, r: 6 },
            { type: 'failure', w: 93.0, r: 7 },
          ],
        },
      ],
    },
    {
      date: '2026-11-23T16:34',
      title: 'Arms',
      durationMin: 76,
      exercises: [
        {
          name: 'Single Arm Preacher',
          sets: [
            { type: 'failure', w: 16.0, r: 6 },
            { type: 'normal', w: 16.0, r: 5 },
            { type: 'failure', w: 16.0, r: 6 },
            { type: 'normal', w: 16.0, r: 4 },
          ],
        },
        {
          name: 'Single Arm Triceps Pushdown (Cable)',
          sets: [
            { type: 'warmup', w: 6.8, r: 12 },
            { type: 'failure', w: 9.0, r: 7 },
            { type: 'normal', w: 9.0, r: 8 },
            { type: 'failure', w: 9.0, r: 7 },
            { type: 'normal', w: 9.0, r: 6 },
          ],
        },
        {
          name: 'Overhead Press (Smith Machine)',
          sets: [
            { type: 'warmup', w: 30.0, r: 10 },
            { type: 'failure', w: 40.0, r: 6 },
            { type: 'failure', w: 40.0, r: 5 },
          ],
        },
        {
          name: 'Behind the Back Curl (Cable)',
          sets: [
            { type: 'failure', w: 11.3, r: 7 },
            { type: 'normal', w: 11.3, r: 7 },
            { type: 'failure', w: 11.3, r: 7 },
            { type: 'normal', w: 11.3, r: 7 },
          ],
        },
        {
          name: 'Single Arm Tricep Extension',
          sets: [
            { type: 'warmup', w: 6.8, r: 10 },
            { type: 'failure', w: 8.05, r: 6 },
          ],
        },
        {
          name: 'Single Arm Overhand Grip Bicep Curl',
          sets: [
            { type: 'failure', w: 9.0, r: 7 },
            { type: 'failure', w: 8.2, r: 8 },
            { type: 'failure', w: 8.2, r: 8 },
          ],
        },
      ],
    },
    {
      date: '2026-11-26T12:37',
      title: 'Legs',
      durationMin: 30,
      exercises: [
        {
          name: 'Hip Adduction (Machine)',
          sets: [
            { type: 'warmup', w: 59.0, r: 10 },
            { type: 'failure', w: 93.0, r: 4 },
            { type: 'failure', w: 86.0, r: 6 },
          ],
        },
        {
          name: 'Leg Extension (Machine)',
          sets: [
            { type: 'warmup', w: 66.0, r: 9 },
            { type: 'failure', w: 107.0, r: 7 },
            { type: 'failure', w: 107.0, r: 6 },
          ],
        },
        {
          name: 'Leg Press (Machine)',
          sets: [
            { type: 'warmup', w: 120.0, r: 10 },
            { type: 'failure', w: 200.0, r: 6 },
            { type: 'failure', w: 200.0, r: 5 },
          ],
        },
      ],
    },
  ],
};

export const EXERCISE_MUSCLE_MAP: Record<string, MuscleGroup> = {
  'Behind the Back Curl (Cable)': 'Biceps',
  'Chest Fly (Machine)': 'Borst',
  'Chest Press (Machine)': 'Borst',
  'Chest Supported T Bar Row': 'Rug',
  'Decline Bench Press (Machine)': 'Borst',
  'Hammer Curl (Cable)': 'Biceps',
  'Hip Adduction (Machine)': 'Adductoren',
  'Incline Bench Press (Dumbbell)': 'Borst',
  'Lat Pulldown (Cable)': 'Rug',
  'Leg Extension (Machine)': 'Quads',
  'Leg Press (Machine)': 'Quads',
  'Overhead Press (Smith Machine)': 'Schouders',
  'Overhead Triceps Extension (Cable)': 'Triceps',
  'Preacher Curl (Dumbbell)': 'Biceps',
  'Pull Up': 'Rug',
  'Reverse Curl (Cable)': 'Onderarmen',
  'Seated Leg Curl (Machine)': 'Hamstrings',
  'Seated Row (Machine)': 'Rug',
  'Single Arm Cable Row': 'Rug',
  'Single Arm Overhand Grip Bicep Curl': 'Onderarmen',
  'Single Arm Preacher': 'Biceps',
  'Single Arm Tricep Extension': 'Triceps',
  'Single Arm Triceps Pushdown (Cable)': 'Triceps',
  'T Bar Row': 'Rug',
};

export const ALL_MUSCLE_GROUPS: MuscleGroup[] = [
  'Borst',
  'Rug',
  'Schouders',
  'Biceps',
  'Triceps',
  'Onderarmen',
  'Quads',
  'Hamstrings',
  'Adductoren',
];

export function getMuscleGroup(
  exerciseName: string,
  customMap?: Record<string, MuscleGroup>
): MuscleGroup {
  if (customMap && customMap[exerciseName]) return customMap[exerciseName];
  if (EXERCISE_MUSCLE_MAP[exerciseName]) return EXERCISE_MUSCLE_MAP[exerciseName];
  const n = exerciseName.toLowerCase();
  if (n.includes('bench') || n.includes('chest') || n.includes('fly') || n.includes('push up') || n.includes('pec') || n.includes('dip')) return 'Borst';
  if (n.includes('row') || n.includes('pulldown') || n.includes('pull up') || n.includes('chin up') || n.includes('lat') || n.includes('deadlift')) return 'Rug';
  if (n.includes('overhead press') || n.includes('lateral') || n.includes('shoulder') || n.includes('delt') || n.includes('raise')) return 'Schouders';
  if (n.includes('tricep') || n.includes('pushdown') || n.includes('skull')) return 'Triceps';
  if (n.includes('reverse curl') || n.includes('overhand') || n.includes('wrist') || n.includes('forearm')) return 'Onderarmen';
  if (n.includes('curl') || n.includes('preacher') || n.includes('bicep')) return 'Biceps';
  if (n.includes('leg curl') || n.includes('rdl') || n.includes('hamstring') || n.includes('nordic')) return 'Hamstrings';
  if (n.includes('adduct') || n.includes('copenhagen')) return 'Adductoren';
  return 'Quads';
}

export const VOLUME_LANDMARKS: Record<MuscleGroup, { mev: number; mav: number; mrv: number }> = {
  Borst: { mev: 6, mav: 14, mrv: 20 },
  Rug: { mev: 8, mav: 16, mrv: 22 },
  Schouders: { mev: 6, mav: 14, mrv: 20 },
  Biceps: { mev: 6, mav: 14, mrv: 20 },
  Triceps: { mev: 4, mav: 12, mrv: 18 },
  Onderarmen: { mev: 4, mav: 10, mrv: 16 },
  Quads: { mev: 6, mav: 14, mrv: 20 },
  Hamstrings: { mev: 4, mav: 10, mrv: 16 },
  Adductoren: { mev: 2, mav: 8, mrv: 12 },
};

export const GYM_PROFILES: GymProfile[] = [
  {
    id: 'hoofdgym',
    name: 'Hoofdgym',
    subtitle: 'Volledige uitrusting (Machines, Kabels, Vrije gewichten)',
    availableEquipment: ['machine', 'cable', 'dumbbell', 'barbell', 'smith', 'bodyweight'],
  },
  {
    id: 'home_gym',
    name: 'Home Gym',
    subtitle: 'Dumbbells, Barbell, Bankje & Pull-up bar',
    availableEquipment: ['dumbbell', 'barbell', 'bodyweight'],
  },
  {
    id: 'vakantie',
    name: 'Vakantie / Hotel',
    subtitle: 'Dumbbells & Bodyweight only',
    availableEquipment: ['dumbbell', 'bodyweight'],
  },
];

// Biomechanical swap equivalents for Gym Profiles & Mid-Set Smart Swap
export const EXERCISE_SWAPS: Record<string, { home_gym: string; vakantie: string; alts: string[] }> = {
  'Leg Press (Machine)': {
    home_gym: 'Bulgarian Split Squat (Dumbbell)',
    vakantie: 'Bulgarian Split Squat (Dumbbell)',
    alts: ['Hack Squat (Machine)', 'Barbell Back Squat', 'Bulgarian Split Squat (Dumbbell)'],
  },
  'Leg Extension (Machine)': {
    home_gym: 'Sissy Squat (Bodyweight)',
    vakantie: 'Reverse Nordic Curl (Bodyweight)',
    alts: ['Bulgarian Split Squat (Dumbbell)', 'Sissy Squat (Bodyweight)', 'Goblet Squat (Dumbbell)'],
  },
  'Hip Adduction (Machine)': {
    home_gym: 'Copenhagen Plank (Bodyweight)',
    vakantie: 'Copenhagen Plank (Bodyweight)',
    alts: ['Copenhagen Plank (Bodyweight)', 'Sumo Squat (Dumbbell)'],
  },
  'Seated Leg Curl (Machine)': {
    home_gym: 'Romanian Deadlift (Dumbbell)',
    vakantie: 'Single Leg Glute Bridge (Bodyweight)',
    alts: ['Lying Leg Curl (Machine)', 'Romanian Deadlift (Dumbbell)'],
  },
  'Lat Pulldown (Cable)': {
    home_gym: 'Pull Up',
    vakantie: 'Pull Up',
    alts: ['Pull Up', 'Chin Up', 'Single Arm Lat Pulldown (Cable)'],
  },
  'Single Arm Cable Row': {
    home_gym: 'Single Arm Dumbbell Row',
    vakantie: 'Single Arm Dumbbell Row',
    alts: ['Seated Row (Machine)', 'Single Arm Dumbbell Row', 'Chest Supported T Bar Row'],
  },
  'Chest Fly (Machine)': {
    home_gym: 'Incline Dumbbell Fly',
    vakantie: 'Deficit Push Up (Bodyweight)',
    alts: ['Cable Fly (High-to-Low)', 'Incline Dumbbell Fly', 'Chest Press (Machine)'],
  },
  'Overhead Press (Smith Machine)': {
    home_gym: 'Seated Dumbbell Shoulder Press',
    vakantie: 'Pike Push Up (Bodyweight)',
    alts: ['Seated Dumbbell Shoulder Press', 'Barbell Overhead Press', 'Machine Shoulder Press'],
  },
  'Single Arm Triceps Pushdown (Cable)': {
    home_gym: 'Overhead Dumbbell Triceps Extension',
    vakantie: 'Diamond Push Up (Bodyweight)',
    alts: ['Overhead Triceps Extension (Cable)', 'Skull Crusher (EZ-Bar)', 'Single Arm Tricep Extension'],
  },
  'Behind the Back Curl (Cable)': {
    home_gym: 'Incline Dumbbell Curl',
    vakantie: 'Incline Dumbbell Curl',
    alts: ['Incline Dumbbell Curl', 'Single Arm Preacher', 'Preacher Curl (Dumbbell)'],
  },
  'Single Arm Preacher': {
    home_gym: 'Preacher Curl (Dumbbell)',
    vakantie: 'Concentration Curl (Dumbbell)',
    alts: ['Preacher Curl (Dumbbell)', 'EZ-Bar Preacher Curl', 'Behind the Back Curl (Cable)'],
  },
  'Single Arm Tricep Extension': {
    home_gym: 'Single Arm Dumbbell Overhead Extension',
    vakantie: 'Bench Dip (Bodyweight)',
    alts: ['Single Arm Triceps Pushdown (Cable)', 'Overhead Triceps Extension (Cable)'],
  },
  'Single Arm Overhand Grip Bicep Curl': {
    home_gym: 'Reverse Curl (Dumbbell)',
    vakantie: 'Hammer Curl (Dumbbell)',
    alts: ['Reverse Curl (Cable)', 'Hammer Curl (Cable)'],
  },
  'Incline Bench Press (Dumbbell)': {
    home_gym: 'Incline Bench Press (Dumbbell)',
    vakantie: 'Feet-Elevated Push Up (Bodyweight)',
    alts: ['Incline Bench Press (Smith Machine)', 'Chest Press (Machine)', 'Decline Bench Press (Machine)'],
  },
};

export interface ProgramTemplate {
  id: string;
  name: string;
  authorStyle: string;
  daysPerWeek: number;
  level: string;
  description: string;
  routines: Omit<Routine, 'id'>[];
}

export const PROGRAM_TEMPLATES: ProgramTemplate[] = [
  {
    id: 'tpl-ppl',
    name: 'Hypertrophy PPL (6-daags)',
    authorStyle: 'RP Hypertrophy / Jeff Nippard stijl',
    daysPerWeek: 6,
    level: 'Gemiddeld – Gevorderd',
    description: 'Hoogfrequent Push / Pull / Legs schema met focus op mechanische spanning en gecontroleerde RIR.',
    routines: [
      {
        title: 'PPL — Push',
        description: 'Borst, voorste/zijdelingse schouders & triceps',
        exercises: [
          { name: 'Incline Bench Press (Dumbbell)', sets: [{ type: 'warmup', w: 18, r: 10 }, { type: 'normal', w: 28, r: 8 }, { type: 'failure', w: 28, r: 7 }] },
          { name: 'Chest Fly (Machine)', sets: [{ type: 'normal', w: 93, r: 10 }, { type: 'failure', w: 93, r: 8 }] },
          { name: 'Overhead Press (Smith Machine)', sets: [{ type: 'normal', w: 40, r: 8 }, { type: 'failure', w: 40, r: 7 }] },
          { name: 'Single Arm Triceps Pushdown (Cable)', sets: [{ type: 'normal', w: 9, r: 10 }, { type: 'failure', w: 9, r: 10 }] },
        ],
      },
      {
        title: 'PPL — Pull',
        description: 'Rugbreedte, rugdikte & biceps',
        exercises: [
          { name: 'Lat Pulldown (Cable)', sets: [{ type: 'warmup', w: 52, r: 12 }, { type: 'normal', w: 79, r: 8 }, { type: 'failure', w: 79, r: 7 }] },
          { name: 'Single Arm Cable Row', sets: [{ type: 'normal', w: 34, r: 8 }, { type: 'failure', w: 34, r: 7 }] },
          { name: 'T Bar Row', sets: [{ type: 'normal', w: 50, r: 8 }, { type: 'failure', w: 50, r: 7 }] },
          { name: 'Behind the Back Curl (Cable)', sets: [{ type: 'normal', w: 11.3, r: 9 }, { type: 'failure', w: 11.3, r: 8 }] },
        ],
      },
      {
        title: 'PPL — Legs',
        description: 'Quads, hamstrings & adductoren',
        exercises: [
          { name: 'Leg Press (Machine)', sets: [{ type: 'warmup', w: 120, r: 10 }, { type: 'normal', w: 200, r: 8 }, { type: 'failure', w: 200, r: 6 }] },
          { name: 'Seated Leg Curl (Machine)', sets: [{ type: 'normal', w: 79, r: 10 }, { type: 'failure', w: 89, r: 6 }] },
          { name: 'Leg Extension (Machine)', sets: [{ type: 'normal', w: 107, r: 9 }, { type: 'failure', w: 113, r: 7 }] },
          { name: 'Hip Adduction (Machine)', sets: [{ type: 'normal', w: 86, r: 10 }, { type: 'failure', w: 93, r: 7 }] },
        ],
      },
    ],
  },
  {
    id: 'tpl-ul',
    name: 'Upper / Lower (4-daags)',
    authorStyle: 'Boostcamp / Eric Helms stijl',
    daysPerWeek: 4,
    level: 'Alle niveaus',
    description: 'Optimale balans tussen herstel en frequentie (2x per spiergroep per week).',
    routines: [
      {
        title: 'Upper A (Kracht & Hypertrofie)',
        exercises: [
          { name: 'Incline Bench Press (Dumbbell)', sets: [{ type: 'normal', w: 28, r: 6 }, { type: 'normal', w: 28, r: 6 }, { type: 'failure', w: 28, r: 6 }] },
          { name: 'Lat Pulldown (Cable)', sets: [{ type: 'normal', w: 79, r: 7 }, { type: 'failure', w: 79, r: 7 }] },
          { name: 'Seated Row (Machine)', sets: [{ type: 'normal', w: 86, r: 8 }, { type: 'failure', w: 86, r: 7 }] },
          { name: 'Single Arm Preacher', sets: [{ type: 'normal', w: 16, r: 8 }, { type: 'failure', w: 16, r: 7 }] },
        ],
      },
      {
        title: 'Lower A (Quad Focus)',
        exercises: [
          { name: 'Leg Press (Machine)', sets: [{ type: 'warmup', w: 120, r: 10 }, { type: 'normal', w: 200, r: 6 }, { type: 'failure', w: 200, r: 6 }] },
          { name: 'Seated Leg Curl (Machine)', sets: [{ type: 'normal', w: 79, r: 8 }, { type: 'failure', w: 79, r: 8 }] },
          { name: 'Leg Extension (Machine)', sets: [{ type: 'normal', w: 107, r: 8 }, { type: 'failure', w: 107, r: 8 }] },
        ],
      },
    ],
  },
  {
    id: 'tpl-powerbuilding',
    name: 'Apex Powerbuilding (5-daags)',
    authorStyle: 'JuggernautAI / MacroFactor stijl',
    daysPerWeek: 5,
    level: 'Gevorderd',
    description: 'Combineert zware compound top-sets (RPE 8) met gerichte isolatie-hypertrofie.',
    routines: [
      {
        title: 'Powerbuilding — Upper Heavy',
        exercises: [
          { name: 'Incline Bench Press (Dumbbell)', sets: [{ type: 'normal', w: 28, r: 5 }, { type: 'normal', w: 28, r: 5 }, { type: 'amrap', w: 26, r: 8 }] },
          { name: 'T Bar Row', sets: [{ type: 'normal', w: 50, r: 6 }, { type: 'normal', w: 50, r: 6 }, { type: 'failure', w: 50, r: 6 }] },
          { name: 'Overhead Press (Smith Machine)', sets: [{ type: 'normal', w: 40, r: 6 }, { type: 'failure', w: 40, r: 6 }] },
        ],
      },
    ],
  },
  {
    id: 'tpl-gzclp',
    name: 'GZCLP Linear Progression',
    authorStyle: 'Liftosaur / Cody Lefever stijl',
    daysPerWeek: 4,
    level: 'Beginner – Gemiddeld',
    description: 'Tier 1 (5x3+), Tier 2 (3x10) en Tier 3 (3x15+) met automatische lineaire progressie.',
    routines: [
      {
        title: 'GZCLP — Dag 1',
        exercises: [
          { name: 'Leg Press (Machine)', sets: [{ type: 'normal', w: 200, r: 5 }, { type: 'normal', w: 200, r: 5 }, { type: 'amrap', w: 200, r: 6 }] },
          { name: 'Overhead Press (Smith Machine)', sets: [{ type: 'normal', w: 35, r: 10 }, { type: 'normal', w: 35, r: 10 }, { type: 'normal', w: 35, r: 10 }] },
          { name: 'Lat Pulldown (Cable)', sets: [{ type: 'normal', w: 73, r: 12 }, { type: 'normal', w: 73, r: 12 }, { type: 'amrap', w: 73, r: 12 }] },
        ],
      },
    ],
  },
  {
    id: 'tpl-531',
    name: '5/3/1 Boring But Big',
    authorStyle: 'Jim Wendler stijl',
    daysPerWeek: 4,
    level: 'Gemiddeld – Gevorderd',
    description: 'Golven van 5s, 3s en 5/3/1+ top-sets gevolgd door 5x10 volume-werk.',
    routines: [
      {
        title: '5/3/1 — Press & Arms',
        exercises: [
          { name: 'Overhead Press (Smith Machine)', sets: [{ type: 'normal', w: 35, r: 5 }, { type: 'normal', w: 37.5, r: 3 }, { type: 'amrap', w: 40, r: 5 }] },
          { name: 'Pull Up', sets: [{ type: 'normal', w: 0, r: 10 }, { type: 'normal', w: 0, r: 10 }, { type: 'normal', w: 0, r: 10 }] },
        ],
      },
    ],
  },
];

export function buildInitialAppState(): AppState {
  const workoutHistory: WorkoutSession[] = INITIAL_SEED_JSON.workoutHistory.map((w, idx) => ({
    id: `seed-w-${idx + 1}`,
    date: w.date,
    title: w.title,
    durationMin: w.durationMin,
    exercises: w.exercises.map((ex, eIdx) => ({
      id: `seed-w-${idx + 1}-e-${eIdx + 1}`,
      name: ex.name,
      sets: ex.sets.map((s, sIdx) => ({
        id: `seed-w-${idx + 1}-e-${eIdx + 1}-s-${sIdx + 1}`,
        type: s.type as SetType,
        w: s.w,
        r: s.r,
        completed: true,
      })),
    })),
  }));

  // Build the 4 quick-start routines pre-filled from the most recent session of each split
  const routines: Routine[] = INITIAL_SEED_JSON.routines.map((title) => {
    const matching = workoutHistory
      .filter((w) => w.title.toLowerCase() === title.toLowerCase())
      .sort((a, b) => b.date.localeCompare(a.date));
    const latest = matching[0];
    return {
      id: `routine-${title.toLowerCase().replace(/\s+/g, '-')}`,
      title,
      lastPerformed: latest?.date,
      description: latest
        ? `${latest.exercises.length} oefeningen · Laatste sessie ${latest.date.slice(0, 10)}`
        : 'Eigen split',
      exercises: latest
        ? latest.exercises.map((ex) => ({
            name: ex.name,
            sets: ex.sets.map((s) => ({ type: s.type, w: s.w, r: s.r })),
          }))
        : [],
    };
  });

  const initialMeasurements: BodyMeasurement[] = [
    { id: 'm-1', date: '2026-10-22', weightKg: 82.4, bodyFatPct: 14.8, armCm: 38.2, chestCm: 104.0, waistCm: 82.0 },
    { id: 'm-2', date: '2026-11-05', weightKg: 83.0, bodyFatPct: 14.6, armCm: 38.5, chestCm: 104.6, waistCm: 81.8 },
    { id: 'm-3', date: '2026-11-26', weightKg: 83.5, bodyFatPct: 14.5, armCm: 38.8, chestCm: 105.2, waistCm: 81.5 },
  ];

  return {
    version: 1,
    seeded: true,
    routines,
    exerciseRecords: JSON.parse(JSON.stringify(INITIAL_SEED_JSON.exerciseRecords)),
    workoutHistory,
    activeWorkout: null,
    progressionRules: {
      'Incline Bench Press (Dumbbell)': {
        mode: 'custom',
        targetRepMin: 6,
        targetRepMax: 8,
        incrementKg: 2,
        customConditionReps: 8,
        customConditionWeight: 28,
        customNextWeight: 30,
      },
      'Leg Press (Machine)': {
        mode: 'double',
        targetRepMin: 6,
        targetRepMax: 8,
        incrementKg: 5,
      },
    },
    measurements: initialMeasurements,
    customExerciseMuscles: {},
    nutrition: {
      profile: {
        goal: 'lean_bulk',
        heightCm: 180,
        age: 26,
        activityMultiplier: 1.55,
        proteinPerKg: 2.0,
        fatPct: 0.25,
      },
      targetRange: {
        minProteinG: 160,
        minCalories: 2700,
      },
      favorites: [
        {
          id: 'fav-1',
          name: 'Havermout met Whey & Banaan',
          calories: 560,
          proteinG: 42,
          carbsG: 72,
          fatG: 11,
          basePortion: 1,
          portionUnit: 'portie',
          mealType: 'Ontbijt',
        },
        {
          id: 'fav-2',
          name: 'Kipfilet (200g), Basmatirijst (100g) & Broccoli',
          calories: 680,
          proteinG: 56,
          carbsG: 82,
          fatG: 12,
          basePortion: 1,
          portionUnit: 'portie',
          mealType: 'Diner',
        },
        {
          id: 'fav-3',
          name: 'Magere Kwark (500g) met Blauwe Bessen',
          calories: 340,
          proteinG: 45,
          carbsG: 34,
          fatG: 2,
          basePortion: 1,
          portionUnit: 'portie',
          mealType: 'Snack / Shake',
        },
      ],
      logs: [
        {
          id: 'food-seed-1',
          date: '2026-11-26',
          name: 'Havermout met Whey & Banaan',
          calories: 560,
          proteinG: 42,
          carbsG: 72,
          fatG: 11,
          time: '08:30',
          mealType: 'Ontbijt',
        },
        {
          id: 'food-seed-2',
          date: '2026-11-26',
          name: 'Kipfilet, Basmatirijst & Broccoli',
          calories: 740,
          proteinG: 62,
          carbsG: 86,
          fatG: 14,
          time: '13:45',
          mealType: 'Lunch',
        },
      ],
    },
    settings: {
      soundEnabled: true,
      hapticsEnabled: true,
      defaultRestSec: 120,
      barbellWeightKg: 20,
      activeGymProfile: 'hoofdgym',
      showReadinessBeforeStart: true,
    },
  };
}
