import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import CustomExerciseModal from '../../components/CustomExerciseModal';
import ExerciseThumb from '../../components/ExerciseThumb';

export default function ExercisesPage() {
  const { exercises } = useApp();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('all');
  const [detail, setDetail] = useState(null);
  const [showCustom, setShowCustom] = useState(false);

  const muscles = useMemo(() => {
    const set = new Set();
    for (const ex of exercises) {
      for (const m of ex.primaryMuscles || []) set.add(m.toLowerCase());
    }
    return ['all', ...Array.from(set).sort()];
  }, [exercises]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises
      .filter((ex) => {
        if (q && !ex.name.toLowerCase().includes(q)) return false;
        if (muscle !== 'all' && !(ex.primaryMuscles || []).map((m) => m.toLowerCase()).includes(muscle)) {
          return false;
        }
        return true;
      })
      .slice(0, 100);
  }, [exercises, query, muscle]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-white">Exercise Library</h1>
          <p className="text-xs text-slate-400">{exercises.length} exercises cached locally</p>
        </div>
        <button
          onClick={() => setShowCustom(true)}
          className="inline-flex items-center gap-1 rounded-xl bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Custom
        </button>
      </div>

      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search local exercise library..."
            className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={muscle}
          onChange={(e) => setMuscle(e.target.value)}
          className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-slate-200 capitalize focus:outline-none focus:border-blue-500"
        >
          {muscles.map((m) => (
            <option key={m} value={m} className="capitalize">
              {m === 'all' ? 'All Muscle Groups' : m}
            </option>
          ))}
        </select>
      </div>

      <div className="divide-y divide-slate-800/70 rounded-2xl bg-slate-900/60 border border-slate-800/80 overflow-hidden">
        {filtered.map((ex) => (
          <button
            key={ex.id}
            onClick={() => setDetail(ex)}
            className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-slate-800/60 transition cursor-pointer"
          >
            <ExerciseThumb images={ex.images} name={ex.name} size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-white truncate">{ex.name}</p>
                {ex.isCustom && (
                  <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                    Custom
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 capitalize truncate">
                {(ex.primaryMuscles || []).join(', ') || 'General'} · {ex.equipment || 'other'}
              </p>
            </div>
          </button>
        ))}
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4">
          <div className="w-full max-w-md max-h-[80vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white pr-4">{detail.name}</h3>
              <button onClick={() => setDetail(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4 text-xs">
              {detail.images?.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {detail.images.slice(0, 2).map((img, i) => (
                    <img
                      key={i}
                      src={`/api/exercise-images/${img}`}
                      alt={`${detail.name} ${i + 1}`}
                      className="w-full h-36 object-cover rounded-xl bg-slate-950 border border-slate-800"
                    />
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {(detail.primaryMuscles || []).map((m) => (
                  <span
                    key={m}
                    className="rounded-lg bg-blue-500/15 border border-blue-500/30 px-2.5 py-1 text-blue-300 capitalize font-medium"
                  >
                    {m}
                  </span>
                ))}
                {detail.equipment && (
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-300 capitalize">
                    {detail.equipment}
                  </span>
                )}
                {detail.level && (
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-slate-400 capitalize">
                    {detail.level}
                  </span>
                )}
              </div>

              {detail.instructions?.length > 0 ? (
                <div className="space-y-2">
                  <h4 className="font-semibold text-slate-300 uppercase tracking-wider text-[11px]">
                    Instructions
                  </h4>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
                    {detail.instructions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              ) : (
                <p className="text-slate-500">No instructions provided for this exercise.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {showCustom && <CustomExerciseModal onClose={() => setShowCustom(false)} />}
    </div>
  );
}
