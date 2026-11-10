import { motion } from 'framer-motion';
import { Trophy, TrendingUp, CheckCircle, XCircle, Clock, BookOpen } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Link } from 'react-router-dom';

const results = [
  { _id: 'r1', exam: 'Data Structures Final', course: 'DSA', score: 88, total: 100, passed: true,  percentage: 88, grade: 'A',  date: '2026-09-27', duration: '48 min' },
  { _id: 'r2', exam: 'Web Dev Midterm',        course: 'WD',  score: 76, total: 100, passed: true,  percentage: 76, grade: 'B',  date: '2026-09-20', duration: '35 min' },
  { _id: 'r3', exam: 'Database Quiz',          course: 'DB',  score: 45, total: 100, passed: false, percentage: 45, grade: 'F',  date: '2026-09-15', duration: '28 min' },
  { _id: 'r4', exam: 'Algorithms Test',        course: 'DSA', score: 92, total: 100, passed: true,  percentage: 92, grade: 'A+', date: '2026-09-10', duration: '52 min' },
  { _id: 'r5', exam: 'React Components Quiz',  course: 'WD',  score: 80, total: 100, passed: true,  percentage: 80, grade: 'A',  date: '2026-09-05', duration: '40 min' },
];

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const gradeColor = (g: string) =>
  g.startsWith('A') ? 'text-green-400' : g === 'B' ? 'text-blue-400' : g === 'C' ? 'text-yellow-400' : 'text-red-400';

export default function Results() {
  const avg = Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length);
  const passed = results.filter(r => r.passed).length;

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">My Results</h1>
        <p className="text-slate-400 text-sm mt-1">View your exam history and scores</p>
      </motion.div>

      {/* Summary Cards */}
      <motion.div variants={ci} className="grid sm:grid-cols-3 gap-4">
        {[
          { label: 'Average Score', value: `${avg}%`, icon: <TrendingUp className="w-5 h-5" />, color: 'from-blue-500 to-cyan-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
          { label: 'Exams Passed',  value: `${passed}/${results.length}`, icon: <CheckCircle className="w-5 h-5" />, color: 'from-green-500 to-emerald-500', bg: 'bg-green-500/10', border: 'border-green-500/20' },
          { label: 'Best Score',    value: `${Math.max(...results.map(r => r.percentage))}%`, icon: <Trophy className="w-5 h-5" />, color: 'from-amber-500 to-orange-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
        ].map(s => (
          <motion.div key={s.label} whileHover={{ y: -2 }} className={`glass-strong rounded-xl p-5 border ${s.border}`}>
            <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center mb-3`}>
              <div className={`bg-gradient-to-br ${s.color} bg-clip-text text-transparent`}>{s.icon}</div>
            </div>
            <p className="text-2xl font-bold text-white">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Bar Chart */}
      <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
        <h2 className="text-lg font-semibold text-white mb-5">Score Overview</h2>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={results} barSize={32}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="exam" stroke="#64748b" tick={{ fontSize: 10 }} />
            <YAxis stroke="#64748b" tick={{ fontSize: 11 }} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: 'rgba(15,15,26,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#e2e8f0' }} />
            <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
              {results.map((r, i) => (
                <Cell key={i} fill={r.passed ? '#0ea5e9' : '#ef4444'} fillOpacity={0.8} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-primary-500/80" />Passed</span>
          <span className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-red-500/80" />Failed</span>
        </div>
      </motion.div>

      {/* Results Table */}
      <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
        <h2 className="text-lg font-semibold text-white mb-5">Exam History</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                {['Exam', 'Course', 'Score', 'Grade', 'Status', 'Duration', 'Date'].map(h => (
                  <th key={h} className="text-left pb-3 text-xs font-medium text-slate-400 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => (
                <motion.tr key={r._id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                  className="border-b border-white/5 last:border-0 hover:bg-white/2 transition-colors">
                  <td className="py-3 pr-4 text-sm text-white font-medium">{r.exam}</td>
                  <td className="py-3 pr-4 text-xs text-slate-400">{r.course}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${r.passed ? 'bg-green-400' : 'bg-red-400'}`} style={{ width: `${r.percentage}%` }} />
                      </div>
                      <span className="text-sm text-slate-300">{r.score}/{r.total}</span>
                    </div>
                  </td>
                  <td className={`py-3 pr-4 text-sm font-bold ${gradeColor(r.grade)}`}>{r.grade}</td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${r.passed ? 'bg-green-500/15 text-green-400 border-green-500/30' : 'bg-red-500/15 text-red-400 border-red-500/30'}`}>
                      {r.passed ? 'Passed' : 'Failed'}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-400">{r.duration}</td>
                  <td className="py-3 text-xs text-slate-400">{r.date}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
