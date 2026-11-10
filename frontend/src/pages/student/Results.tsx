import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, TrendingUp, CheckCircle, Eye, ClipboardList } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { resultsApi } from '../../api/results';
import { apiErrorMessage } from '../../api/errors';
import type { Submission } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ResultDetail from '../../components/exam/ResultDetail';
import { average, formatDuration, gradeColor, gradeFor } from '../../utils/grades';

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function Results() {
  const [results, setResults] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await resultsApi.getMyResults();
      setResults(response.data.data);
    } catch (requestError) {
      const message = apiErrorMessage(requestError, 'Unable to load your results');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResults();
  }, [loadResults]);

  const avg = average(results.map(r => r.percentage));
  const passed = results.filter(r => r.passed).length;
  const best = results.length ? Math.max(...results.map(r => r.percentage)) : 0;
  // Oldest first for the chart
  const chartData = [...results].reverse();

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">My Results</h1>
        <p className="text-slate-400 text-sm mt-1">View your exam history and scores</p>
      </motion.div>

      {loading ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading results..." /></div>
      ) : error ? (
        <div className="text-center py-16 text-slate-400">
          <p>{error}</p>
          <button onClick={() => void loadResults()} className="mt-3 text-primary-400 hover:text-primary-300">Try again</button>
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>You have not taken any exams yet</p>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <motion.div variants={ci} className="grid sm:grid-cols-3 gap-4">
            {[
              { label: 'Average Score', value: `${avg}%`, icon: <TrendingUp className="w-5 h-5" />, color: 'from-blue-500 to-cyan-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
              { label: 'Exams Passed',  value: `${passed}/${results.length}`, icon: <CheckCircle className="w-5 h-5" />, color: 'from-green-500 to-emerald-500', bg: 'bg-green-500/10', border: 'border-green-500/20' },
              { label: 'Best Score',    value: `${best}%`, icon: <Trophy className="w-5 h-5" />, color: 'from-amber-500 to-orange-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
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
              <BarChart data={chartData} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="exam_title" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ background: 'rgba(15,15,26,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#e2e8f0' }} />
                <Bar dataKey="percentage" name="Score %" radius={[6, 6, 0, 0]}>
                  {chartData.map((r) => (
                    <Cell key={r.id} fill={r.passed ? '#0ea5e9' : '#ef4444'} fillOpacity={0.8} />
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
                    {['Exam', 'Course', 'Score', 'Grade', 'Status', 'Time', 'Date', ''].map(h => (
                      <th key={h} className="text-left pb-3 text-xs font-medium text-slate-400 pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, i) => {
                    const grade = gradeFor(r.percentage);
                    return (
                      <motion.tr key={r.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className="border-b border-white/5 last:border-0 hover:bg-white/2 transition-colors">
                        <td className="py-3 pr-4 text-sm text-white font-medium">{r.exam_title}</td>
                        <td className="py-3 pr-4 text-xs text-slate-400">{r.course_title}</td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${r.passed ? 'bg-green-400' : 'bg-red-400'}`} style={{ width: `${r.percentage}%` }} />
                            </div>
                            <span className="text-sm text-slate-300">{r.score}/{r.total_marks}</span>
                          </div>
                        </td>
                        <td className={`py-3 pr-4 text-sm font-bold ${gradeColor(grade)}`}>{grade}</td>
                        <td className="py-3 pr-4">
                          <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${r.passed ? 'bg-green-500/15 text-green-400 border-green-500/30' : 'bg-red-500/15 text-red-400 border-red-500/30'}`}>
                            {r.passed ? 'Passed' : 'Failed'}
                          </span>
                          {r.needs_review && <span className="ml-1 text-xs text-yellow-400">· marking</span>}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-400">{formatDuration(r.time_taken)}</td>
                        <td className="py-3 pr-4 text-xs text-slate-400">{format(new Date(r.submitted_at), 'PP')}</td>
                        <td className="py-3">
                          <button onClick={() => setOpenId(r.id)} aria-label={`View ${r.exam_title} answers`}
                            className="p-1.5 glass rounded-lg border border-white/10 text-slate-400 hover:text-blue-400 transition-colors">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        </>
      )}

      <AnimatePresence>
        {openId !== null && <ResultDetail resultId={openId} onClose={() => setOpenId(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}
