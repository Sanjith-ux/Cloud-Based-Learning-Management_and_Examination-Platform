import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, XCircle, X, HelpCircle } from 'lucide-react';
import { resultsApi } from '../../api/results';
import { apiErrorMessage } from '../../api/errors';
import type { Submission } from '../../types';
import LoadingSpinner from '../common/LoadingSpinner';
import { answerLabel } from '../../utils/grades';

export default function ResultDetail({ resultId, onClose, showStudent = false }: { resultId: number; onClose: () => void; showStudent?: boolean }) {
  const [result, setResult] = useState<Submission | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    resultsApi.getResultById(resultId)
      .then((response) => { if (!cancelled) setResult(response.data.data); })
      .catch((requestError) => { if (!cancelled) setError(apiErrorMessage(requestError, 'Unable to load this result')); });
    return () => { cancelled = true; };
  }, [resultId]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()}
        className="glass-strong rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto border border-white/10">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-white">{result?.exam_title ?? 'Result'}</h3>
            {result && showStudent && <p className="text-sm text-slate-300">{result.student_name} · {result.student_email}</p>}
            {result && (
              <p className="text-sm text-slate-400">
                {result.score}/{result.total_marks} · {result.percentage}% · {result.passed ? 'Passed' : 'Not passed'}
              </p>
            )}
          </div>
          <button onClick={onClose} aria-label="Close" className="p-1.5 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}
        {!result && !error && <div className="py-10 flex justify-center"><LoadingSpinner text="Loading answers..." /></div>}

        {result && (
          <>
            {!result.answers_revealed && (
              <p className="text-xs text-blue-300 bg-blue-500/10 border border-blue-500/30 rounded-lg p-2 mb-4">
                Correct answers are shown after the exam closes.
              </p>
            )}
            {result.needs_review && (
              <p className="text-xs text-yellow-300 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-2 mb-4">
                Some written answers are waiting to be marked.
              </p>
            )}
            <div className="space-y-3">
              {result.answers?.map((a, i) => (
                <div key={a.question_id} className="glass rounded-xl p-4 border border-white/8">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-white"><span className="text-slate-500 mr-2">{i + 1}.</span>{a.text}</p>
                    {result.answers_revealed && (
                      a.is_correct === true ? <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                        : a.is_correct === false ? <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                          : <HelpCircle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-2">Answer: <span className="text-slate-200">{answerLabel(a, a.answer)}</span></p>
                  {result.answers_revealed && a.correct_answer && (
                    <p className="text-xs text-slate-400 mt-1">Correct answer: <span className="text-green-300">{answerLabel(a, a.correct_answer)}</span></p>
                  )}
                  {result.answers_revealed && (
                    <p className="text-xs text-slate-500 mt-1">
                      {a.is_correct === null ? 'Waiting for marking' : `${a.marks_awarded}/${a.marks} marks`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
