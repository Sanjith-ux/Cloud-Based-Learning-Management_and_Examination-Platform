import { motion } from 'framer-motion';

interface Props { size?: 'sm' | 'md' | 'lg'; text?: string; }

export default function LoadingSpinner({ size = 'md', text }: Props) {
  const s = { sm: 24, md: 40, lg: 64 }[size];
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <motion.div
        style={{ width: s, height: s }}
        className="relative"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      >
        <div className="absolute inset-0 rounded-full border-2 border-transparent"
          style={{ borderTopColor: '#0ea5e9', borderRightColor: '#d946ef' }} />
        <div className="absolute inset-1 rounded-full border border-transparent"
          style={{ borderTopColor: '#6366f1' }} />
      </motion.div>
      {text && <p className="text-slate-400 text-sm animate-pulse">{text}</p>}
    </div>
  );
}
