import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ExercisePickerModal from '../../components/ExercisePickerModal';
import ExerciseThumb from '../../components/ExerciseThumb';
import { fromDisplayWeight, toDisplayWeight } from '../../lib/units';

export default function RoutineEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { routines, exerciseMap, saveRoutine, settings } = useApp();
  const unit = settings.unit || 'kg';

  const existing = useMemo(() => (id ? routines.find((r) => r.id === id) : null), [id, routines]);

  const [name, setName] = useState(existing?.name || '');
  const [notes, setNotes] = useState(existing?.notes || '');
  const [items, setItems] = useState(() => existing?.exercises || []);
  const [showPicker, setShowPicker] = useState(false);

  const addExercises = (chosen) => {
    setItems((prev) => [
      ...prev,
      ...chosen.map((ex) => ({
        exerciseId: ex.id,
        exerciseName: ex.name,
        primaryMuscle: ex.primaryMuscles?.[0] || 'other',
        restSeconds: settings.defaultRestSeconds || 90,
        notes: '',
        sets: [
          { type: 'normal', weight: 0, reps: 10 },
          { type: 'normal', weight: 0, reps: 10 },
          { type: 'normal', weight: 0, reps: 10 }
        ]
      }))
    ]);
  };

  const updateItem = (idx, updater) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? updater(it) : it)));
  };

  const moveItem = (idx, dir) => {
    setItems((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const removeItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please give your routine a name.');
      return;
    }
    await saveRoutine({
      id: existing?.id,
      createdAt: existing?.createdAt,
      name: name.trim(),
      notes,
      exercises: items
    });
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 max-w-xl mx-auto pb-24">
      <header className="sticky top-0 z-30 pt-safe bg-[#0b0f19]/95 backdrop-blur border-b border-slate-800">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <h1 className="text-sm font-semibold text-white">{existing ? 'Edit Routine' : 'Create Routine'}</h1>
          <button
            onClick={handleSave}
            className="rounded-xl bg-blue-600 hover:bg-blue-500 px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            Save
          </button>
        </div>
      </header>

      <div className="p-4 space-y-5">
        <div className="space-y-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Routine title (e.g. Upper Body A)"
            className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-3 text-base font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Routine notes (optional)"
            className="w-full rounded-xl bg-slate-900/70 border border-slate-800 px-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="space-y-4">
          {items.map((item, idx) => (
            <div key={`${item.exerciseId}-${idx}`} className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ExerciseThumb
                    images={exerciseMap.get(item.exerciseId)?.images}
                    name={item.exerciseName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-blue-400 truncate">{item.exerciseName}</h3>
                    <p className="text-[11px] text-slate-400 capitalize">{item.primaryMuscle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeItem(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Rest timer:</span>
                <select
                  value={item.restSeconds || 90}
                  onChange={(e) => updateItem(idx, (it) => ({ ...it, restSeconds: Number(e.target.value) }))}
                  className="rounded-lg bg-slate-950 border border-slate-800 px-2 py-1 text-xs text-slate-200"
                >
                  {[30, 45, 60, 90, 120, 150, 180].map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}s
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="grid grid-cols-[40px_1fr_1fr_32px] gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-1">
                  <span>Set</span>
                  <span>Target {unit.toUpperCase()}</span>
                  <span>Reps</span>
                  <span />
                </div>
                {(item.sets || []).map((s, sIdx) => (
                  <div key={sIdx} className="grid grid-cols-[40px_1fr_1fr_32px] gap-2 items-center">
                    <span className="text-center text-xs font-bold text-slate-300 bg-slate-800/80 rounded-lg py-1.5">
                      {sIdx + 1}
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={s.weight ? toDisplayWeight(s.weight, unit) : ''}
                      placeholder="0"
                      onChange={(e) =>
                        updateItem(idx, (it) => ({
                          ...it,
                          sets: it.sets.map((st, si) =>
                            si === sIdx ? { ...st, weight: fromDisplayWeight(e.target.value, unit) } : st
                          )
                        }))
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-center text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="number"
                      value={s.reps ?? ''}
                      placeholder="10"
                      onChange={(e) =>
                        updateItem(idx, (it) => ({
                          ...it,
                          sets: it.sets.map((st, si) =>
                            si === sIdx ? { ...st, reps: Number(e.target.value) || 0 } : st
                          )
                        }))
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-center text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                    <button
                      onClick={() =>
                        updateItem(idx, (it) => ({
                          ...it,
                          sets: it.sets.filter((_, si) => si !== sIdx)
                        }))
                      }
                      className="p-1.5 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={() =>
                  updateItem(idx, (it) => {
                    const last = it.sets[it.sets.length - 1] || { type: 'normal', weight: 0, reps: 10 };
                    return { ...it, sets: [...it.sets, { ...last }] };
                  })
                }
                className="w-full rounded-xl bg-slate-800/80 hover:bg-slate-800 py-2 text-xs font-medium text-slate-200"
              >
                + Add Set
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={() => setShowPicker(true)}
          className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dashed border-blue-500/40 bg-blue-500/10 hover:bg-blue-500/15 py-3.5 text-sm font-semibold text-blue-400 transition"
        >
          <Plus className="w-4 h-4" />
          Add Exercise
        </button>
      </div>

      {showPicker && <ExercisePickerModal onClose={() => setShowPicker(false)} onSelect={addExercises} />}
    </div>
  );
}
