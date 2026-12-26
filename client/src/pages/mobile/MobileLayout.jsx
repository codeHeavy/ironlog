import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BarChart3, Clock, Dumbbell, History, Play, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import SyncBadge from '../../components/SyncBadge';
import { TimerButton } from '../../components/GenericTimer';
import { formatClock } from '../../lib/units';

const TABS = [
  { to: '/', label: 'Workout', icon: Dumbbell, end: true },
  { to: '/history', label: 'History', icon: History },
  { to: '/exercises', label: 'Exercises', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: User }
];

export default function MobileLayout() {
  const { activeWorkout } = useApp();
  const navigate = useNavigate();

  const [elapsed, setElapsed] = React.useState(0);
  React.useEffect(() => {
    if (!activeWorkout) return;
    const tick = () => setElapsed(Math.floor((Date.now() - activeWorkout.startedAt) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeWorkout]);

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col max-w-xl mx-auto border-x border-slate-900/80">
      <header className="sticky top-0 z-30 pt-safe bg-[#0b0f19]/90 backdrop-blur-md border-b border-slate-800/70">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center shadow-md shadow-blue-600/30">
              <Dumbbell className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold tracking-tight text-white">IronLog</span>
          </div>
          <div className="flex items-center gap-2">
            <TimerButton />
            <SyncBadge />
            <NavLink
              to="/dashboard"
              className="rounded-lg bg-slate-800/90 hover:bg-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 transition"
            >
              Dashboard
            </NavLink>
          </div>
        </div>
      </header>

      <main className={`flex-1 px-4 pt-4 ${activeWorkout ? 'pb-main-active-safe' : 'pb-main-safe'}`}>
        <Outlet />
      </main>

      {activeWorkout && (
        <div className="fixed bottom-above-nav left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-[calc(36rem-1.5rem)]">
          <button
            onClick={() => navigate('/workout/active')}
            className="w-full flex items-center justify-between rounded-2xl bg-blue-600 px-4 py-3 text-left shadow-xl shadow-blue-950/60 hover:bg-blue-500 transition cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-100">
                Workout in Progress
              </p>
              <p className="text-sm font-bold text-white truncate">{activeWorkout.name}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 rounded-lg bg-blue-700/70 px-2 py-1 text-xs font-semibold tabular-nums text-white">
                <Clock className="w-3.5 h-3.5" />
                {formatClock(elapsed)}
              </span>
              <Play className="w-4 h-4 text-white fill-white" />
            </div>
          </button>
        </div>
      )}

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 z-30 w-full max-w-xl bg-[#0d1322]/95 backdrop-blur-md border-t border-slate-800/80 pb-safe">
        <div className="grid grid-cols-4">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-2.5 text-[11px] font-medium transition ${
                  isActive ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
