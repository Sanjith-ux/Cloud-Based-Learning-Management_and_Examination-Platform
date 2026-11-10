import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Send, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import SafeExamBrowser from '../../components/exam/SafeExamBrowser';
import ExamTimer from '../../components/exam/ExamTimer';
import QuestionCard from '../../components/exam/QuestionCard';
import ExamNavigation from '../../components/exam/ExamNavigation';
import AnimatedBackground from '../../components/common/AnimatedBackground';
import type { Exam } from '../../types';

const MOCK_EXAM: Exam = {
  _id: '1', title: 'Data Structures — Final Examination',
  description: 'Arrays, linked lists, trees, graphs, and sorting algorithms.',
  duration: 60, totalMarks: 60, passingMarks: 30,
  startTime: new Date().toISOString(), endTime: new Date(Date.now() + 3600000).toISOString(),
  isPublished: true,
  course: { _id: '1', title: 'Data Structures & Algorithms' } as any,
  createdBy: { _id: '1', name: 'Dr. Smith' } as any,
  questions: [
    { _id: 'q1', text: 'What is the time complexity of binary search?', type: 'mcq', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], correctAnswer: 1, marks: 10 },
    { _id: 'q2', text: 'A stack follows LIFO (Last In, First Out) principle.', type: 'true-false', correctAnswer: 'True', marks: 10 },
    { _id: 'q3', text: 'Which data structure is based on nodes and pointers?', type: 'mcq', options: ['Array', 'Linked List', 'Hash Table', 'Stack'], correctAnswer: 1, marks: 10 },
    { _id: 'q4', text: 'What is the space complexity of merge sort?', type: 'mcq', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], correctAnswer: 2, marks: 10 },
    { _id: 'q5', text: 'Explain the difference between a stack and a queue.', type: 'short', correctAnswer: '', marks: 20 },
  ],
};

export default function TakeExam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exam] = useState<Exam>(MOCK_EXAM);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [currentQ, setCurrentQ] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleAnswer = (answer: string | number) => {
    setAnswers(p => ({ ...p, [exam.questions[currentQ]._id]: answer }));
  };

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1500));
    setSubmitted(true);
    setSubmitting(false);
    toast.success('Exam submitted successfully!');
  }, []);

  const handleTimeUp = useCallback(() => {
    toast.error('Time is up! Auto-submitting...');
    handleSubmit();
  }, [handleSubmit]);

  if (submitted) return (
    <div className="min-h-screen relative bg-dark-900 flex items-center justify-center">
      <AnimatedBackground />
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="relative z-10 glass-strong rounded-2xl p-10 max-w-md text-center border border-primary-500/20">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, delay: 0.2 }}
          className="text-7xl mb-6">🎉</motion.div>
        <h2 className="text-2xl font-bold text-white mb-3">Exam Submitted!</h2>
        <p className="text-slate-400 mb-2">Your answers have been recorded successfully.</p>
        <p className="text-sm text-slate-500 mb-6">
          Answered: {Object.keys(answers).length}/{exam.questions.length} questions
        </p>
        <motion.button whileHover={{ scale: 1.02 }} onClick={() => navigate('/student/results')}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold">
          View Results
        </motion.button>
      </motion.div>
    </div>
  );

  return (
    <SafeExamBrowser examTitle={exam.title}
      onTerminate={() => { toast.error('Exam terminated due to violations'); navigate('/student/exams'); }}>
      <div className="min-h-screen bg-dark-900 py-6 px-4">
        {/* Header */}
        <div className="max-w-4xl mx-auto mb-6">
          <div className="glass-strong rounded-2xl p-4 border border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold text-white">{exam.title}</h1>
              <p className="text-sm text-slate-400">{exam.description}</p>
            </div>
            <ExamTimer durationMinutes={exam.duration} onTimeUp={handleTimeUp}
              onTimeWarning={m => toast.error(`⏰ Only ${m} minute(s) left!`, { id: 'time-warn' })} />
          </div>
        </div>

        <div className="max-w-4xl mx-auto grid lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 space-y-4">
            <AnimatePresence mode="wait">
              <QuestionCard key={exam.questions[currentQ]._id}
                question={exam.questions[currentQ]} index={currentQ}
                answer={answers[exam.questions[currentQ]._id]} onChange={handleAnswer} />
            </AnimatePresence>
            <div className="flex items-center justify-between">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => setCurrentQ(c => Math.max(0, c - 1))} disabled={currentQ === 0}
                className="flex items-center gap-2 px-4 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm disabled:opacity-40">
                <ChevronLeft className="w-4 h-4" /> Previous
              </motion.button>
              <span className="text-sm text-slate-400">{currentQ + 1} / {exam.questions.length}</span>
              {currentQ === exam.questions.length - 1 ? (
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowConfirm(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold glow-blue">
                  Submit <Send className="w-4 h-4" />
                </motion.button>
              ) : (
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentQ(c => Math.min(exam.questions.length - 1, c + 1))}
                  className="flex items-center gap-2 px-4 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm">
                  Next <ChevronRight className="w-4 h-4" />
                </motion.button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <ExamNavigation questions={exam.questions} current={currentQ} answers={answers} onSelect={setCurrentQ} />
            <div className="glass-strong rounded-xl p-4 border border-white/8 text-xs space-y-2">
              {[['Total Marks', exam.totalMarks], ['Pass Mark', exam.passingMarks], ['Questions', exam.questions.length], ['Duration', `${exam.duration} min`]].map(([k, v]) => (
                <div key={k as string} className="flex justify-between">
                  <span className="text-slate-500">{k}</span><span className="text-white font-medium">{v}</span>
                </div>
              ))}
            </div>
            <motion.button whileHover={{ scale: 1.02 }} onClick={() => setShowConfirm(true)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold flex items-center justify-center gap-2">
              <Send className="w-4 h-4" /> Submit Exam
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
                Answered {Object.keys(answers).length} of {exam.questions.length} questions.
              </p>
              {Object.keys(answers).length < exam.questions.length && (
                <p className="text-yellow-400 text-xs mb-4">
                  ⚠️ {exam.questions.length - Object.keys(answers).length} question(s) unanswered.
                </p>
              )}
              <div className="flex gap-3 mt-4">
                <button onClick={() => setShowConfirm(false)}
                  className="flex-1 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm">Cancel</button>
                <motion.button whileHover={{ scale: 1.02 }} disabled={submitting}
                  onClick={() => { setShowConfirm(false); handleSubmit(); }}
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
