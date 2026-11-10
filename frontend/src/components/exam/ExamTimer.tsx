import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, AlertTriangle } from 'lucide-react';

interface Props {
  durationMinutes: number;
  /** Seconds actually left, e.g. when the exam window closes before the full duration */
  limitSeconds?: number;
  onTimeUp: () => void;
  onTimeWarning?: (m: number) => void;
}

export default function ExamTimer({ durationMinutes, limitSeconds, onTimeUp, onTimeWarning }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(1, Math.floor(Math.min(durationMinutes * 60, limitSeconds ?? Infinity)))
  );

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft(p => {
        if (p <= 1) { clearInterval(t); onTimeUp(); return 0; }
        const n = p - 1;
        if (n === 300) onTimeWarning?.(5);
        if (n === 60)  onTimeWarning?.(1);
        return n;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [onTimeUp, onTimeWarning]);

  const h  = Math.floor(secondsLeft / 3600);
  const m  = Math.floor((secondsLeft % 3600) / 60);
  const s  = secondsLeft % 60;
  const pct = (secondsLeft / (durationMinutes * 60)) * 100;
  const warn = secondsLeft <= 300;
  const crit = secondsLeft <= 60;

  return (
    <motion.div animate={crit ? { scale: [1, 1.03, 1] } : {}} transition={{ repeat: Infinity, duration: 1 }}
      className={`glass rounded-xl p-3 border ${crit ? 'border-red-500/50 bg-red-500/5' : warn ? 'border-yellow-500/50 bg-yellow-500/5' : 'border-white/10'}`}>
      <div className="flex items-center gap-2 mb-2">
        {warn ? <AlertTriangle className={`w-4 h-4 ${crit ? 'text-red-400' : 'text-yellow-400'}`} />
               : <Clock className="w-4 h-4 text-primary-400" />}
        <span className="text-xs text-slate-400">Time Remaining</span>
      </div>
      <div className={`text-2xl font-mono font-bold tabular-nums ${crit ? 'text-red-400' : warn ? 'text-yellow-400' : 'text-white'}`}>
        {h > 0 && `${String(h).padStart(2,'0')}:`}
        {String(m).padStart(2,'0')}:{String(s).padStart(2,'0')}
      </div>
      <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
        <motion.div className={`h-full rounded-full ${crit ? 'bg-red-400' : warn ? 'bg-yellow-400' : 'bg-primary-400'}`}
          style={{ width: `${pct}%` }} transition={{ duration: 1 }} />
      </div>
    </motion.div>
  );
}
