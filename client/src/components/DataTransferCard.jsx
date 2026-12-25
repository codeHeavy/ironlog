import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, FileJson, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function DataTransferCard() {
  const { settings, syncNow } = useApp();
  const unit = settings.unit || 'kg';
  const csvInputRef = useRef(null);
  const jsonInputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleImportCSV = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const text = await file.text();
      const res = await fetch('/api/transfer/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv: text })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'CSV import failed');
      await syncNow();
      setMessage(
        `Imported ${data.workoutsImported} workouts (${data.setsImported} sets${
          data.exercisesCreated ? `, ${data.exercisesCreated} new exercises` : ''
        }).`
      );
    } catch (err) {
      setError(err.message || 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  const handleImportJSON = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/transfer/import-json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'JSON import failed');
      await syncNow();
      setMessage(
        `Restored ${data.workoutsImported} workouts, ${data.routinesImported} routines, ${data.exercisesImported} custom exercises.`
      );
    } catch (err) {
      setError(err.message || 'Invalid JSON backup');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-white">Import & Export Data</h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Supports Hevy CSV exports (lbs or kg) and full IronLog JSON backups
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          disabled={busy}
          onClick={() => csvInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600/20 border border-blue-500/30 hover:bg-blue-600/30 px-3 py-2.5 text-xs font-semibold text-blue-300 transition cursor-pointer disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5" /> Import Hevy CSV
        </button>

        <button
          disabled={busy}
          onClick={() => jsonInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600/20 border border-purple-500/30 hover:bg-purple-600/30 px-3 py-2.5 text-xs font-semibold text-purple-300 transition cursor-pointer disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5" /> Import JSON
        </button>

        <a
          href={`/api/transfer/export-csv?unit=${unit}`}
          download
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-200 transition"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Export CSV ({unit})
        </a>

        <a
          href="/api/transfer/export-json"
          download
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-200 transition"
        >
          <FileJson className="w-3.5 h-3.5 text-amber-400" /> Export JSON
        </a>
      </div>

      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleImportCSV}
        className="hidden"
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportJSON}
        className="hidden"
      />

      {busy && <p className="text-xs text-blue-400">Importing and syncing...</p>}
      {message && (
        <p className="text-xs text-emerald-400 inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {message}
        </p>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
