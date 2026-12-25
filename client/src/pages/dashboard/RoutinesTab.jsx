import React from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import DataTransferCard from '../../components/DataTransferCard';

export default function RoutinesTab() {
  const { routines, deleteRoutine } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Routines & Data Transfer</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage templates synced to your phone, import Hevy CSVs, or export backups
          </p>
        </div>
        <Link
          to="/routines/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 px-3.5 py-2 text-xs font-semibold text-white self-start"
        >
          <Plus className="w-3.5 h-3.5" /> New Routine
        </Link>
      </div>

      <DataTransferCard />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {routines.map((r) => (
          <div
            key={r.id}
            className="rounded-2xl bg-[#0b1120] border border-slate-800/80 p-4 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-white">{r.name}</h3>
                <div className="flex items-center gap-1">
                  <Link
                    to={`/routines/${r.id}/edit`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    onClick={() => {
                      if (window.confirm(`Delete "${r.name}"?`)) deleteRoutine(r);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {r.notes && <p className="text-xs text-slate-400">{r.notes}</p>}
              <ul className="space-y-1 pt-1">
                {(r.exercises || []).map((ex, i) => (
                  <li key={i} className="text-xs text-slate-300 flex items-center justify-between">
                    <span className="truncate pr-2">{ex.exerciseName}</span>
                    <span className="text-slate-500 shrink-0">{ex.sets?.length || 0} sets</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
