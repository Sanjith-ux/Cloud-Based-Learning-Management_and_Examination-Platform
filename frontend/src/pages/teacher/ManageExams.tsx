import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ClipboardList, Clock, Users, ToggleLeft, ToggleRight, Trash2, Eye, Edit } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import { examsApi } from '../../api/exams';
import { apiErrorMessage } from '../../api/errors';
import type { Exam } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const cv = { hidden:{opacity:0}, show:{opacity:1,transition:{staggerChildren:0.08}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

const statusText: Record<Exam['status'], (e: Exam) => string> = {
  upcoming: (e) => `Starts ${formatDistanceToNow(new Date(e.start_time), { addSuffix: true })}`,
  open:     (e) => `Ends ${formatDistanceToNow(new Date(e.end_time), { addSuffix: true })}`,
  closed:   (e) => `Ended ${formatDistanceToNow(new Date(e.end_time), { addSuffix: true })}`,
};

export default function ManageExams() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);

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

  const togglePublish = async (exam: Exam) => {
    setActionId(exam.id);
    try {
      const response = await examsApi.setPublished(exam.id, !exam.published);
      setExams(current => current.map(e => e.id === exam.id ? response.data.data : e));
      toast.success(response.data.data.published ? 'Exam published' : 'Exam moved back to draft');
    } catch (requestError) {
      toast.error(apiErrorMessage(requestError, 'Unable to update exam status'));
    } finally {
      setActionId(null);
    }
  };

  const deleteExam = async (id: number) => {
    setActionId(id);
    try {
      await examsApi.delete(id);
      setExams(current => current.filter(e => e.id !== id));
      setDeleteId(null);
      toast.success('Exam deleted');
    } catch (requestError) {
      toast.error(apiErrorMessage(requestError, 'Unable to delete exam'));
    } finally {
      setActionId(null);
    }
  };

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Manage Exams</h1>
          <p className="text-slate-400 text-sm mt-1">Create and manage examinations</p>
        </div>
        <Link to="/teacher/exams/create">
          <motion.span whileHover={{scale:1.03}} whileTap={{scale:0.97}}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold glow-blue">
            <Plus className="w-4 h-4" /> Create Exam
          </motion.span>
        </Link>
      </motion.div>

      {loading ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading your exams..." /></div>
      ) : error ? (
        <div className="text-center py-16 text-slate-400">
          <p>{error}</p>
          <button onClick={() => void loadExams()} className="mt-3 text-primary-400 hover:text-primary-300">Try again</button>
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>You have not created any exams yet</p>
        </div>
      ) : (
        <motion.div variants={ci} className="grid gap-4">
          {exams.map((exam, i) => (
            <motion.div key={exam.id} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*0.07}}
              className="glass-strong rounded-2xl p-5 border border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0">
                  <ClipboardList className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">{exam.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Course: {exam.course_title}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                    <span><Clock className="w-3 h-3 inline mr-1" />{exam.duration} min</span>
                    <span>{exam.question_count} questions · {exam.total_marks} marks</span>
                    <span><Users className="w-3 h-3 inline mr-1" />{exam.submission_count} submitted</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{statusText[exam.status](exam)}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={() => void togglePublish(exam)} disabled={actionId === exam.id}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all disabled:opacity-50 ${exam.published ? 'border-green-500/40 bg-green-500/10 text-green-400' : 'border-white/10 glass text-slate-400'}`}>
                  {exam.published ? <><ToggleRight className="w-3.5 h-3.5"/>Published</> : <><ToggleLeft className="w-3.5 h-3.5"/>Draft</>}
                </button>
                <Link to={`/teacher/results?examId=${exam.id}`} aria-label={`View results for ${exam.title}`}
                  className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-blue-400 transition-colors"><Eye className="w-4 h-4"/></Link>
                <Link to={`/teacher/exams/${exam.id}/edit`} aria-label={`Edit ${exam.title}`}
                  className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-amber-400 transition-colors"><Edit className="w-4 h-4"/></Link>
                <button onClick={() => setDeleteId(exam.id)} aria-label={`Delete ${exam.title}`}
                  className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-red-400 transition-colors"><Trash2 className="w-4 h-4"/></button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      <AnimatePresence>
        {deleteId !== null && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{scale:0.9}} animate={{scale:1}} exit={{scale:0.9}}
              className="glass-strong rounded-2xl p-6 max-w-sm w-full border border-red-500/30">
              <h3 className="text-lg font-bold text-white mb-2">Delete Exam?</h3>
              <p className="text-slate-400 text-sm mb-5">The exam and its questions are deleted. Exams that students have already submitted cannot be deleted.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)} disabled={actionId !== null}
                  className="flex-1 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm disabled:opacity-50">Cancel</button>
                <button onClick={() => void deleteExam(deleteId)} disabled={actionId !== null}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors disabled:opacity-50">
                  {actionId === deleteId ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
