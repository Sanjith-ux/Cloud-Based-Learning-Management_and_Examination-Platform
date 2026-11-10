import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, AlertTriangle, Lock, Eye, Monitor, X, CheckCircle } from 'lucide-react';
import { useExamSecurity } from '../../hooks/useExamSecurity';

interface Props {
  children: React.ReactNode;
  /** Called once when the student starts the exam */
  onStart?: () => void;
  /** Called on every violation with the full list so far */
  onViolation?: (violations: string[]) => void;
  /** Called once when the maximum number of violations is reached */
  onTerminate?: (violations: string[]) => void;
  examTitle: string;
}

const MAX_VIOLATIONS = 3;

export default function SafeExamBrowser({ children, onStart, onViolation, onTerminate, examTitle }: Props) {
  const [violations, setViolations] = useState<string[]>([]);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMsg, setWarningMsg] = useState('');
  const [terminated, setTerminated] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const violRef = useRef<string[]>([]);
  const terminatedRef = useRef(false);

  // Both the violation handler and the security hook can trigger this, so only run it once
  const terminate = useCallback(() => {
    if (terminatedRef.current) return;
    terminatedRef.current = true;
    setTerminated(true);
    onTerminate?.(violRef.current);
  }, [onTerminate]);

  const handleViolation = useCallback((type: string) => {
    if (terminatedRef.current) return;
    const next = [...violRef.current, type];
    violRef.current = next;
    setViolations(next);
    onViolation?.(next);
    setWarningMsg(type);
    setShowWarning(true);
    setTimeout(() => setShowWarning(false), 4000);
    if (next.length >= MAX_VIOLATIONS) terminate();
  }, [onViolation, terminate]);

  const { activate, deactivate, enterFullscreen } = useExamSecurity({
    onViolation: handleViolation,
    maxViolations: MAX_VIOLATIONS,
    onMaxViolations: terminate,
  });

  const handleStart = async () => {
    setShowInstructions(false);
    onStart?.();
    await activate();
  };

  useEffect(() => () => { deactivate(); }, [deactivate]);

  if (terminated) return (
    <div className="min-h-screen flex items-center justify-center bg-dark-900">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="glass-strong rounded-2xl p-10 max-w-md text-center border border-red-500/30">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/10 flex items-center justify-center">
          <X className="w-10 h-10 text-red-400" />
        </div>
        <h2 className="text-2xl font-bold text-red-400 mb-3">Exam Terminated</h2>
        <p className="text-slate-400 mb-4">
          Your exam has been terminated due to {MAX_VIOLATIONS} security violations.
          The answers you gave so far are submitted automatically.
        </p>
        <ul className="space-y-1">
          {violations.map((v, i) => (
            <li key={i} className="text-xs text-red-400 glass rounded px-3 py-1">{i + 1}. {v}</li>
          ))}
        </ul>
      </motion.div>
    </div>
  );

  if (showInstructions) return (
    <div className="min-h-screen flex items-center justify-center bg-dark-900 p-4">
      <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="glass-strong rounded-2xl p-8 max-w-lg w-full border border-primary-500/20">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Safe Exam Mode</h2>
            <p className="text-sm text-slate-400">{examTitle}</p>
          </div>
        </div>

        <p className="text-slate-300 font-medium text-sm mb-3">Before you begin:</p>
        <div className="space-y-2 mb-6">
          {[
            { icon: <Monitor className="w-4 h-4" />, text: 'Exam enters fullscreen mode automatically' },
            { icon: <Eye className="w-4 h-4" />,     text: 'Tab switching and window changes are monitored' },
            { icon: <Lock className="w-4 h-4" />,    text: 'Copy, paste, and right-click are disabled' },
            { icon: <AlertTriangle className="w-4 h-4" />, text: 'Developer tools and AI tool access are blocked' },
            { icon: <Shield className="w-4 h-4" />,  text: `${MAX_VIOLATIONS} violations auto-terminates your exam` },
          ].map((item, i) => (
            <motion.div key={i} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.08 }}
              className="flex items-center gap-3 glass rounded-lg px-4 py-2.5">
              <span className="text-primary-400 flex-shrink-0">{item.icon}</span>
              <span className="text-sm text-slate-300">{item.text}</span>
            </motion.div>
          ))}
        </div>

        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 mb-6">
          <p className="text-xs text-yellow-300">
            ⚠️ This is a monitored examination environment. Any attempt to access AI tools
            (ChatGPT, Gemini, Copilot, etc.), external websites, or use unauthorized resources
            will be detected, logged, and reported to your instructor.
          </p>
        </div>

        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleStart}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold glow-blue hover:from-primary-500 hover:to-accent-500 transition-all flex items-center justify-center gap-2">
          <CheckCircle className="w-5 h-5" /> I Understand — Start Exam
        </motion.button>
      </motion.div>
    </div>
  );

  return (
    <div className="safe-exam-mode min-h-screen bg-dark-900">
      {/* Security Status Bar */}
      <div className="fixed top-0 left-0 right-0 z-[200] flex items-center justify-between px-4 py-2 bg-dark-800/98 border-b border-primary-500/20 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <Shield className="w-3.5 h-3.5 text-primary-400" />
          <span className="text-xs text-slate-400">Safe Exam Mode Active</span>
        </div>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: MAX_VIOLATIONS }).map((_, i) => (
            <div key={i} className={`w-3 h-3 rounded-full border transition-colors ${i < violations.length ? 'bg-red-500 border-red-500' : 'border-slate-600 bg-transparent'}`} />
          ))}
          <span className="text-xs text-slate-500 ml-1">{MAX_VIOLATIONS - violations.length} warnings left</span>
        </div>
        <button onClick={enterFullscreen} className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1 transition-colors">
          <Monitor className="w-3 h-3" /> Fullscreen
        </button>
      </div>

      <div className="pt-10">{children}</div>

      <AnimatePresence>
        {showWarning && (
          <motion.div initial={{ x: 100, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 100, opacity: 0 }}
            className="fixed top-14 right-4 z-[300] glass-strong border border-red-500/40 rounded-xl px-4 py-3 max-w-xs shadow-2xl">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-red-400">⚠️ Security Violation!</p>
                <p className="text-xs text-slate-400">{warningMsg}</p>
                <p className="text-xs text-slate-500">{MAX_VIOLATIONS - violations.length} warning(s) remaining</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
