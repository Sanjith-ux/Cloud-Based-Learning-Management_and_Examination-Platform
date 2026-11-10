import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit, Trash2, BookOpen, ToggleLeft, ToggleRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { coursesApi } from '../../api/courses';
import { apiErrorMessage } from '../../api/errors';
import type { Course } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const cv = { hidden:{opacity:0}, show:{opacity:1, transition:{staggerChildren:0.08}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

export default function ManageCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await coursesApi.getTeacherCourses();
      setCourses(response.data.data);
    } catch (requestError) {
      const message = apiErrorMessage(requestError, 'Unable to load your courses');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const filtered = courses.filter((course) =>
    course.title.toLowerCase().includes(search.toLowerCase())
  );

  const togglePublish = async (course: Course) => {
    setActionId(course.id);
    try {
      const response = await coursesApi.update(course.id, { published: !course.published });
      setCourses((current) => current.map((item) =>
        item.id === course.id ? response.data.data : item
      ));
      toast.success(response.data.data.published ? 'Course published' : 'Course unpublished');
    } catch (requestError) {
      toast.error(apiErrorMessage(requestError, 'Unable to update course status'));
    } finally {
      setActionId(null);
    }
  };

  const deleteCourse = async (id: number) => {
    setActionId(id);
    try {
      await coursesApi.delete(id);
      setCourses((current) => current.filter((course) => course.id !== id));
      setDeleteId(null);
      toast.success('Course deleted');
    } catch (requestError) {
      toast.error(apiErrorMessage(requestError, 'Unable to delete course'));
    } finally {
      setActionId(null);
    }
  };

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My Courses</h1>
          <p className="text-slate-400 text-sm mt-1">Create and manage your courses</p>
        </div>
        <Link to="/teacher/courses/create">
          <motion.span whileHover={{scale:1.03}} whileTap={{scale:0.97}}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold glow-blue">
            <Plus className="w-4 h-4" /> New Course
          </motion.span>
        </Link>
      </motion.div>

      <motion.div variants={ci} className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search courses..."
          className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/50 transition-all" />
      </motion.div>

      {loading ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading your courses..." /></div>
      ) : error ? (
        <div className="text-center py-16 text-slate-400">
          <p>{error}</p>
          <button onClick={() => void loadCourses()} className="mt-3 text-primary-400 hover:text-primary-300">Try again</button>
        </div>
      ) : (
        <motion.div variants={ci} className="glass-strong rounded-2xl border border-white/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/8">
                  {['Course','Description','Status','Created','Actions'].map((heading) => (
                    <th key={heading} className="text-left px-5 py-4 text-xs font-medium text-slate-400">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((course, index) => (
                  <motion.tr key={course.id} initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}} transition={{delay:index*0.05}}
                    className="border-b border-white/5 last:border-0 hover:bg-white/2 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-4 h-4 text-white" />
                        </div>
                        <p className="text-sm font-medium text-white">{course.title}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-400 max-w-sm">
                      <span className="line-clamp-2">{course.description}</span>
                    </td>
                    <td className="px-5 py-4">
                      <button onClick={() => void togglePublish(course)} disabled={actionId === course.id}
                        className="flex items-center gap-1.5 text-xs transition-colors disabled:opacity-50">
                        {course.published
                          ? <><ToggleRight className="w-4 h-4 text-green-400"/><span className="text-green-400">Published</span></>
                          : <><ToggleLeft className="w-4 h-4 text-slate-400"/><span className="text-slate-400">Unpublished</span></>}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-400">{new Date(course.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <Link to={`/teacher/courses/${course.id}/edit`} aria-label={`Edit ${course.title}`}
                          className="p-1.5 glass rounded-lg border border-white/10 text-slate-400 hover:text-blue-400 transition-colors">
                          <Edit className="w-3.5 h-3.5" />
                        </Link>
                        <button onClick={() => setDeleteId(course.id)} aria-label={`Delete ${course.title}`}
                          className="p-1.5 glass rounded-lg border border-white/10 text-slate-400 hover:text-red-400 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>{courses.length ? 'No courses match your search' : 'You have not created any courses yet'}</p>
            </div>
          )}
        </motion.div>
      )}

      <AnimatePresence>
        {deleteId !== null && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{scale:0.9}} animate={{scale:1}} exit={{scale:0.9}}
              className="glass-strong rounded-2xl p-6 max-w-sm w-full border border-red-500/30">
              <h3 className="text-lg font-bold text-white mb-2">Delete Course?</h3>
              <p className="text-slate-400 text-sm mb-5">Courses with active enrollments cannot be deleted.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)} disabled={actionId !== null}
                  className="flex-1 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm disabled:opacity-50">Cancel</button>
                <button onClick={() => void deleteCourse(deleteId)} disabled={actionId !== null}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors disabled:opacity-50">
                  {actionId === deleteId ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
