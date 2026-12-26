import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Dumbbell,
  FileSpreadsheet,
  LayoutDashboard,
  ListChecks,
  Smartphone
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import SyncBadge from '../../components/SyncBadge';

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/analytics', label: 'Strength & Muscles', icon: Activity },
  { to: '/dashboard/logs', label: 'Workout Logs', icon: FileSpreadsheet },
  { to: '/dashboard/routines', label: 'Routines & Export', icon: ListChecks }
];

export default function DashboardLayout() {
  const { settings, updateSettings } = useApp();
  const unit = settings.unit || 'kg';

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 shrink-0 pt-safe bg-[#0b1120] border-b lg:border-b-0 lg:border-r border-slate-800/80 flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/25">
              <Dumbbell className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white leading-tight">IronLog</h1>
              <p className="text-[11px] text-slate-400">Self-Hosted Dashboard</p>
            </div>
          </div>
          <div className="lg:hidden">
            <SyncBadge compact />
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1 p-3 overflow-x-auto">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/25'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex flex-col gap-3 mt-auto p-4 border-t border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Unit</span>
            <div className="flex rounded-lg bg-slate-950 border border-slate-800 p-0.5">
              {['kg', 'lbs'].map((u) => (
                <button
                  key={u}
                  onClick={() => updateSettings({ unit: u })}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase cursor-pointer ${
                    unit === u ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Status</span>
            <SyncBadge />
          </div>
          <Link
            to="/"
            className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 py-2.5 text-xs font-semibold text-white transition"
          >
            <Smartphone className="w-4 h-4 text-blue-400" />
            Switch to Mobile Tracker
          </Link>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
