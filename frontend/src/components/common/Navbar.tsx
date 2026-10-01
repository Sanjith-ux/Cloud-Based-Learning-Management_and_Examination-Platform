import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { LogOut, User, Bell, Menu, X, GraduationCap, BookOpen, ClipboardList, BarChart3, Users, Settings, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const roleColor = { student: 'text-blue-400', teacher: 'text-purple-400', admin: 'text-red-400' };

  const navLinks = user?.role === 'student'
    ? [{ to: '/student/dashboard', label: 'Dashboard', icon: <Home className="w-4 h-4" /> },
       { to: '/student/courses',   label: 'Courses',   icon: <BookOpen className="w-4 h-4" /> },
       { to: '/student/exams',     label: 'Exams',     icon: <ClipboardList className="w-4 h-4" /> },
       { to: '/student/results',   label: 'Results',   icon: <BarChart3 className="w-4 h-4" /> }]
    : user?.role === 'teacher'
    ? [{ to: '/teacher/dashboard', label: 'Dashboard', icon: <Home className="w-4 h-4" /> },
       { to: '/teacher/courses',   label: 'Courses',   icon: <BookOpen className="w-4 h-4" /> },
       { to: '/teacher/exams',     label: 'Exams',     icon: <ClipboardList className="w-4 h-4" /> },
       { to: '/teacher/results',   label: 'Results',   icon: <BarChart3 className="w-4 h-4" /> }]
    : [{ to: '/admin/dashboard',   label: 'Dashboard', icon: <Home className="w-4 h-4" /> },
       { to: '/admin/users',       label: 'Users',     icon: <Users className="w-4 h-4" /> },
       { to: '/admin/courses',     label: 'Courses',   icon: <BookOpen className="w-4 h-4" /> },
       { to: '/admin/stats',       label: 'Stats',     icon: <BarChart3 className="w-4 h-4" /> }];

  return (
    <motion.nav initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      className="relative z-50 glass-strong border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center glow-blue">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div className="absolute -inset-1 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 opacity-0 blur group-hover:opacity-30 transition-opacity" />
            </div>
            <span className="text-xl font-bold gradient-text">EduCloud</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => {
              const active = location.pathname === link.to;
              return (
                <Link key={link.to} to={link.to}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
                    active ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}>
                  {link.icon}{link.label}
                </Link>
              );
            })}
          </div>

          {/* Right */}
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-lg glass hover:bg-white/5 transition-colors">
              <Bell className="w-4 h-4 text-slate-400" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-primary-500 rounded-full" />
            </button>

            <div className="relative">
              <button onClick={() => setProfileOpen(p => !p)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass hover:bg-white/5 transition-all">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                  <span className="text-xs font-bold text-white">{user?.name?.[0]?.toUpperCase()}</span>
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-slate-200">{user?.name}</p>
                  <p className={`text-[10px] capitalize ${roleColor[user?.role || 'student']}`}>{user?.role}</p>
                </div>
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-48 glass-strong rounded-xl border border-white/10 shadow-xl overflow-hidden z-50">
                    <button onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-4 py-3 text-sm text-red-400 hover:bg-white/5 transition-colors">
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button className="md:hidden p-2 rounded-lg glass" onClick={() => setMenuOpen(m => !m)}>
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} className="md:hidden overflow-hidden pb-4">
              <div className="flex flex-col gap-1 pt-2">
                {navLinks.map(link => (
                  <Link key={link.to} to={link.to} onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-white/5">
                    {link.icon}{link.label}
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}
