import { useState } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, BookOpen, Save } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const schema = z.object({
  title:       z.string().min(5, 'Title must be at least 5 chars'),
  description: z.string().min(20, 'Description must be at least 20 chars'),
  category:    z.string().min(1, 'Select a category'),
  level:       z.enum(['beginner','intermediate','advanced']),
  duration:    z.string().min(1, 'Enter duration'),
  tags:        z.string().optional(),
});
type F = z.infer<typeof schema>;

const CATS = ['Computer Science','Web Development','Data Science','Mathematics','Physics','Business'];

const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/60 transition-all';

export default function CreateCourse() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState:{errors} } = useForm<F>({
    resolver: zodResolver(schema), defaultValues: { level: 'beginner' }
  });

  const onSubmit = async (data: F) => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    toast.success('Course created successfully!');
    navigate('/teacher/courses');
    setLoading(false);
  };

  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <Link to="/teacher/courses" className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">Create Course</h1>
          <p className="text-slate-400 text-sm">Add a new course to your catalogue</p>
        </div>
      </div>

      <motion.div initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:0.1}}
        className="glass-strong rounded-2xl p-6 border border-white/8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Course Title *</label>
            <input {...register('title')} placeholder="e.g. Advanced React Patterns" className={inputCls} />
            {errors.title && <p className="text-xs text-red-400 mt-1">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Description *</label>
            <textarea {...register('description')} rows={4} placeholder="Describe what students will learn..." className={inputCls + ' resize-none'} />
            {errors.description && <p className="text-xs text-red-400 mt-1">{errors.description.message}</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Category *</label>
              <select {...register('category')} className={inputCls + ' cursor-pointer'}>
                <option value="">Select category</option>
                {CATS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <p className="text-xs text-red-400 mt-1">{errors.category.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Level *</label>
              <select {...register('level')} className={inputCls + ' cursor-pointer'}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Duration *</label>
              <input {...register('duration')} placeholder="e.g. 8 weeks" className={inputCls} />
              {errors.duration && <p className="text-xs text-red-400 mt-1">{errors.duration.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Tags (comma-separated)</label>
              <input {...register('tags')} placeholder="react, typescript, web" className={inputCls} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Link to="/teacher/courses" className="flex-1 py-3 glass rounded-xl border border-white/10 text-slate-300 text-sm text-center hover:bg-white/5 transition-colors">
              Cancel
            </Link>
            <motion.button whileHover={{scale:1.01}} whileTap={{scale:0.99}} type="submit" disabled={loading}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold text-sm flex items-center justify-center gap-2 glow-blue disabled:opacity-60">
              {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                       : <><Save className="w-4 h-4" /> Create Course</>}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
