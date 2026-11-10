import { motion } from 'framer-motion';
import type { Question } from '../../types';

interface Props { questions: Question[]; current: number; answers: Record<string, string | number>; onSelect: (i: number) => void; }

export default function ExamNavigation({ questions, current, answers, onSelect }: Props) {
  const answered = questions.filter(q => answers[q._id] !== undefined).length;
  return (
    <div className="glass-strong rounded-2xl p-4 border border-white/8">
      <div className="mb-4">
        <div className="flex justify-between text-xs text-slate-400 mb-2">
          <span>Progress</span><span>{answered}/{questions.length}</span>
        </div>
        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
          <motion.div className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full"
            initial={{ width: 0 }} animate={{ width: `${(answered / questions.length) * 100}%` }} />
        </div>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {questions.map((q, i) => (
          <motion.button key={q._id} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => onSelect(i)}
            className={`w-full aspect-square rounded-lg text-xs font-semibold transition-all ${
              i === current ? 'bg-gradient-to-br from-primary-500 to-accent-500 text-white shadow-lg'
              : answers[q._id] !== undefined ? 'bg-green-500/20 border border-green-500/40 text-green-400'
              : 'glass border border-white/10 text-slate-400 hover:border-white/20'
            }`}>{i + 1}</motion.button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded bg-green-500/40" />Answered</span>
        <span className="flex items-center gap-1"><div className="w-2 h-2 rounded bg-white/10" />Skipped</span>
      </div>
    </div>
  );
}
