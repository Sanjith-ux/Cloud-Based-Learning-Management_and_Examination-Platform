import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import AnimatedBackground from '../components/common/AnimatedBackground';

export default function DashboardLayout() {
  return (
    <div className="min-h-screen relative">
      <AnimatedBackground />
      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
          <Outlet />
        </main>
        <footer className="relative z-10 text-center py-4 text-xs text-slate-600 border-t border-white/5">
          EduCloud LMS © 2026 — Cloud-Based Learning & Examination Platform
        </footer>
      </div>
    </div>
  );
}
