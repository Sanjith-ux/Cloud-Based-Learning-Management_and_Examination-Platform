import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Users, CheckCircle, XCircle, Eye, ClipboardList, AlertTriangle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { examsApi } from '../../api/exams';
import { apiErrorMessage } from '../../api/errors';
import type { Exam, Submission } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ResultDetail from '../../components/exam/ResultDetail';
import { average, formatDuration, gradeColor, gradeFor } from '../../utils/grades';

const cv = { hidden:{opacity:0}, show:{opacity:1,transition:{staggerChildren:0.08}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

const BUCKETS = [[0, 40], [41, 50], [51, 60], [61, 70], [71, 80], [81, 90], [91, 100]];

function distribution(submissions: Submission[]) {
  return BUCKETS.map(([low, high]) => ({
    range: `${low}-${high}`,
    count: submissions.filter((s) => {
      const p = Math.round(s.percentage);
      return p >= low && p <= high;
    }).length,
  }));
}

export default function ViewResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  const selectedId = Number(searchParams.get('examId')) || null;
  const selectedExam = exams.find((e) => e.id === selectedId) ?? null;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await examsApi.getAll();
        if (cancelled) return;
        const list = response.data.data;
        setExams(list);
        // Default to the exam with the most recent activity that has submissions
        if (!searchParams.get('examId') && list.length) {
          const first = list.find((e) => e.submission_count > 0) ?? list[0];
          setSearchParams({ examId: String(first.id) }, { replace: true });
        }
      } catch (requestError) {
        if (!cancelled) setError(apiErrorMessage(requestError, 'Unable to load your exams'));
      } finally {
        if (!cancelled) setLoadingExams(false);
      }
    })();
    return () => { cancelled = true; };
    // Only on first load; later changes to examId are handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSubmissions = useCallback(async (examId: number) => {
    setLoadingSubmissions(true);
    try {
      const response = await examsApi.getSubmissions(examId);
      setSubmissions(response.data.data);
    } catch (requestError) {
      setSubmissions([]);
      toast.error(apiErrorMessage(requestError, 'Unable to load submissions'));
    } finally {
      setLoadingSubmissions(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) void loadSubmissions(selectedId);
  }, [selectedId, loadSubmissions]);

  const avg = average(submissions.map(s => s.percentage));
  const passed = submissions.filter(s => s.passed).length;
  const toReview = submissions.filter(s => s.needs_review).length;

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Exam Results</h1>
          <p className="text-slate-400 text-sm mt-1">View student performance for your exams</p>
        </div>
        {exams.length > 0 && (
          <select value={selectedId ?? ''} onChange={(e) => setSearchParams({ examId: e.target.value })}
            aria-label="Select exam"
            className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary-500/60 cursor-pointer min-w-[16rem]">
            {exams.map((e) => (
              <option key={e.id} value={e.id}>{e.title} · {e.course_title} ({e.submission_count})</option>
            ))}
          </select>
        )}
      </motion.div>

      {loadingExams ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading exams..." /></div>
      ) : error ? (
        <p className="text-center py-16 text-slate-400">{error}</p>
      ) : exams.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No exams yet. <Link to="/teacher/exams/create" className="text-primary-400 hover:text-primary-300">Create one</Link></p>
        </div>
      ) : (
        <>
          <motion.div variants={ci} className="grid sm:grid-cols-3 gap-4">
            {[
              { label:'Average Score', value:`${avg}%`, icon:<TrendingUp className="w-5 h-5"/>, color:'from-blue-500 to-cyan-500', bg:'bg-blue-500/10', border:'border-blue-500/20' },
              { label:'Pass Rate',     value:`${passed}/${submissions.length}`, icon:<CheckCircle className="w-5 h-5"/>, color:'from-green-500 to-emerald-500', bg:'bg-green-500/10', border:'border-green-500/20' },
              { label:'Submissions',   value:String(submissions.length), icon:<Users className="w-5 h-5"/>, color:'from-purple-500 to-pink-500', bg:'bg-purple-500/10', border:'border-purple-500/20' },
            ].map(s=>(
              <motion.div key={s.label} whileHover={{y:-2}} className={`glass-strong rounded-xl p-4 border ${s.border}`}>
                <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center mb-3`}>
                  <div className={`bg-gradient-to-br ${s.color} bg-clip-text text-transparent`}>{s.icon}</div>
                </div>
                <p className="text-2xl font-bold text-white">{s.value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
              </motion.div>
            ))}
          </motion.div>

          {toReview > 0 && (
            <div className="glass-strong rounded-xl p-3 border border-yellow-500/30 bg-yellow-500/5 flex items-center gap-2 text-sm text-yellow-200">
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
              {toReview} submission(s) have written answers with no expected answer. Open them to read the answers.
            </div>
          )}

          <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
            <h2 className="text-lg font-semibold text-white mb-4">Score Distribution (%)</h2>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={distribution(submissions)} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
                <XAxis dataKey="range" stroke="#64748b" tick={{fontSize:11}}/>
                <YAxis stroke="#64748b" tick={{fontSize:11}} allowDecimals={false}/>
                <Tooltip contentStyle={{background:'rgba(15,15,26,0.95)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'10px',color:'#e2e8f0'}}/>
                <Bar dataKey="count" fill="#0ea5e9" radius={[4,4,0,0]} fillOpacity={0.8} name="Students"/>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
            <h2 className="text-lg font-semibold text-white mb-5">
              Student Submissions{selectedExam ? ` · ${selectedExam.title}` : ''}
            </h2>
            {loadingSubmissions ? (
              <div className="py-10 flex justify-center"><LoadingSpinner text="Loading submissions..." /></div>
            ) : submissions.length === 0 ? (
              <p className="text-center py-10 text-slate-500 text-sm">No submissions for this exam yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/5">
                      {['Student','Score','Grade','Status','Violations','Time','Date',''].map(h=>(
                        <th key={h} className="text-left pb-3 text-xs font-medium text-slate-400 pr-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((r,i)=>{
                      const grade = gradeFor(r.percentage);
                      return (
                        <motion.tr key={r.id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*0.05}}
                          className="border-b border-white/5 last:border-0 hover:bg-white/2 transition-colors">
                          <td className="py-3 pr-4">
                            <p className="text-sm text-white font-medium">{r.student_name}</p>
                            <p className="text-xs text-slate-500">{r.student_email}</p>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2">
                              <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                <div className={`h-full rounded-full ${r.passed?'bg-green-400':'bg-red-400'}`} style={{width:`${r.percentage}%`}}/>
                              </div>
                              <span className="text-sm text-slate-300">{r.score}/{r.total_marks}</span>
                            </div>
                          </td>
                          <td className={`py-3 pr-4 font-bold text-sm ${gradeColor(grade)}`}>{grade}</td>
                          <td className="py-3 pr-4">
                            <span className={`text-xs px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 w-fit ${r.passed?'bg-green-500/15 text-green-400 border-green-500/30':'bg-red-500/15 text-red-400 border-red-500/30'}`}>
                              {r.passed ? <CheckCircle className="w-3 h-3"/> : <XCircle className="w-3 h-3"/>}
                              {r.passed?'Pass':'Fail'}
                            </span>
                            {r.needs_review && <span className="text-xs text-yellow-400">needs review</span>}
                          </td>
                          <td className={`py-3 pr-4 text-xs ${r.violations.length ? 'text-red-400' : 'text-slate-500'}`} title={r.violations.join(', ')}>
                            {r.violations.length}
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-400">{formatDuration(r.time_taken)}</td>
                          <td className="py-3 pr-4 text-xs text-slate-400">{format(new Date(r.submitted_at), 'PP p')}</td>
                          <td className="py-3">
                            <button onClick={() => setOpenId(r.id)} aria-label={`View ${r.student_name}'s answers`}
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
            )}
          </motion.div>
        </>
      )}

      <AnimatePresence>
        {openId !== null && <ResultDetail resultId={openId} showStudent onClose={() => setOpenId(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}
