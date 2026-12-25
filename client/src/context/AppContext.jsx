import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getAllActive,
  getMeta,
  getSyncQueue,
  putOne,
  queueChange,
  setMeta
} from '../lib/db';
import { performSync } from '../lib/sync';
import { computeTotals, generateId } from '../lib/units';

const AppContext = createContext(null);

const DEFAULT_SETTINGS = {
  unit: 'kg',
  defaultRestSeconds: 90,
  weeklyGoal: 4
};

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [exercises, setExercises] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [activeWorkout, setActiveWorkoutState] = useState(null);
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncState, setSyncState] = useState({ status: 'idle', pendingCount: 0, lastSyncAt: 0 });

  const reloadFromLocal = useCallback(async (includeDraft = false) => {
    const [exs, rts, wks, savedSettings, queue, lastSync] = await Promise.all([
      getAllActive('exercises'),
      getAllActive('routines'),
      getAllActive('workouts'),
      getMeta('settings', DEFAULT_SETTINGS),
      getSyncQueue(),
      getMeta('lastSyncAt', 0)
    ]);

    exs.sort((a, b) => (b.isCustom ? 1 : 0) - (a.isCustom ? 1 : 0) || a.name.localeCompare(b.name));
    rts.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    wks.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));

    setExercises(exs);
    setRoutines(rts);
    setWorkouts(wks);
    if (includeDraft) {
      const draft = await getMeta('activeWorkout', null);
      setActiveWorkoutState(draft);
    }
    setSettingsState({ ...DEFAULT_SETTINGS, ...(savedSettings || {}) });
    setSyncState((prev) => ({
      ...prev,
      pendingCount: queue.length,
      lastSyncAt: lastSync || 0
    }));
  }, []);

  const syncNow = useCallback(async () => {
    setSyncState((prev) => ({ ...prev, status: 'syncing' }));
    const res = await performSync();
    await reloadFromLocal();
    if (res.ok) {
      setSyncState((prev) => ({ ...prev, status: 'synced', lastSyncAt: res.serverTime || Date.now() }));
    } else {
      setSyncState((prev) => ({ ...prev, status: 'offline' }));
    }
    return res;
  }, [reloadFromLocal]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await reloadFromLocal(true);
      if (mounted) setReady(true);
      await syncNow();
    })();

    const onOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const onOffline = () => {
      setIsOnline(false);
      setSyncState((prev) => ({ ...prev, status: 'offline' }));
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      mounted = false;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [reloadFromLocal, syncNow]);

  const setActiveWorkout = useCallback((updater) => {
    setActiveWorkoutState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setMeta('activeWorkout', next);
      return next;
    });
  }, []);

  const startWorkout = useCallback(
    (routine = null) => {
      const now = Date.now();
      const draft = {
        id: generateId(),
        name: routine ? routine.name : 'Empty Workout',
        routineId: routine ? routine.id : null,
        startedAt: now,
        notes: routine?.notes || '',
        exercises: routine
          ? (routine.exercises || []).map((ex) => ({
              uid: generateId(),
              exerciseId: ex.exerciseId,
              exerciseName: ex.exerciseName,
              primaryMuscle: ex.primaryMuscle || 'other',
              restSeconds: ex.restSeconds || settings.defaultRestSeconds || 90,
              notes: ex.notes || '',
              sets: (ex.sets?.length ? ex.sets : [{ type: 'normal', weight: 0, reps: 10 }]).map((s) => ({
                id: generateId(),
                type: s.type || 'normal',
                weight: s.weight ?? '',
                reps: s.reps ?? '',
                completed: false
              }))
            }))
          : []
      };
      setActiveWorkout(draft);
      return draft;
    },
    [setActiveWorkout, settings.defaultRestSeconds]
  );

  const finishActiveWorkout = useCallback(
    async (overrideName, overrideNotes) => {
      if (!activeWorkout) return null;
      const now = Date.now();
      const durationSeconds = Math.max(1, Math.round((now - activeWorkout.startedAt) / 1000));
      const { totalVolume, totalSets } = computeTotals(activeWorkout.exercises);
      const record = {
        id: activeWorkout.id,
        name: (overrideName ?? activeWorkout.name) || 'Workout',
        routineId: activeWorkout.routineId || null,
        startedAt: activeWorkout.startedAt,
        completedAt: now,
        durationSeconds,
        notes: overrideNotes ?? activeWorkout.notes ?? '',
        exercises: activeWorkout.exercises,
        totalVolume,
        totalSets,
        deleted: false,
        updatedAt: now
      };
      await putOne('workouts', record);
      await queueChange('workouts', record);
      await setActiveWorkout(null);
      await reloadFromLocal();
      syncNow();
      return record;
    },
    [activeWorkout, reloadFromLocal, setActiveWorkout, syncNow]
  );

  const discardActiveWorkout = useCallback(async () => {
    setActiveWorkoutState(null);
    await setMeta('activeWorkout', null);
  }, []);

  const saveRoutine = useCallback(
    async (routine) => {
      const now = Date.now();
      const record = {
        id: routine.id || generateId(),
        name: routine.name.trim() || 'Untitled Routine',
        notes: routine.notes || '',
        exercises: routine.exercises || [],
        deleted: false,
        createdAt: routine.createdAt || now,
        updatedAt: now
      };
      await putOne('routines', record);
      await queueChange('routines', record);
      await reloadFromLocal();
      syncNow();
      return record;
    },
    [reloadFromLocal, syncNow]
  );

  const deleteRoutine = useCallback(
    async (routine) => {
      const record = { ...routine, deleted: true, updatedAt: Date.now() };
      await putOne('routines', record);
      await queueChange('routines', record);
      await reloadFromLocal();
      syncNow();
    },
    [reloadFromLocal, syncNow]
  );

  const deleteWorkout = useCallback(
    async (workout) => {
      const record = { ...workout, deleted: true, updatedAt: Date.now() };
      await putOne('workouts', record);
      await queueChange('workouts', record);
      await reloadFromLocal();
      syncNow();
    },
    [reloadFromLocal, syncNow]
  );

  const saveCustomExercise = useCallback(
    async (data) => {
      const now = Date.now();
      const record = {
        id: data.id || `custom-${generateId()}`,
        name: data.name.trim(),
        category: data.category || 'strength',
        equipment: data.equipment || 'other',
        level: data.level || 'intermediate',
        mechanic: data.mechanic || '',
        force: data.force || '',
        primaryMuscles: data.primaryMuscles?.length ? data.primaryMuscles : ['other'],
        secondaryMuscles: data.secondaryMuscles || [],
        instructions: data.instructions || [],
        isCustom: true,
        deleted: false,
        updatedAt: now
      };
      await putOne('exercises', record);
      await queueChange('exercises', record);
      await reloadFromLocal();
      syncNow();
      return record;
    },
    [reloadFromLocal, syncNow]
  );

  const updateSettings = useCallback(
    async (patch) => {
      const next = { ...settings, ...patch };
      setSettingsState(next);
      await setMeta('settings', next);
      await setMeta('pendingSettings', next);
      syncNow();
    },
    [settings, syncNow]
  );

  // Map exerciseId -> last completed sets array from most recent workout
  const previousPerformance = useMemo(() => {
    const map = new Map();
    for (const w of workouts) {
      for (const ex of w.exercises || []) {
        if (!map.has(ex.exerciseId)) {
          const completed = (ex.sets || []).filter((s) => s.completed);
          if (completed.length > 0) {
            map.set(ex.exerciseId, completed);
          }
        }
      }
    }
    return map;
  }, [workouts]);

  const exerciseMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const value = {
    ready,
    exercises,
    exerciseMap,
    routines,
    workouts,
    activeWorkout,
    setActiveWorkout,
    startWorkout,
    finishActiveWorkout,
    discardActiveWorkout,
    saveRoutine,
    deleteRoutine,
    deleteWorkout,
    saveCustomExercise,
    settings,
    updateSettings,
    isOnline,
    syncState,
    syncNow,
    previousPerformance
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
