import { useState } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Clock, BookOpen, AlertTriangle, ArrowRight, CheckCircle, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';

const mockExams = [
  { _id: '1', title: 'Data Structures — Final Exam', course: 'Data Structures & Algorithms', duration: 60, totalMarks: 100, passingMarks: 50, questions: 5, startTime: new Date(Date.now() - 3600000).toISOString(), endTime: new Date(Date.now() + 86400000).toISOString(), isPublished: true, attempted: false },
  { _id: '2', title: 'Web Dev Midterm',              course: 'Web Development with React',   duration: 45, totalMarks: 80,  passingMarks: 40, questions: 8, startTime: new Date(Date.now() - 86400000).toISOString(), endTime: new Date(Date.now() + 172800000).toISOString(), isPublished: true, attempted: true  },
  { _id: '3', title: 'Database Systems Quiz',         course: 'Database Systems',             duration: 30, totalMarks: 50,  passingMarks: 25, questions: 5, startTime: new Date(Date.now() + 86400000).toISOString(), endTime: new Date(Date.now() + 259200000).toISOString(), isPublished: true, attempted: false },
];

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function ExamList() {
  const now = new Date();

  const isAvailable = (e: typeof mockExams[0]) => new Date(e.startTime) <= now && new Date(e.endTime) >= now;
  const isUpcoming = (e: typeof mockExams[0]) => new Date(e.startTime) > now;

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">Examinations</h1>
        <p className="text-slate-400 text-sm mt-1">Available and upcoming exams</p>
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

      {/* Available */}
      <motion.div variants={ci}>
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" /> Available Now
        </h2>
        <div className="space-y-4">
          {mockExams.filter(isAvailable).map(exam => (
            <motion.div key={exam._id} whileHover={{ y: -2 }}
              className="glass-strong rounded-2xl p-5 border border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                  <ClipboardList className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">{exam.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                    <BookOpen className="w-3 h-3" /> {exam.course}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                    <span><Clock className="w-3 h-3 inline mr-1" />{exam.duration} min</span>
                    <span>{exam.questions} questions</span>
                    <span>{exam.totalMarks} marks</span>
                    <span>Pass: {exam.passingMarks}</span>
                  </div>
                </div>
              </div>
              <div className="flex-shrink-0">
                {exam.attempted ? (
                  <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-sm">
                    <CheckCircle className="w-4 h-4" /> Submitted
                  </div>
                ) : (
                  <Link to={`/student/exams/${exam._id}/take`}>
                    <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold glow-blue hover:from-primary-500 hover:to-accent-500 transition-all">
                      Start Exam <ArrowRight className="w-4 h-4" />
                    </motion.button>
                  </Link>
                )}
              </div>
            </motion.div>
          ))}
          {mockExams.filter(isAvailable).length === 0 && (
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
          {mockExams.filter(isUpcoming).map(exam => (
            <motion.div key={exam._id} whileHover={{ y: -1 }}
              className="glass rounded-xl p-4 border border-white/8 flex items-center gap-4 opacity-75">
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0">
                <Lock className="w-4 h-4 text-slate-400" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-medium text-slate-300">{exam.title}</h3>
                <p className="text-xs text-slate-500">{exam.course}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs text-primary-400">Starts {formatDistanceToNow(new Date(exam.startTime), { addSuffix: true })}</p>
                <p className="text-xs text-slate-500">{exam.duration} min · {exam.questions} questions</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
