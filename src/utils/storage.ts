import { AppState } from '../types';
import { buildInitialAppState } from '../data/seedData';

const DB_NAME = 'ApexLiftDB';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const STATE_KEY = 'app_state_v1';
const LS_CACHE_KEY = 'apexlift_fast_cache_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Synchronous <5ms boot from localStorage cache (or INITIAL_SEED_DATA on first launch)
 * so the app opens instantaneously with zero loading spinner.
 */
export function loadStateSync(): AppState {
  try {
    const raw = localStorage.getItem(LS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.seeded && Array.isArray(parsed.workoutHistory)) {
        const fallback = buildInitialAppState();
        const defaultNutrition = fallback.nutrition!;
        const currentNutrition = parsed.nutrition;
        return {
          ...fallback,
          ...parsed,
          customExerciseMuscles: parsed.customExerciseMuscles ?? {},
          nutrition: currentNutrition
            ? {
                ...defaultNutrition,
                ...currentNutrition,
                profile: currentNutrition.profile ?? defaultNutrition.profile,
                logs: currentNutrition.logs ?? defaultNutrition.logs,
                favorites:
                  currentNutrition.favorites && currentNutrition.favorites.length > 0
                    ? currentNutrition.favorites
                    : defaultNutrition.favorites ?? [],
              }
            : defaultNutrition,
        };
      }
    }
  } catch {
    // Fallback to seed
  }
  const seeded = buildInitialAppState();
  saveState(seeded);
  return seeded;
}

/**
 * Async hydrate from IndexedDB to ensure full durability even if localStorage is cleared.
 */
export async function loadStateFromIDB(): Promise<AppState | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        const result = (req.result as AppState) ?? null;
        if (result && result.seeded) {
          const fallback = buildInitialAppState();
          const defaultNutrition = fallback.nutrition!;
          const currentNutrition = result.nutrition;
          resolve({
            ...fallback,
            ...result,
            nutrition: currentNutrition
              ? {
                  ...defaultNutrition,
                  ...currentNutrition,
                  profile: currentNutrition.profile ?? defaultNutrition.profile,
                  logs: currentNutrition.logs ?? defaultNutrition.logs,
                  favorites:
                    currentNutrition.favorites && currentNutrition.favorites.length > 0
                      ? currentNutrition.favorites
                      : defaultNutrition.favorites ?? [],
                }
              : defaultNutrition,
          });
        } else {
          resolve(result);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(LS_CACHE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in localStorage; IndexedDB handles large datasets
  }
  openDB()
    .then((db) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
    })
    .catch(() => {
      // Offline / private mode fallback already saved to localStorage
    });
}

export function resetToSeedData(): AppState {
  const fresh = buildInitialAppState();
  saveState(fresh);
  return fresh;
}
