import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import CustomExerciseModal from './CustomExerciseModal';
import ExerciseThumb from './ExerciseThumb';

export default function ExercisePickerModal({ onClose, onSelect, multi = true }) {
  const { exercises } = useApp();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('all');
  const [equipment, setEquipment] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [showCustom, setShowCustom] = useState(false);

  const muscles = useMemo(() => {
    const set = new Set();
    for (const ex of exercises) {
      for (const m of ex.primaryMuscles || []) set.add(m.toLowerCase());
    }
    return ['all', ...Array.from(set).sort()];
  }, [exercises]);

  const equipments = useMemo(() => {
    const set = new Set();
    for (const ex of exercises) {
      if (ex.equipment) set.add(ex.equipment.toLowerCase());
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
        if (equipment !== 'all' && (ex.equipment || '').toLowerCase() !== equipment) {
          return false;
        }
        return true;
      })
      .slice(0, 120);
  }, [exercises, query, muscle, equipment]);

  const toggle = (ex) => {
    if (!multi) {
      onSelect([ex]);
      onClose();
      return;
    }
    setSelectedIds((prev) => (prev.includes(ex.id) ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]));
  };

  const confirm = () => {
    const map = new Map(exercises.map((e) => [e.id, e]));
    const chosen = selectedIds.map((id) => map.get(id)).filter(Boolean);
    if (chosen.length > 0) onSelect(chosen);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b0f19] sm:bg-black/75 sm:items-center sm:justify-center sm:p-4">
      <div className="flex flex-col w-full h-full sm:max-w-lg sm:h-[85vh] sm:rounded-2xl bg-[#0b0f19] sm:border sm:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800/80">
          <div>
            <h2 className="text-base font-semibold text-white">Add Exercise</h2>
            <p className="text-xs text-slate-400">{exercises.length} local exercises available offline</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCustom(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-blue-400 hover:bg-slate-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Custom
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3 space-y-2.5 border-b border-slate-800/80 bg-slate-900/50">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exercises (e.g. Bench Press, Squat)..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={muscle}
              onChange={(e) => setMuscle(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 capitalize focus:outline-none focus:border-blue-500"
            >
              {muscles.map((m) => (
                <option key={m} value={m} className="capitalize">
                  {m === 'all' ? 'All Muscles' : m}
                </option>
              ))}
            </select>
            <select
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 capitalize focus:outline-none focus:border-blue-500"
            >
              {equipments.map((eq) => (
                <option key={eq} value={eq} className="capitalize">
                  {eq === 'all' ? 'All Equipment' : eq}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
          {filtered.map((ex) => {
            const isSelected = selectedIds.includes(ex.id);
            return (
              <button
                key={ex.id}
                onClick={() => toggle(ex)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                  isSelected ? 'bg-blue-500/15' : 'hover:bg-slate-900/70'
                }`}
              >
                {isSelected ? (
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-blue-600 text-white">
                    <Check className="w-4 h-4" />
                  </div>
                ) : (
                  <ExerciseThumb images={ex.images} name={ex.name} size="md" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white truncate">{ex.name}</span>
                    {ex.isCustom && (
                      <span className="shrink-0 rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                        Custom
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 capitalize truncate">
                    {(ex.primaryMuscles || []).join(', ') || 'General'} · {ex.equipment || 'other'}
                  </p>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-400">
              No exercises match your filter. Try creating a custom exercise.
            </div>
          )}
        </div>

        {multi && selectedIds.length > 0 && (
          <div className="p-3 border-t border-slate-800 bg-slate-900/95 pb-safe">
            <button
              onClick={confirm}
              className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-500 shadow-lg shadow-blue-600/20"
            >
              Add {selectedIds.length} {selectedIds.length === 1 ? 'Exercise' : 'Exercises'}
            </button>
          </div>
        )}
      </div>

      {showCustom && (
        <CustomExerciseModal
          onClose={() => setShowCustom(false)}
          onCreated={(created) => {
            if (multi) {
              setSelectedIds((prev) => [...prev, created.id]);
            } else {
              onSelect([created]);
              onClose();
            }
          }}
        />
      )}
    </div>
  );
}
