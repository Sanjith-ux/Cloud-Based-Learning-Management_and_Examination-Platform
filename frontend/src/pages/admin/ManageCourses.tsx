import { motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';

export default function AdminManageCourses() {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="glass-strong rounded-2xl border border-white/8 p-8 text-center">
      <BookOpen className="w-10 h-10 mx-auto mb-3 text-slate-500" />
      <h1 className="text-2xl font-bold text-white">Course Management</h1>
      <p className="text-slate-400 text-sm mt-2">
        Course management is available to teachers. Admin course operations are not supported by the current API.
      </p>
    </motion.div>
  );
}
