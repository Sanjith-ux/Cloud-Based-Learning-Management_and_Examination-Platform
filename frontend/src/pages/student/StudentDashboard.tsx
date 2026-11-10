import { motion } from 'framer-motion';
import { BookOpen, ClipboardList, Trophy, TrendingUp, Clock, ArrowRight, Zap, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

const perfData = [
  { month: 'Jan', score: 72 }, { month: 'Feb', score: 68 }, { month: 'Mar', score: 80 },
  { month: 'Apr', score: 75 }, { month: 'May', score: 88 }, { month: 'Jun', score: 92 },
];

const stats = [
  { label: 'Enrolled Courses', value: '8',   color: 'from-blue-500 to-cyan-500',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20',    icon: <BookOpen className="w-5 h-5" /> },
  { label: 'Exams Taken',      value: '12',  color: 'from-purple-500 to-pink-500',  bg: 'bg-purple-500/10',  border: 'border-purple-500/20',  icon: <ClipboardList className="w-5 h-5" /> },
  { label: 'Avg Score',        value: '84%', color: 'from-emerald-500 to-teal-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: <TrendingUp className="w-5 h-5" /> },
  { label: 'Certificates',     value: '3',   color: 'from-amber-500 to-orange-500', bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   icon: <Trophy className="w-5 h-5" /> },
];

const recentExams = [
  { name: 'Data Structures Final', score: 88, total: 100, date: '2 days ago',  passed: true  },
  { name: 'Web Dev Midterm',        score: 76, total: 100, date: '1 week ago',  passed: true  },
  { name: 'Database Systems Quiz',  score: 45, total: 100, date: '2 weeks ago', passed: false },
];

const upcoming = [
  { name: 'Algorithm Analysis', course: 'Data Structures', date: 'Tomorrow, 10:00 AM', duration: '2 hrs' },
  { name: 'React Final Project', course: 'Web Development', date: 'Dec 15, 2:00 PM',   duration: '3 hrs' },
];

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function StudentDashboard() {
  const { user } = useAuth();

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      {/* Welcome */}
      <motion.div variants={ci} className="relative overflow-hidden glass-strong rounded-2xl p-6 border border-primary-500/20">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-600/10 to-accent-600/10" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-sm mb-1">Good day 👋</p>
            <h1 className="text-2xl font-bold text-white mb-2">{user?.name}</h1>
            <p className="text-slate-400 text-sm">You have 2 upcoming exams this week. Stay focused!</p>
            <div className="flex gap-3 mt-4">
              <Link to="/student/exams" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium transition-colors">
                View Exams <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link to="/student/courses" className="flex items-center gap-2 px-4 py-2 rounded-lg glass border border-white/10 text-slate-300 text-sm hover:bg-white/5 transition-colors">
                Browse Courses
              </Link>
            </div>
          </div>
          <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 4, repeat: Infinity }}
            className="hidden md:block text-8xl">🎓</motion.div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={ci} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <motion.div key={s.label} whileHover={{ y: -2, scale: 1.01 }}
            className={`glass-strong rounded-xl p-4 border ${s.border}`}>
            <div className={`w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center mb-3`}>
              <div className={`bg-gradient-to-br ${s.color} bg-clip-text`}>{s.icon}</div>
            </div>
            <p className="text-2xl font-bold text-white">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Performance Chart */}
        <motion.div variants={ci} className="lg:col-span-2 glass-strong rounded-2xl p-6 border border-white/8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-white">Performance Trend</h2>
              <p className="text-sm text-slate-400">Your exam scores over time</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 glass rounded-lg border border-white/10">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs text-slate-300">Improving ↑</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={perfData}>
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#0ea5e9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" stroke="#64748b" tick={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 12 }} domain={[40, 100]} />
              <Tooltip contentStyle={{ background: 'rgba(15,15,26,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#e2e8f0' }} />
              <Area type="monotone" dataKey="score" stroke="#0ea5e9" strokeWidth={2} fill="url(#scoreGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Upcoming */}
        <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-4">Upcoming Exams</h2>
          <div className="space-y-3">
            {upcoming.map((e, i) => (
              <div key={i} className="glass rounded-xl p-3 border border-white/5">
                <p className="text-sm font-medium text-white">{e.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{e.course}</p>
                <div className="flex items-center gap-1 text-xs text-primary-400 mt-2">
                  <Clock className="w-3 h-3" /> {e.date}
                </div>
                <p className="text-xs text-slate-500 mt-1">Duration: {e.duration}</p>
              </div>
            ))}
          </div>
          <Link to="/student/exams" className="mt-4 w-full flex items-center justify-center gap-2 py-2 glass rounded-lg border border-white/10 text-sm text-slate-300 hover:bg-white/5 transition-colors">
            All Exams <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </motion.div>
      </div>

      {/* Recent Results */}
      <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-white">Recent Results</h2>
          <Link to="/student/results" className="text-sm text-primary-400 hover:text-primary-300">View All</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                {['Exam', 'Score', 'Status', 'Date'].map(h => (
                  <th key={h} className="text-left pb-3 text-xs font-medium text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentExams.map((e, i) => (
                <tr key={i} className="border-b border-white/5 last:border-0">
                  <td className="py-3 text-sm text-white">{e.name}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${e.score >= 50 ? 'bg-green-400' : 'bg-red-400'}`} style={{ width: `${e.score}%` }} />
                      </div>
                      <span className="text-sm text-slate-300">{e.score}/{e.total}</span>
                    </div>
                  </td>
                  <td className="py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${e.passed ? 'bg-green-500/15 text-green-400 border border-green-500/30' : 'bg-red-500/15 text-red-400 border border-red-500/30'}`}>
                      {e.passed ? 'Passed' : 'Failed'}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-400">{e.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
