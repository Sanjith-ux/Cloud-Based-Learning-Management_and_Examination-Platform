import { motion } from 'framer-motion';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { TrendingUp, Award, Target, Zap } from 'lucide-react';

const radarData = [
  { subject: 'DSA',       score: 88 }, { subject: 'Web Dev',    score: 82 },
  { subject: 'Database',  score: 60 }, { subject: 'Algorithms', score: 92 },
  { subject: 'Networks',  score: 74 }, { subject: 'OS',         score: 70 },
];

const trendData = [
  { month: 'Apr', score: 72, avg: 68 }, { month: 'May', score: 78, avg: 70 },
  { month: 'Jun', score: 80, avg: 72 }, { month: 'Jul', score: 75, avg: 71 },
  { month: 'Aug', score: 88, avg: 73 }, { month: 'Sep', score: 92, avg: 75 },
];

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function Performance() {
  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">Performance Analytics</h1>
        <p className="text-slate-400 text-sm mt-1">Detailed breakdown of your academic performance</p>
      </motion.div>

      <motion.div variants={ci} className="grid sm:grid-cols-4 gap-4">
        {[
          { label: 'Overall Avg',   value: '82%', icon: <TrendingUp className="w-4 h-4" />, color: 'text-blue-400',  bg: 'bg-blue-500/10' },
          { label: 'Top Subject',   value: 'Algorithms', icon: <Zap className="w-4 h-4" />,        color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'Exams Passed',  value: '8/10', icon: <Target className="w-4 h-4" />,     color: 'text-green-400', bg: 'bg-green-500/10' },
          { label: 'Certificates',  value: '3',    icon: <Award className="w-4 h-4" />,      color: 'text-purple-400',bg: 'bg-purple-500/10' },
        ].map(s => (
          <motion.div key={s.label} whileHover={{ y: -2 }} className="glass-strong rounded-xl p-4 border border-white/8">
            <div className={`w-9 h-9 ${s.bg} rounded-lg flex items-center justify-center mb-3 ${s.color}`}>{s.icon}</div>
            <p className="text-xl font-bold text-white">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-4">Subject Performance</h2>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(255,255,255,0.1)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Radar dataKey="score" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.2} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-4">Score vs Class Average</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" stroke="#64748b" tick={{ fontSize: 12 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 12 }} domain={[40, 100]} />
              <Tooltip contentStyle={{ background: 'rgba(15,15,26,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#e2e8f0' }} />
              <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
              <Line type="monotone" dataKey="score" stroke="#0ea5e9" strokeWidth={2} dot={{ fill: '#0ea5e9', r: 4 }} name="Your Score" />
              <Line type="monotone" dataKey="avg"   stroke="#d946ef" strokeWidth={2} strokeDasharray="5 5" dot={{ fill: '#d946ef', r: 3 }} name="Class Avg" />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Subject breakdown */}
      <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
        <h2 className="text-lg font-semibold text-white mb-5">Subject Breakdown</h2>
        <div className="space-y-3">
          {radarData.map(s => (
            <div key={s.subject} className="flex items-center gap-4">
              <span className="text-sm text-slate-300 w-28 flex-shrink-0">{s.subject}</span>
              <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                <motion.div className={`h-full rounded-full ${s.score >= 80 ? 'bg-green-400' : s.score >= 60 ? 'bg-blue-400' : 'bg-red-400'}`}
                  initial={{ width: 0 }} animate={{ width: `${s.score}%` }} transition={{ delay: 0.3, duration: 0.7 }} />
              </div>
              <span className="text-sm font-semibold text-white w-12 text-right">{s.score}%</span>
              <span className={`text-xs w-8 font-bold ${s.score >= 80 ? 'text-green-400' : s.score >= 60 ? 'text-blue-400' : 'text-red-400'}`}>
                {s.score >= 80 ? 'A' : s.score >= 60 ? 'B' : 'F'}
              </span>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
