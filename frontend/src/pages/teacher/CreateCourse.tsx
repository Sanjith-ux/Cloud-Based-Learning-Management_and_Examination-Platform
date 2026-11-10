import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Save } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { coursesApi } from '../../api/courses';
import { apiErrorMessage } from '../../api/errors';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title must be 200 characters or fewer'),
  description: z.string().trim().min(1, 'Description is required'),
});
type FormValues = z.infer<typeof schema>;

const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/60 transition-all';

export default function CreateCourse() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const [saving, setSaving] = useState(false);
  const [loadingCourse, setLoadingCourse] = useState(isEditing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    let active = true;
    async function loadCourse() {
      if (!id) return;
      try {
        const response = await coursesApi.getById(id);
        if (!active) return;
        setValue('title', response.data.data.title);
        setValue('description', response.data.data.description);
      } catch (requestError) {
        const message = apiErrorMessage(requestError, 'Unable to load this course');
        if (active) {
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (active) setLoadingCourse(false);
      }
    }
    void loadCourse();
    return () => { active = false; };
  }, [id, setValue]);

  const onSubmit = async (data: FormValues) => {
    setSaving(true);
    try {
      if (id) {
        await coursesApi.update(id, data);
        toast.success('Course updated successfully');
      } else {
        await coursesApi.create({ ...data, published: false });
        toast.success('Course created successfully');
      }
      navigate('/teacher/courses');
    } catch (requestError) {
      toast.error(apiErrorMessage(requestError, `Unable to ${isEditing ? 'update' : 'create'} course`));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <Link to="/teacher/courses" className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">{isEditing ? 'Edit Course' : 'Create Course'}</h1>
          <p className="text-slate-400 text-sm">{isEditing ? 'Update your course details' : 'Add a new course to your catalogue'}</p>
        </div>
      </div>

      {loadingCourse ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading course..." /></div>
      ) : loadError ? (
        <div className="glass-strong rounded-2xl p-8 border border-white/8 text-center text-slate-400">{loadError}</div>
      ) : (
        <motion.div initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:0.1}}
          className="glass-strong rounded-2xl p-6 border border-white/8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Course Title *</label>
              <input {...register('title')} maxLength={200} placeholder="e.g. Advanced React Patterns" className={inputCls} />
              {errors.title && <p className="text-xs text-red-400 mt-1">{errors.title.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Description *</label>
              <textarea {...register('description')} rows={6} placeholder="Describe what students will learn..." className={inputCls + ' resize-none'} />
              {errors.description && <p className="text-xs text-red-400 mt-1">{errors.description.message}</p>}
            </div>

            {!isEditing && (
              <p className="text-xs text-slate-400">New courses are created as unpublished drafts. You can publish them from your course list.</p>
            )}

            <div className="flex gap-3 pt-2">
              <Link to="/teacher/courses" className="flex-1 py-3 glass rounded-xl border border-white/10 text-slate-300 text-sm text-center hover:bg-white/5 transition-colors">
                Cancel
              </Link>
              <motion.button whileHover={{scale:1.01}} whileTap={{scale:0.99}} type="submit" disabled={saving}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold text-sm flex items-center justify-center gap-2 glow-blue disabled:opacity-60">
                {saving ? 'Saving...' : <><Save className="w-4 h-4" /> {isEditing ? 'Save Changes' : 'Create Course'}</>}
              </motion.button>
            </div>
          </form>
        </motion.div>
      )}
    </motion.div>
  );
}
