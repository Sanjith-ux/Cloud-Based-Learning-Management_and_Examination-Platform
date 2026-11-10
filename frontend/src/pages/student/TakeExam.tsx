import { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Send, AlertTriangle, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import SafeExamBrowser from '../../components/exam/SafeExamBrowser';
import ExamTimer from '../../components/exam/ExamTimer';
import QuestionCard from '../../components/exam/QuestionCard';
import ExamNavigation from '../../components/exam/ExamNavigation';
import AnimatedBackground from '../../components/common/AnimatedBackground';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { examsApi } from '../../api/exams';
import { apiErrorMessage } from '../../api/errors';
import type { Exam, Submission } from '../../types';

function MessageScreen({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen relative bg-dark-900 flex items-center justify-center p-4">
      <AnimatedBackground />
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="relative z-10 glass-strong rounded-2xl p-8 max-w-md w-full text-center border border-white/10">
        <h2 className="text-xl font-bold text-white mb-3">{title}</h2>
        <div className="text-slate-400 text-sm space-y-4">{children}</div>
      </motion.div>
    </div>
  );
}

const linkCls = 'inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold text-sm';

export default function TakeExam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, string | number>>({});
  const [currentQ, setCurrentQ] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Submission | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  // Refs so the timer and security callbacks always see the latest values
  const answersRef = useRef(answers);
  const violationsRef = useRef<string[]>([]);
  const startedAtRef = useRef<number | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await examsApi.getById(id!);
        if (!cancelled) setExam(response.data.data);
      } catch (error) {
        if (!cancelled) setLoadError(apiErrorMessage(error, 'Unable to load this exam'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const questions = exam?.questions ?? [];

  const handleAnswer = (answer: string | number) => {
    setAnswers(p => ({ ...p, [questions[currentQ].id]: answer }));
  };

  const handleSubmit = useCallback(async () => {
    if (!exam || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const startedAt = startedAtRef.current ?? Date.now();
      const response = await examsApi.submit(exam.id, {
        answers: Object.entries(answersRef.current).map(([questionId, answer]) => ({
          questionId: Number(questionId),
          answer,
        })),
        timeTaken: Math.round((Date.now() - startedAt) / 1000),
        violations: violationsRef.current,
      });
      setResult(response.data.data);
      toast.success('Exam submitted successfully!');
    } catch (error) {
      submittingRef.current = false;
      toast.error(apiErrorMessage(error, 'Unable to submit the exam. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }, [exam]);

  const handleTimeUp = useCallback(() => {
    toast.error('Time is up! Auto-submitting...');
    void handleSubmit();
  }, [handleSubmit]);

  const handleTerminate = useCallback((violations: string[]) => {
    violationsRef.current = violations;
    toast.error('Exam terminated due to violations. Submitting your answers...');
    void handleSubmit();
  }, [handleSubmit]);

  const handleViolation = useCallback((violations: string[]) => {
    violationsRef.current = violations;
  }, []);

  const handleStart = useCallback(() => {
    startedAtRef.current = Date.now();
  }, []);

  const handleTimeWarning = useCallback((m: number) => {
    toast.error(`⏰ Only ${m} minute(s) left!`, { id: 'time-warn' });
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <LoadingSpinner size="lg" text="Loading exam..." />
    </div>
  );

  if (loadError || !exam) return (
    <MessageScreen title="Exam unavailable">
      <p>{loadError || 'This exam could not be found.'}</p>
      <Link to="/student/exams" className={linkCls}>Back to exams</Link>
    </MessageScreen>
  );

  if (result) return (
    <div className="min-h-screen relative bg-dark-900 flex items-center justify-center p-4">
      <AnimatedBackground />
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="relative z-10 glass-strong rounded-2xl p-10 max-w-md w-full text-center border border-primary-500/20">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, delay: 0.2 }}
          className="mb-6 flex justify-center">
          {result.passed
            ? <CheckCircle className="w-16 h-16 text-green-400" />
            : <XCircle className="w-16 h-16 text-red-400" />}
        </motion.div>
        <h2 className="text-2xl font-bold text-white mb-2">Exam Submitted!</h2>
        <p className="text-4xl font-bold text-white my-4">{result.percentage}%</p>
        <p className="text-slate-400 mb-1">Score: {result.score} / {result.total_marks}</p>
        <p className={`font-semibold mb-4 ${result.passed ? 'text-green-400' : 'text-red-400'}`}>
          {result.passed ? 'Passed' : 'Not passed'}
        </p>
        {result.needs_review && (
          <p className="text-xs text-yellow-300 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-2 mb-4">
            Some written answers will be marked by your teacher, so your score may go up.
          </p>
        )}
        <motion.button whileHover={{ scale: 1.02 }} onClick={() => navigate('/student/results')}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold">
          View Results
        </motion.button>
      </motion.div>
    </div>
  );

  if (exam.submission_id) return (
    <MessageScreen title="Already submitted">
      <p>You have already submitted <span className="text-white">{exam.title}</span>.</p>
      <Link to="/student/results" className={linkCls}>View results</Link>
    </MessageScreen>
  );

  if (exam.status !== 'open') return (
    <MessageScreen title={exam.status === 'upcoming' ? 'Exam not started yet' : 'Exam has ended'}>
      <p className="flex items-center justify-center gap-2">
        <Clock className="w-4 h-4" />
        {exam.status === 'upcoming'
          ? `Opens ${format(new Date(exam.start_time), 'PPp')}`
          : `Closed ${format(new Date(exam.end_time), 'PPp')}`}
      </p>
      <Link to="/student/exams" className={linkCls}>Back to exams</Link>
    </MessageScreen>
  );

  if (!questions.length) return (
    <MessageScreen title="No questions">
      <p>This exam has no questions yet.</p>
      <Link to="/student/exams" className={linkCls}>Back to exams</Link>
    </MessageScreen>
  );

  const answeredCount = Object.keys(answers).length;
  const question = questions[currentQ];

  return (
    <SafeExamBrowser examTitle={exam.title} onStart={handleStart}
      onViolation={handleViolation} onTerminate={handleTerminate}>
      <div className="min-h-screen bg-dark-900 py-6 px-4">
        {/* Header */}
        <div className="max-w-4xl mx-auto mb-6">
          <div className="glass-strong rounded-2xl p-4 border border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold text-white">{exam.title}</h1>
              <p className="text-sm text-slate-400">{exam.description || exam.course_title}</p>
            </div>
            <ExamTimer durationMinutes={exam.duration}
              limitSeconds={(new Date(exam.end_time).getTime() - Date.now()) / 1000}
              onTimeUp={handleTimeUp} onTimeWarning={handleTimeWarning} />
          </div>
        </div>

        <div className="max-w-4xl mx-auto grid lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 space-y-4">
            <AnimatePresence mode="wait">
              <QuestionCard key={question.id}
                question={question} index={currentQ}
                answer={answers[question.id]} onChange={handleAnswer} />
            </AnimatePresence>
            <div className="flex items-center justify-between">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => setCurrentQ(c => Math.max(0, c - 1))} disabled={currentQ === 0}
                className="flex items-center gap-2 px-4 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm disabled:opacity-40">
                <ChevronLeft className="w-4 h-4" /> Previous
              </motion.button>
              <span className="text-sm text-slate-400">{currentQ + 1} / {questions.length}</span>
              {currentQ === questions.length - 1 ? (
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowConfirm(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold glow-blue">
                  Submit <Send className="w-4 h-4" />
                </motion.button>
              ) : (
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentQ(c => Math.min(questions.length - 1, c + 1))}
                  className="flex items-center gap-2 px-4 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm">
                  Next <ChevronRight className="w-4 h-4" />
                </motion.button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <ExamNavigation questions={questions} current={currentQ} answers={answers} onSelect={setCurrentQ} />
            <div className="glass-strong rounded-xl p-4 border border-white/8 text-xs space-y-2">
              {[['Total Marks', exam.total_marks], ['Pass Mark', exam.passing_marks], ['Questions', questions.length], ['Duration', `${exam.duration} min`]].map(([k, v]) => (
                <div key={k as string} className="flex justify-between">
                  <span className="text-slate-500">{k}</span><span className="text-white font-medium">{v}</span>
                </div>
              ))}
            </div>
            <motion.button whileHover={{ scale: 1.02 }} onClick={() => setShowConfirm(true)} disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
              <Send className="w-4 h-4" /> {submitting ? 'Submitting...' : 'Submit Exam'}
            </motion.button>
          </div>
        </div>
      </div>

      {/* Confirm Modal */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[150] p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="glass-strong rounded-2xl p-6 max-w-sm w-full border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="w-6 h-6 text-amber-400" />
                <h3 className="text-lg font-bold text-white">Submit Exam?</h3>
              </div>
              <p className="text-slate-400 text-sm mb-2">
                Answered {answeredCount} of {questions.length} questions. You cannot change your answers after submitting.
              </p>
              {answeredCount < questions.length && (
                <p className="text-yellow-400 text-xs mb-4">
                  ⚠️ {questions.length - answeredCount} question(s) unanswered.
                </p>
              )}
              <div className="flex gap-3 mt-4">
                <button onClick={() => setShowConfirm(false)}
                  className="flex-1 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm">Cancel</button>
                <motion.button whileHover={{ scale: 1.02 }} disabled={submitting}
                  onClick={() => { setShowConfirm(false); void handleSubmit(); }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold disabled:opacity-60">
                  {submitting ? 'Submitting...' : 'Confirm'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </SafeExamBrowser>
  );
}
