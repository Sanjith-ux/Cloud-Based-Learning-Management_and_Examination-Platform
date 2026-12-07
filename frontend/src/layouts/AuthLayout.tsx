import { Outlet } from 'react-router-dom';
import AnimatedBackground from '../components/common/AnimatedBackground';
import { motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="min-h-screen relative">
      <AnimatedBackground />
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4">
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }} className="mb-8 text-center">
          <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 4, repeat: Infinity }}
            className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center glow-blue">
            <GraduationCap className="w-8 h-8 text-white" />
          </motion.div>
          <h1 className="text-4xl font-black gradient-text">EduCloud</h1>
          <p className="text-slate-400 text-sm mt-2">Cloud-Based Learning & Examination Platform — CI/CD Demo</p>
        </motion.div>
        <Outlet />
      </div>
    </div>
  );
}
