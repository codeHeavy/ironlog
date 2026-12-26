import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, Plus, Sparkles, Timer, Trash2, TrendingUp, Trophy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ExercisePickerModal from '../../components/ExercisePickerModal';
import ExerciseThumb from '../../components/ExerciseThumb';
import { TimerButton } from '../../components/GenericTimer';
import RestTimerBar from '../../components/RestTimerBar';
import {
  buildHistoricalBests,
  detectWorkoutAchievements,
  getSetPRType
} from '../../lib/achievements';
import {
  computeTotals,
  formatClock,
  formatDuration,
  formatVolume,
  formatWeight,
  fromDisplayWeight,
  generateId,
  toDisplayWeight
} from '../../lib/units';

const SET_TYPES = ['normal', 'warmup', 'failure', 'drop'];
const SET_BADGE = {
  warmup: { label: 'W', cls: 'text-amber-400 bg-amber-500/15' },
  failure: { label: 'F', cls: 'text-rose-400 bg-rose-500/15' },
  drop: { label: 'D', cls: 'text-purple-400 bg-purple-500/15' }
};

export default function ActiveWorkout() {
  const {
    ready,
    workouts,
    activeWorkout,
    setActiveWorkout,
    finishActiveWorkout,
    discardActiveWorkout,
    previousPerformance,
    exerciseMap,
    settings
  } = useApp();
  const navigate = useNavigate();
  const unit = settings.unit || 'kg';

  const [elapsed, setElapsed] = useState(0);
  const [showPicker, setShowPicker] = useState(false);
  const [showFinish, setShowFinish] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [celebration, setCelebration] = useState(null);
  const [finishName, setFinishName] = useState('');
  const [finishNotes, setFinishNotes] = useState('');
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(0);

  const historicalBests = useMemo(() => buildHistoricalBests(workouts), [workouts]);

  useEffect(() => {
    if (!ready || celebration) return;
    if (!activeWorkout) {
      navigate('/', { replace: true });
      return;
    }
    const tick = () => setElapsed(Math.floor((Date.now() - activeWorkout.startedAt) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [ready, activeWorkout, celebration, navigate]);

  useEffect(() => {
    if (restRemaining <= 0) return;
    const id = setInterval(() => {
      setRestRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [restRemaining > 0]);

  if (celebration) {
    const { record, achievements, workoutNumber } = celebration;
    const hasHighlights = achievements.prs.length > 0 || achievements.improvements.length > 0;
    return (
      <div className="min-h-screen bg-[#0b0f19] text-slate-100 max-w-xl mx-auto flex flex-col items-center justify-center p-5 pt-safe pb-safe">
        <div className="w-full rounded-3xl bg-gradient-to-b from-slate-900 via-slate-900 to-[#0d1424] border border-slate-800 p-6 space-y-6 shadow-2xl">
          <div className="text-center space-y-3">
            <div className="relative mx-auto w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400/25 via-emerald-500/20 to-blue-500/25 border border-amber-400/40 flex items-center justify-center shadow-lg shadow-amber-500/10">
              <Trophy className="w-10 h-10 text-amber-400" />
              <Sparkles className="w-5 h-5 text-emerald-400 absolute -top-2 -right-2 animate-pulse" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                Workout #{workoutNumber} Complete!
              </p>
              <h1 className="text-2xl font-extrabold text-white mt-1">{record.name}</h1>
              <p className="text-xs text-slate-400 mt-1">
                {achievements.prs.length > 0
                  ? `You crushed ${achievements.prs.length} new personal ${
                      achievements.prs.length === 1 ? 'record' : 'records'
                    }!`
                  : hasHighlights
                  ? 'Strong session — you beat your numbers from last time!'
                  : 'Another solid session in the books. Consistency wins.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Duration</p>
              <p className="text-sm font-bold text-blue-400 mt-0.5 tabular-nums">
                {formatDuration(record.durationSeconds)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Volume</p>
              <p className="text-sm font-bold text-white mt-0.5 tabular-nums">
                {formatVolume(record.totalVolume, unit)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-950/70 border border-slate-800/80 p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Sets</p>
              <p className="text-sm font-bold text-emerald-400 mt-0.5 tabular-nums">{record.totalSets}</p>
            </div>
          </div>

          {achievements.prs.length > 0 && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" /> New Personal Records
              </p>
              <div className="space-y-2">
                {achievements.prs.map((pr, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{pr.exerciseName}</p>
                      <p className="text-[11px] text-amber-200/80">{pr.type}</p>
                    </div>
                    <span className="shrink-0 font-bold text-amber-300 tabular-nums">
                      {formatWeight(pr.prev, unit)} → {formatWeight(pr.next, unit)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {achievements.improvements.length > 0 && (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-4 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> Progressive Overload Gains
              </p>
              <div className="space-y-2">
                {achievements.improvements.map((imp, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{imp.exerciseName}</p>
                      <p className="text-[11px] text-emerald-200/80">{imp.label}</p>
                    </div>
                    {imp.isWeight && (
                      <span className="shrink-0 font-bold text-emerald-300 tabular-nums">
                        {formatWeight(imp.prev, unit)} → {formatWeight(imp.next, unit)}
                      </span>
                    )}
                    {imp.isVolume && (
                      <span className="shrink-0 font-bold text-emerald-300 tabular-nums">
                        {formatVolume(imp.prev, unit)} → {formatVolume(imp.next, unit)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate('/history', { replace: true })}
            className="w-full rounded-2xl bg-blue-600 hover:bg-blue-500 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  if (!activeWorkout) return null;

  const { totalVolume, totalSets } = computeTotals(activeWorkout.exercises);

  const startRest = (sec) => {
    const duration = sec || settings.defaultRestSeconds || 90;
    setRestTotal(duration);
    setRestRemaining(duration);
  };

  const addExercises = (chosen) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        ...chosen.map((ex) => {
          const prevSets = previousPerformance.get(ex.id);
          return {
            uid: generateId(),
            exerciseId: ex.id,
            exerciseName: ex.name,
            primaryMuscle: ex.primaryMuscles?.[0] || 'other',
            restSeconds: settings.defaultRestSeconds || 90,
            notes: '',
            sets: [
              {
                id: generateId(),
                type: 'normal',
                weight: prevSets?.[0]?.weight ?? '',
                reps: prevSets?.[0]?.reps ?? '',
                completed: false
              }
            ]
          };
        })
      ]
    }));
  };

  const updateExercise = (uid, updater) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => (ex.uid === uid ? updater(ex) : ex))
    }));
  };

  const removeExercise = (uid) => {
    setActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((ex) => ex.uid !== uid)
    }));
  };

  const toggleSetComplete = (ex, setId) => {
    let justCompleted = false;
    updateExercise(ex.uid, (e) => ({
      ...e,
      sets: e.sets.map((s) => {
        if (s.id !== setId) return s;
        justCompleted = !s.completed;
        return { ...s, completed: !s.completed };
      })
    }));
    if (justCompleted && ex.restSeconds > 0) {
      startRest(ex.restSeconds);
    }
  };

  const cycleSetType = (uid, setId) => {
    updateExercise(uid, (e) => ({
      ...e,
      sets: e.sets.map((s) => {
        if (s.id !== setId) return s;
        const idx = SET_TYPES.indexOf(s.type || 'normal');
        return { ...s, type: SET_TYPES[(idx + 1) % SET_TYPES.length] };
      })
    }));
  };

  const openFinishModal = () => {
    setFinishName(activeWorkout.name);
    setFinishNotes('');
    setShowFinish(true);
  };

  const confirmFinish = async () => {
    const achievements = detectWorkoutAchievements(activeWorkout, workouts);
    const workoutNumber = workouts.length + 1;
    const record = await finishActiveWorkout(finishName, finishNotes);
    setShowFinish(false);
    if (record) {
      setCelebration({ record, achievements, workoutNumber });
    } else {
      navigate('/history', { replace: true });
    }
  };

  const confirmDiscard = async () => {
    setShowDiscardConfirm(false);
    await discardActiveWorkout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 max-w-xl mx-auto pb-32">
      <header className="sticky top-0 z-30 pt-safe bg-[#0b0f19]/95 backdrop-blur border-b border-slate-800/90">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <ChevronDown className="w-4 h-4" /> Log Workout
          </button>
          <div className="flex items-center gap-2">
            <TimerButton />
            <button
              onClick={openFinishModal}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-emerald-600/25 cursor-pointer"
            >
              Finish
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-slate-800/70 px-4 py-2 text-center bg-slate-900/40">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-400">Duration</p>
            <p className="text-sm font-bold tabular-nums text-blue-400">{formatClock(elapsed)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-400">Volume</p>
            <p className="text-sm font-bold tabular-nums text-white">{formatVolume(totalVolume, unit)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-400">Sets</p>
            <p className="text-sm font-bold tabular-nums text-white">{totalSets}</p>
          </div>
        </div>
      </header>

      <div className="p-4 space-y-5">
        <input
          type="text"
          value={activeWorkout.name}
          onChange={(e) => setActiveWorkout((prev) => ({ ...prev, name: e.target.value }))}
          className="w-full bg-transparent text-lg font-bold text-white focus:outline-none border-b border-transparent focus:border-slate-700 pb-1"
          placeholder="Workout Title"
        />

        {activeWorkout.exercises.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
            <p className="text-sm font-medium text-slate-300">Ready to lift?</p>
            <p className="text-xs text-slate-500 mt-1">Add your first exercise to start logging sets.</p>
          </div>
        )}

        {activeWorkout.exercises.map((ex) => {
          const prevSets = previousPerformance.get(ex.exerciseId) || [];
          let normalCounter = 0;

          return (
            <div key={ex.uid} className="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-3.5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ExerciseThumb
                    images={exerciseMap.get(ex.exerciseId)?.images}
                    name={ex.exerciseName}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-blue-400 truncate">{ex.exerciseName}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-slate-400 capitalize">{ex.primaryMuscle}</span>
                      <span className="text-slate-600">·</span>
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <Timer className="w-3 h-3" />
                        <select
                          value={ex.restSeconds ?? 90}
                          onChange={(e) =>
                            updateExercise(ex.uid, (cur) => ({ ...cur, restSeconds: Number(e.target.value) }))
                          }
                          className="bg-transparent text-slate-300 focus:outline-none"
                        >
                          <option value={0} className="bg-slate-900">Off</option>
                          {[30, 45, 60, 90, 120, 150, 180].map((sec) => (
                            <option key={sec} value={sec} className="bg-slate-900">
                              {sec}s
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => removeExercise(ex.uid)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800"
                  title="Remove exercise"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <input
                type="text"
                value={ex.notes || ''}
                onChange={(e) => updateExercise(ex.uid, (cur) => ({ ...cur, notes: e.target.value }))}
                placeholder="Add exercise notes..."
                className="w-full rounded-lg bg-slate-950/60 border border-slate-800/70 px-2.5 py-1.5 text-xs text-slate-300 placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />

              <div className="space-y-1.5">
                <div className="grid grid-cols-[36px_1fr_76px_64px_38px] gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-1 text-center">
                  <span>Set</span>
                  <span>Previous</span>
                  <span>{unit.toUpperCase()}</span>
                  <span>Reps</span>
                  <span>Done</span>
                </div>

                {ex.sets.map((s, sIdx) => {
                  const isNormal = !s.type || s.type === 'normal';
                  if (isNormal) normalCounter += 1;
                  const badge = SET_BADGE[s.type];
                  const prev = prevSets[sIdx];
                  const prevLabel = prev ? `${toDisplayWeight(prev.weight, unit)} × ${prev.reps}` : '—';
                  const prType = getSetPRType(ex.exerciseId, s, historicalBests);

                  return (
                    <div
                      key={s.id}
                      className={`grid grid-cols-[36px_1fr_76px_64px_38px] gap-1.5 items-center rounded-xl px-1 py-1 transition ${
                        prType
                          ? 'bg-amber-500/15 ring-1 ring-amber-500/35'
                          : s.completed
                          ? 'bg-emerald-500/15'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => cycleSetType(ex.uid, s.id)}
                        title="Tap to change set type (Normal / Warmup / Failure / Drop)"
                        className={`h-8 rounded-lg text-xs font-bold flex items-center justify-center ${
                          badge ? badge.cls : 'bg-slate-800/80 text-slate-300'
                        }`}
                      >
                        {badge ? badge.label : normalCounter}
                      </button>

                      <div className="flex flex-col items-center justify-center min-w-0">
                        <span className="text-center text-xs text-slate-400 truncate tabular-nums">
                          {prevLabel}
                        </span>
                        {prType && (
                          <span
                            title={prType}
                            className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider text-amber-300"
                          >
                            <Trophy className="w-2.5 h-2.5" /> PR
                          </span>
                        )}
                      </div>

                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        value={s.weight === '' ? '' : toDisplayWeight(s.weight, unit)}
                        placeholder={prev ? String(toDisplayWeight(prev.weight, unit)) : '0'}
                        onChange={(e) =>
                          updateExercise(ex.uid, (cur) => ({
                            ...cur,
                            sets: cur.sets.map((st) =>
                              st.id === s.id
                                ? {
                                    ...st,
                                    weight: e.target.value === '' ? '' : fromDisplayWeight(e.target.value, unit)
                                  }
                                : st
                            )
                          }))
                        }
                        className="h-8 w-full rounded-lg bg-slate-950 border border-slate-800 px-2 text-center text-sm font-medium text-white tabular-nums focus:outline-none focus:border-blue-500"
                      />

                      <input
                        type="number"
                        inputMode="numeric"
                        value={s.reps === '' ? '' : s.reps}
                        placeholder={prev ? String(prev.reps) : '0'}
                        onChange={(e) =>
                          updateExercise(ex.uid, (cur) => ({
                            ...cur,
                            sets: cur.sets.map((st) =>
                              st.id === s.id
                                ? { ...st, reps: e.target.value === '' ? '' : Number(e.target.value) }
                                : st
                            )
                          }))
                        }
                        className="h-8 w-full rounded-lg bg-slate-950 border border-slate-800 px-2 text-center text-sm font-medium text-white tabular-nums focus:outline-none focus:border-blue-500"
                      />

                      <button
                        type="button"
                        onClick={() => toggleSetComplete(ex, s.id)}
                        className={`h-8 w-full rounded-lg flex items-center justify-center transition cursor-pointer ${
                          s.completed
                            ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() =>
                    updateExercise(ex.uid, (cur) => {
                      const last = cur.sets[cur.sets.length - 1];
                      return {
                        ...cur,
                        sets: [
                          ...cur.sets,
                          {
                            id: generateId(),
                            type: 'normal',
                            weight: last?.weight ?? '',
                            reps: last?.reps ?? '',
                            completed: false
                          }
                        ]
                      };
                    })
                  }
                  className="flex-1 rounded-xl bg-slate-800/80 hover:bg-slate-800 py-2 text-xs font-semibold text-slate-200"
                >
                  + Add Set
                </button>
                {ex.sets.length > 1 && (
                  <button
                    onClick={() =>
                      updateExercise(ex.uid, (cur) => ({
                        ...cur,
                        sets: cur.sets.slice(0, -1)
                      }))
                    }
                    className="rounded-xl bg-slate-800/50 hover:bg-slate-800 px-3 py-2 text-xs text-slate-400 hover:text-rose-400"
                  >
                    Remove Last
                  </button>
                )}
              </div>
            </div>
          );
        })}

        <div className="space-y-2.5 pt-2">
          <button
            onClick={() => setShowPicker(true)}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-500 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Exercise
          </button>

          <button
            type="button"
            onClick={() => setShowDiscardConfirm(true)}
            className="w-full rounded-2xl bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 py-3 text-xs font-semibold text-rose-400 cursor-pointer"
          >
            Discard Workout
          </button>
        </div>
      </div>

      <RestTimerBar
        remaining={restRemaining}
        total={restTotal}
        onAdjust={(delta) => {
          setRestRemaining((r) => Math.max(0, r + delta));
          setRestTotal((t) => Math.max(t, restRemaining + delta));
        }}
        onSkip={() => setRestRemaining(0)}
      />

      {showPicker && <ExercisePickerModal onClose={() => setShowPicker(false)} onSelect={addExercises} />}

      {showDiscardConfirm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4">
          <div className="w-full max-w-sm rounded-t-2xl sm:rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 shadow-2xl">
            <div>
              <h3 className="text-base font-bold text-white">Discard Workout?</h3>
              <p className="text-xs text-slate-400 mt-1">
                All logged sets in &ldquo;{activeWorkout.name}&rdquo; will be removed and cannot be undone.
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowDiscardConfirm(false)}
                className="flex-1 rounded-xl bg-slate-800 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDiscard}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {showFinish && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Complete Workout</h3>
                <p className="text-xs text-slate-400">
                  {formatDuration(elapsed)} · {formatVolume(totalVolume, unit)} · {totalSets} sets
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Workout Title</label>
                <input
                  type="text"
                  value={finishName}
                  onChange={(e) => setFinishName(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Session Notes</label>
                <textarea
                  rows={2}
                  value={finishNotes}
                  onChange={(e) => setFinishNotes(e.target.value)}
                  placeholder="How did the session feel?"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => setShowFinish(false)}
                className="flex-1 rounded-xl bg-slate-800 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700"
              >
                Keep Lifting
              </button>
              <button
                onClick={confirmFinish}
                className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                Save Workout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
