import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Flag, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import { formatClock } from '../lib/units';

const TimerContext = createContext(null);

const PRESETS = [
  { label: '30s', sec: 30 },
  { label: '45s', sec: 45 },
  { label: '1m', sec: 60 },
  { label: '2m', sec: 120 },
  { label: '3m', sec: 180 },
  { label: '5m', sec: 300 }
];

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [0, 0.22].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.18, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.18);
    });
  } catch {
    // Ignore audio restrictions
  }
}

export function TimerProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('countdown'); // 'countdown' | 'stopwatch'
  const [running, setRunning] = useState(false);

  // Countdown state
  const [targetSec, setTargetSec] = useState(60);
  const [remainingSec, setRemainingSec] = useState(60);
  const [customMin, setCustomMin] = useState('1');
  const [customSec, setCustomSec] = useState('00');

  // Stopwatch state
  const [elapsedSec, setElapsedSec] = useState(0);
  const [laps, setLaps] = useState([]);

  const endAtRef = useRef(null);
  const startAtRef = useRef(null);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (mode === 'countdown') {
        const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
        setRemainingSec(left);
        if (left === 0) {
          setRunning(false);
          playBeep();
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
          }
        }
      } else {
        setElapsedSec(Math.floor((Date.now() - startAtRef.current) / 1000));
      }
    }, 250);
    return () => clearInterval(id);
  }, [running, mode]);

  const selectMode = (nextMode) => {
    setRunning(false);
    setMode(nextMode);
  };

  const toggleRun = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (mode === 'countdown') {
      const startFrom = remainingSec > 0 ? remainingSec : targetSec;
      if (startFrom <= 0) return;
      setRemainingSec(startFrom);
      endAtRef.current = Date.now() + startFrom * 1000;
      setRunning(true);
    } else {
      startAtRef.current = Date.now() - elapsedSec * 1000;
      setRunning(true);
    }
  };

  const reset = () => {
    setRunning(false);
    if (mode === 'countdown') {
      setRemainingSec(targetSec);
    } else {
      setElapsedSec(0);
      setLaps([]);
    }
  };

  const applyPreset = (sec) => {
    setRunning(false);
    setTargetSec(sec);
    setRemainingSec(sec);
    setCustomMin(String(Math.floor(sec / 60)));
    setCustomSec(String(sec % 60).padStart(2, '0'));
  };

  const applyCustom = (mStr, sStr) => {
    setCustomMin(mStr);
    setCustomSec(sStr);
    const total = Math.max(0, (parseInt(mStr, 10) || 0) * 60 + (parseInt(sStr, 10) || 0));
    setRunning(false);
    setTargetSec(total);
    setRemainingSec(total);
  };

  const adjustCountdown = (delta) => {
    const next = Math.max(0, remainingSec + delta);
    setRemainingSec(next);
    if (next > targetSec) setTargetSec(next);
    if (running) {
      endAtRef.current = Date.now() + next * 1000;
    }
  };

  const addLap = () => {
    if (mode !== 'stopwatch' || elapsedSec === 0) return;
    setLaps((prev) => [{ num: prev.length + 1, time: elapsedSec }, ...prev]);
  };

  const displaySeconds = mode === 'countdown' ? remainingSec : elapsedSec;
  const pct =
    mode === 'countdown' && targetSec > 0
      ? Math.min(100, Math.round((remainingSec / targetSec) * 100))
      : 100;

  return (
    <TimerContext.Provider value={{ open, setOpen, running, mode, displaySeconds }}>
      {children}

      {!open && running && (
        <button
          onClick={() => setOpen(true)}
          className="fixed top-below-header right-4 z-40 inline-flex items-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg shadow-indigo-950/60 cursor-pointer"
        >
          <Timer className="w-3.5 h-3.5 animate-pulse" />
          <span className="tabular-nums">{formatClock(displaySeconds)}</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4">
          <div className="w-full max-w-sm rounded-t-2xl sm:rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden pb-safe">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">Timer</h3>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-5">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1 border border-slate-800">
                {[
                  { id: 'countdown', label: 'Countdown' },
                  { id: 'stopwatch', label: 'Stopwatch' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => selectMode(tab.id)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                      mode === tab.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="text-center space-y-2 py-2">
                <p className="text-5xl font-bold tabular-nums tracking-tight text-white">
                  {formatClock(displaySeconds)}
                </p>
                {mode === 'countdown' && (
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mx-4">
                    <div
                      className="h-full bg-indigo-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>

              {mode === 'countdown' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {PRESETS.map((p) => (
                      <button
                        key={p.sec}
                        onClick={() => applyPreset(p.sec)}
                        className={`rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                          targetSec === p.sec && !running
                            ? 'bg-indigo-600/25 text-indigo-300 border border-indigo-500/40'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 border border-transparent'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                      <input
                        type="number"
                        min="0"
                        max="180"
                        value={customMin}
                        onChange={(e) => applyCustom(e.target.value, customSec)}
                        className="w-10 bg-transparent text-center text-sm font-semibold text-white focus:outline-none"
                      />
                      <span className="text-xs text-slate-500">m</span>
                      <span className="text-slate-600">:</span>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={customSec}
                        onChange={(e) => applyCustom(customMin, e.target.value)}
                        className="w-10 bg-transparent text-center text-sm font-semibold text-white focus:outline-none"
                      />
                      <span className="text-xs text-slate-500">s</span>
                    </div>
                    <button
                      onClick={() => adjustCountdown(-15)}
                      className="rounded-xl bg-slate-800 hover:bg-slate-700 px-2.5 py-2 text-xs font-medium text-slate-200 cursor-pointer"
                    >
                      -15s
                    </button>
                    <button
                      onClick={() => adjustCountdown(15)}
                      className="rounded-xl bg-slate-800 hover:bg-slate-700 px-2.5 py-2 text-xs font-medium text-slate-200 cursor-pointer"
                    >
                      +15s
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  onClick={reset}
                  className="rounded-xl bg-slate-800 hover:bg-slate-700 p-3 text-slate-300 cursor-pointer"
                  title="Reset"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={toggleRun}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white transition cursor-pointer ${
                    running
                      ? 'bg-amber-600 hover:bg-amber-500'
                      : 'bg-indigo-600 hover:bg-indigo-500'
                  }`}
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                  {running ? 'Pause' : 'Start'}
                </button>
                {mode === 'stopwatch' && (
                  <button
                    onClick={addLap}
                    disabled={!running && elapsedSec === 0}
                    className="rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 p-3 text-slate-200 cursor-pointer"
                    title="Lap"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                )}
              </div>

              {mode === 'stopwatch' && laps.length > 0 && (
                <div className="max-h-32 overflow-y-auto divide-y divide-slate-800 rounded-xl bg-slate-950/70 border border-slate-800 px-3">
                  {laps.map((l) => (
                    <div key={l.num} className="flex items-center justify-between py-2 text-xs">
                      <span className="text-slate-400">Lap {l.num}</span>
                      <span className="font-semibold tabular-nums text-white">{formatClock(l.time)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </TimerContext.Provider>
  );
}

export function TimerButton() {
  const { setOpen, running, displaySeconds } = useContext(TimerContext);
  return (
    <button
      onClick={() => setOpen(true)}
      title="Open generic timer"
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition cursor-pointer ${
        running
          ? 'bg-indigo-600/25 text-indigo-300 border border-indigo-500/40'
          : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300'
      }`}
    >
      <Timer className="w-3.5 h-3.5" />
      {running && <span className="tabular-nums font-semibold">{formatClock(displaySeconds)}</span>}
    </button>
  );
}
