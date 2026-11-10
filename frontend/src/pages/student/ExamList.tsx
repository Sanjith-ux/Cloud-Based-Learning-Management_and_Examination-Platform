import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Clock, BookOpen, AlertTriangle, ArrowRight, CheckCircle, Lock, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { examsApi } from '../../api/exams';
import { apiErrorMessage } from '../../api/errors';
import type { Exam } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function ExamList() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await examsApi.getAll();
      setExams(response.data.data);
    } catch (requestError) {
      const message = apiErrorMessage(requestError, 'Unable to load your exams');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  const available = exams.filter((e) => e.status === 'open' && !e.submission_id);
  const upcoming = exams
    .filter((e) => e.status === 'upcoming')
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  const finished = exams.filter((e) => e.submission_id || e.status === 'closed');

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">Examinations</h1>
        <p className="text-slate-400 text-sm mt-1">Exams in the courses you are enrolled in</p>
      </motion.div>

      {/* Warning Banner */}
      <motion.div variants={ci} className="glass-strong rounded-2xl p-4 border border-yellow-500/20 bg-yellow-500/5">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-yellow-300">Safe Exam Mode</p>
            <p className="text-xs text-slate-400 mt-0.5">
              When you start an exam, it will enter fullscreen mode. Tab switching, copy-paste, and AI tools are monitored and blocked.
              3 violations will auto-terminate your exam.
            </p>
          </div>
        </div>
      </motion.div>

      {loading ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading exams..." /></div>
      ) : error ? (
        <div className="text-center py-16 text-slate-400">
          <p>{error}</p>
          <button onClick={() => void loadExams()} className="mt-3 text-primary-400 hover:text-primary-300">Try again</button>
        </div>
      ) : (
        <>
          {/* Available */}
          <motion.div variants={ci}>
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" /> Available Now
            </h2>
            <div className="space-y-4">
              {available.map(exam => (
                <motion.div key={exam.id} whileHover={{ y: -2 }}
                  className="glass-strong rounded-2xl p-5 border border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                      <ClipboardList className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{exam.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                        <BookOpen className="w-3 h-3" /> {exam.course_title}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                        <span><Clock className="w-3 h-3 inline mr-1" />{exam.duration} min</span>
                        <span>{exam.question_count} questions</span>
                        <span>{exam.total_marks} marks</span>
                        <span>Pass: {exam.passing_marks}</span>
                      </div>
                      <p className="text-xs text-amber-400/80 mt-1">
                        Closes {formatDistanceToNow(new Date(exam.end_time), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Link to={`/student/exams/${exam.id}/take`}>
                      <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold glow-blue hover:from-primary-500 hover:to-accent-500 transition-all">
                        Start Exam <ArrowRight className="w-4 h-4" />
                      </motion.span>
                    </Link>
                  </div>
                </motion.div>
              ))}
              {available.length === 0 && (
                <p className="text-slate-500 text-sm text-center py-8">No exams available right now</p>
              )}
            </div>
          </motion.div>

          {/* Upcoming */}
          <motion.div variants={ci}>
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" /> Upcoming
            </h2>
            <div className="space-y-3">
              {upcoming.map(exam => (
                <motion.div key={exam.id} whileHover={{ y: -1 }}
                  className="glass rounded-xl p-4 border border-white/8 flex items-center gap-4 opacity-75">
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0">
                    <Lock className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-slate-300">{exam.title}</h3>
                    <p className="text-xs text-slate-500">{exam.course_title}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-primary-400">Starts {formatDistanceToNow(new Date(exam.start_time), { addSuffix: true })}</p>
                    <p className="text-xs text-slate-500">{exam.duration} min · {exam.question_count} questions</p>
                  </div>
                </motion.div>
              ))}
              {upcoming.length === 0 && (
                <p className="text-slate-500 text-sm text-center py-4">No upcoming exams</p>
              )}
            </div>
          </motion.div>

          {/* Completed / missed */}
          {finished.length > 0 && (
            <motion.div variants={ci}>
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-400" /> Completed
              </h2>
              <div className="space-y-3">
                {finished.map(exam => (
                  <div key={exam.id} className="glass rounded-xl p-4 border border-white/8 flex items-center gap-4">
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-slate-300">{exam.title}</h3>
                      <p className="text-xs text-slate-500">{exam.course_title}</p>
                    </div>
                    {exam.submission_id ? (
                      <Link to="/student/results"
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-xs">
                        <CheckCircle className="w-3.5 h-3.5" /> Submitted · View result
                      </Link>
                    ) : (
                      <span className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                        <XCircle className="w-3.5 h-3.5" /> Missed
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}
