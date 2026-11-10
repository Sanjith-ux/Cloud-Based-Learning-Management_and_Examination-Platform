import { motion } from 'framer-motion';
import type { Question } from '../../types';

interface Props { question: Question; index: number; answer: string | number | undefined; onChange: (a: string | number) => void; }

export default function QuestionCard({ question, index, answer, onChange }: Props) {
  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
      className="glass-strong rounded-2xl p-6 border border-white/8">
      <div className="flex items-start gap-4 mb-6">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-accent-600 flex items-center justify-center text-sm font-bold text-white">
          {index + 1}
        </div>
        <div className="flex-1">
          <p className="text-white font-medium text-base leading-relaxed">{question.text}</p>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-500 inline-block" />
            {question.marks} mark{question.marks > 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {question.type === 'mcq' && question.options && (
        <div className="space-y-3">
          {question.options.map((opt, i) => (
            <motion.button key={i} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} onClick={() => onChange(i)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all ${
                answer === i ? 'border-primary-500 bg-primary-500/15 text-white' : 'border-white/10 glass text-slate-300 hover:border-white/20 hover:bg-white/5'
              }`}>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${answer === i ? 'border-primary-500 bg-primary-500' : 'border-slate-600'}`}>
                {answer === i && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>
              <span className="text-sm">{String.fromCharCode(65 + i)}. {opt}</span>
            </motion.button>
          ))}
        </div>
      )}

      {question.type === 'true-false' && (
        <div className="flex gap-3">
          {['True', 'False'].map(opt => (
            <motion.button key={opt} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => onChange(opt)}
              className={`flex-1 py-3 rounded-xl border font-semibold transition-all ${
                answer === opt
                  ? opt === 'True' ? 'border-green-500 bg-green-500/15 text-green-400' : 'border-red-500 bg-red-500/15 text-red-400'
                  : 'border-white/10 glass text-slate-300 hover:bg-white/5'
              }`}>
              {opt === 'True' ? '✅' : '❌'} {opt}
            </motion.button>
          ))}
        </div>
      )}

      {question.type === 'short' && (
        <textarea value={answer as string || ''} onChange={e => onChange(e.target.value)} rows={4}
          placeholder="Type your answer here..."
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-600 text-sm resize-none focus:outline-none focus:border-primary-500/50 transition-colors" />
      )}
    </motion.div>
  );
}
