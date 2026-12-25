import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { TimerProvider } from './components/GenericTimer';
import MobileLayout from './pages/mobile/MobileLayout';
import WorkoutHome from './pages/mobile/WorkoutHome';
import RoutineEditor from './pages/mobile/RoutineEditor';
import ActiveWorkout from './pages/mobile/ActiveWorkout';
import HistoryPage from './pages/mobile/HistoryPage';
import ExercisesPage from './pages/mobile/ExercisesPage';
import ProfilePage from './pages/mobile/ProfilePage';
import DashboardLayout from './pages/dashboard/DashboardLayout';
import OverviewTab from './pages/dashboard/OverviewTab';
import AnalyticsTab from './pages/dashboard/AnalyticsTab';
import LogsTab from './pages/dashboard/LogsTab';
import RoutinesTab from './pages/dashboard/RoutinesTab';

export default function App() {
  return (
    <AppProvider>
      <TimerProvider>
        <BrowserRouter>
        <Routes>
          <Route element={<MobileLayout />}>
            <Route path="/" element={<WorkoutHome />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/exercises" element={<ExercisesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          <Route path="/workout/active" element={<ActiveWorkout />} />
          <Route path="/routines/new" element={<RoutineEditor />} />
          <Route path="/routines/:id/edit" element={<RoutineEditor />} />

          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<OverviewTab />} />
            <Route path="analytics" element={<AnalyticsTab />} />
            <Route path="logs" element={<LogsTab />} />
            <Route path="routines" element={<RoutinesTab />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </BrowserRouter>
      </TimerProvider>
    </AppProvider>
  );
}
