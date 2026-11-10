import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { TrendingUp, Award, Target, Zap, BarChart3 } from 'lucide-react';
import { format, parse } from 'date-fns';
import toast from 'react-hot-toast';
import { resultsApi } from '../../api/results';
import { apiErrorMessage } from '../../api/errors';
import type { PerformanceData, Submission } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { average, gradeFor } from '../../utils/grades';

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

// Average percentage per course, used as "subjects"
function bySubject(results: Submission[]) {
  const groups = new Map<string, number[]>();
  for (const r of results) groups.set(r.course_title, [...(groups.get(r.course_title) ?? []), r.percentage]);
  return [...groups.entries()]
    .map(([subject, scores]) => ({ subject, score: average(scores) }))
    .sort((a, b) => b.score - a.score);
}

export default function Performance() {
  const [results, setResults] = useState<Submission[]>([]);
  const [trend, setTrend] = useState<PerformanceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [resultsResponse, performanceResponse] = await Promise.all([
        resultsApi.getMyResults(),
        resultsApi.getPerformance(),
      ]);
      setResults(resultsResponse.data.data);
      setTrend(performanceResponse.data.data.map((p) => ({
        ...p,
        month: format(parse(p.month, 'yyyy-MM', new Date()), 'MMM yyyy'),
      })));
    } catch (requestError) {
      const message = apiErrorMessage(requestError, 'Unable to load your performance');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const subjects = bySubject(results);
  const passed = results.filter((r) => r.passed).length;

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">Performance Analytics</h1>
        <p className="text-slate-400 text-sm mt-1">Detailed breakdown of your academic performance</p>
      </motion.div>

      {loading ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading performance..." /></div>
      ) : error ? (
        <div className="text-center py-16 text-slate-400">
          <p>{error}</p>
          <button onClick={() => void load()} className="mt-3 text-primary-400 hover:text-primary-300">Try again</button>
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>Take an exam to see your performance here</p>
        </div>
      ) : (
        <>
          <motion.div variants={ci} className="grid sm:grid-cols-4 gap-4">
            {[
              { label: 'Overall Avg',  value: `${average(results.map((r) => r.percentage))}%`, icon: <TrendingUp className="w-4 h-4" />, color: 'text-blue-400', bg: 'bg-blue-500/10' },
              { label: 'Top Subject',  value: subjects[0]?.subject ?? '-', icon: <Zap className="w-4 h-4" />, color: 'text-amber-400', bg: 'bg-amber-500/10' },
              { label: 'Exams Passed', value: `${passed}/${results.length}`, icon: <Target className="w-4 h-4" />, color: 'text-green-400', bg: 'bg-green-500/10' },
              { label: 'Exams Taken',  value: String(results.length), icon: <Award className="w-4 h-4" />, color: 'text-purple-400', bg: 'bg-purple-500/10' },
            ].map(s => (
              <motion.div key={s.label} whileHover={{ y: -2 }} className="glass-strong rounded-xl p-4 border border-white/8">
                <div className={`w-9 h-9 ${s.bg} rounded-lg flex items-center justify-center mb-3 ${s.color}`}>{s.icon}</div>
                <p className="text-xl font-bold text-white truncate">{s.value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
              </motion.div>
            ))}
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-6">
            <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
              <h2 className="text-lg font-semibold text-white mb-4">Subject Performance</h2>
              {subjects.length >= 3 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <RadarChart data={subjects}>
                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <Radar dataKey="score" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.2} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-slate-500 py-20 text-center">The radar chart appears once you have results in 3 or more courses.</p>
              )}
            </motion.div>

            <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
              <h2 className="text-lg font-semibold text-white mb-4">Score vs Class Average</h2>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#64748b" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 12 }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ background: 'rgba(15,15,26,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#e2e8f0' }} />
                  <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
                  <Line type="monotone" dataKey="score" stroke="#0ea5e9" strokeWidth={2} dot={{ fill: '#0ea5e9', r: 4 }} name="Your Score" />
                  <Line type="monotone" dataKey="average" stroke="#d946ef" strokeWidth={2} strokeDasharray="5 5" dot={{ fill: '#d946ef', r: 3 }} name="Class Avg" />
                </LineChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          {/* Subject breakdown */}
          <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
            <h2 className="text-lg font-semibold text-white mb-5">Subject Breakdown</h2>
            <div className="space-y-3">
              {subjects.map(s => (
                <div key={s.subject} className="flex items-center gap-4">
                  <span className="text-sm text-slate-300 w-40 flex-shrink-0 truncate">{s.subject}</span>
                  <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                    <motion.div className={`h-full rounded-full ${s.score >= 80 ? 'bg-green-400' : s.score >= 60 ? 'bg-blue-400' : 'bg-red-400'}`}
                      initial={{ width: 0 }} animate={{ width: `${s.score}%` }} transition={{ delay: 0.3, duration: 0.7 }} />
                  </div>
                  <span className="text-sm font-semibold text-white w-12 text-right">{s.score}%</span>
                  <span className={`text-xs w-8 font-bold ${s.score >= 80 ? 'text-green-400' : s.score >= 60 ? 'text-blue-400' : 'text-red-400'}`}>
                    {gradeFor(s.score)}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}
