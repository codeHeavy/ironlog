import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, Play, Plus, Trash2, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function WorkoutHome() {
  const { routines, activeWorkout, startWorkout, deleteRoutine } = useApp();
  const navigate = useNavigate();

  const handleStart = (routine = null) => {
    if (activeWorkout) {
      const ok = window.confirm(
        `You already have "${activeWorkout.name}" in progress. Replace it with a new workout?`
      );
      if (!ok) {
        navigate('/workout/active');
        return;
      }
    }
    startWorkout(routine);
    navigate('/workout/active');
  };

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">Quick Start</h2>
        <button
          onClick={() => handleStart(null)}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] py-3.5 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition cursor-pointer"
        >
          <Zap className="w-4 h-4 fill-white" />
          Start Empty Workout
        </button>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            My Routines ({routines.length})
          </h2>
          <button
            onClick={() => navigate('/routines/new')}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-blue-400 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Routine
          </button>
        </div>

        {routines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center">
            <p className="text-sm font-medium text-slate-300">No routines yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Build a reusable workout template from the 890+ local exercises.
            </p>
            <button
              onClick={() => navigate('/routines/new')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="w-4 h-4" /> Create First Routine
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {routines.map((routine) => (
              <div
                key={routine.id}
                className="rounded-2xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-white truncate">{routine.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                      {(routine.exercises || []).map((e) => e.exerciseName).join(', ') || 'No exercises'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => navigate(`/routines/${routine.id}/edit`)}
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                      title="Edit routine"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete routine "${routine.name}"?`)) {
                          deleteRoutine(routine);
                        }
                      }}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                      title="Delete routine"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-500">
                    {routine.exercises?.length || 0} exercises ·{' '}
                    {(routine.exercises || []).reduce((acc, e) => acc + (e.sets?.length || 0), 0)} sets
                  </span>
                  <button
                    onClick={() => handleStart(routine)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600/90 hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    Start Routine
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
