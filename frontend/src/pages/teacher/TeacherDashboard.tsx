import { motion } from 'framer-motion';
import { BookOpen, Users, ClipboardList, TrendingUp, Plus, ArrowRight, Star, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const stats = [
  { label: 'My Courses',    value: '5',   icon: <BookOpen className="w-5 h-5" />,    color: 'from-blue-500 to-cyan-500',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20' },
  { label: 'Total Students', value: '248', icon: <Users className="w-5 h-5" />,       color: 'from-purple-500 to-pink-500',  bg: 'bg-purple-500/10',  border: 'border-purple-500/20' },
  { label: 'Active Exams',  value: '3',   icon: <ClipboardList className="w-5 h-5" />,color: 'from-amber-500 to-orange-500', bg: 'bg-amber-500/10',   border: 'border-amber-500/20' },
  { label: 'Avg Class Score','value': '76%',icon: <TrendingUp className="w-5 h-5" />, color: 'from-green-500 to-emerald-500', bg: 'bg-green-500/10',  border: 'border-green-500/20' },
];

const examData = [
  { exam: 'DS Final', avg: 78, submissions: 42 },
  { exam: 'Web Mid',  avg: 65, submissions: 38 },
  { exam: 'DB Quiz',  avg: 71, submissions: 45 },
  { exam: 'Algo Test',avg: 82, submissions: 40 },
];

const recentActivity = [
  { text: '42 students submitted "Data Structures Final"', time: '2 hours ago',  type: 'submission' },
  { text: '"Web Dev Midterm" results published',           time: '1 day ago',    type: 'result' },
  { text: '12 new enrollments in "React with TypeScript"', time: '2 days ago',   type: 'enrollment' },
];

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function TeacherDashboard() {
  const { user } = useAuth();
  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={ci} className="relative overflow-hidden glass-strong rounded-2xl p-6 border border-purple-500/20">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 to-pink-600/10" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-sm mb-1">Teacher Dashboard 👨‍🏫</p>
            <h1 className="text-2xl font-bold text-white mb-2">{user?.name}</h1>
            <p className="text-slate-400 text-sm">Manage your courses and examinations</p>
            <div className="flex gap-3 mt-4">
              <Link to="/teacher/courses/create" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors">
                <Plus className="w-3.5 h-3.5" /> New Course
              </Link>
              <Link to="/teacher/exams/create" className="flex items-center gap-2 px-4 py-2 rounded-lg glass border border-white/10 text-slate-300 text-sm hover:bg-white/5 transition-colors">
                <ClipboardList className="w-3.5 h-3.5" /> Create Exam
              </Link>
            </div>
          </div>
          <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 4, repeat: Infinity }} className="hidden md:block text-8xl">📚</motion.div>
        </div>
      </motion.div>

      <motion.div variants={ci} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <motion.div key={s.label} whileHover={{ y: -2, scale: 1.01 }} className={`glass-strong rounded-xl p-4 border ${s.border}`}>
            <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center mb-3`}>
              <div className={`bg-gradient-to-br ${s.color} bg-clip-text text-transparent`}>{s.icon}</div>
            </div>
            <p className="text-2xl font-bold text-white">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        <motion.div variants={ci} className="lg:col-span-2 glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-5">Exam Performance Overview</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={examData} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="exam" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: 'rgba(15,15,26,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#e2e8f0' }} />
              <Bar dataKey="avg" fill="#a855f7" radius={[6, 6, 0, 0]} fillOpacity={0.8} name="Avg Score %" />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {recentActivity.map((a, i) => (
              <div key={i} className="glass rounded-xl p-3 border border-white/5">
                <p className="text-xs text-slate-300 leading-relaxed">{a.text}</p>
                <p className="text-xs text-slate-500 mt-1">{a.time}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Link to="/teacher/courses" className="block">
          <motion.div whileHover={{ y: -2 }} className="glass-strong rounded-xl p-5 border border-white/8 flex items-center justify-between group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-blue-400" />
              </div>
              <div><p className="font-medium text-white">Manage Courses</p><p className="text-xs text-slate-400">5 active courses</p></div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </motion.div>
        </Link>
        <Link to="/teacher/exams" className="block">
          <motion.div whileHover={{ y: -2 }} className="glass-strong rounded-xl p-5 border border-white/8 flex items-center justify-between group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500/10 rounded-lg flex items-center justify-center">
                <ClipboardList className="w-5 h-5 text-amber-400" />
              </div>
              <div><p className="font-medium text-white">Manage Exams</p><p className="text-xs text-slate-400">3 active exams</p></div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </motion.div>
        </Link>
      </div>
    </motion.div>
  );
}
