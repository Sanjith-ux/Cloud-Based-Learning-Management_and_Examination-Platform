import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useParams, Link } from 'react-router-dom';
import { BookOpen, CalendarDays, ArrowLeft, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { coursesApi } from '../../api/courses';
import { apiErrorMessage } from '../../api/errors';
import type { Course } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function CourseDetail() {
  const { id } = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCourse() {
      if (!id) {
        setError('Invalid course ID');
        setLoading(false);
        return;
      }

      try {
        const [courseResponse, enrollmentsResponse] = await Promise.all([
          coursesApi.getById(id),
          coursesApi.getMyEnrollments(),
        ]);
        if (!active) return;

        const loadedCourse = courseResponse.data.data;
        setCourse(loadedCourse);
        setEnrolled(enrollmentsResponse.data.data.some((item) => item.id === loadedCourse.id));
      } catch (requestError) {
        const message = apiErrorMessage(requestError, 'Unable to load this course');
        if (active) {
          setError(message);
          toast.error(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCourse();
    return () => { active = false; };
  }, [id]);

  const handleEnroll = async () => {
    if (!course) return;
    setEnrolling(true);
    try {
      await coursesApi.enroll(String(course.id));
      setEnrolled(true);
      toast.success('You are enrolled in this course');
    } catch (requestError) {
      toast.error(apiErrorMessage(requestError, 'Unable to enroll in this course'));
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <Link to="/student/courses" className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Courses
      </Link>

      {loading ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading course..." /></div>
      ) : error || !course ? (
        <div className="glass-strong rounded-2xl p-8 border border-white/8 text-center text-slate-400">
          <p>{error || 'Course not found'}</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              className="glass-strong rounded-2xl p-6 border border-white/8">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl font-bold text-white">{course.title}</h1>
                  <p className="text-sm text-slate-400 mt-1">
                    {course.published ? 'Published course' : 'Course draft'}
                  </p>
                </div>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">{course.description}</p>
              <div className="flex items-center gap-2 mt-5 text-xs text-slate-400">
                <CalendarDays className="w-3.5 h-3.5" />
                Created {new Date(course.created_at).toLocaleDateString()}
              </div>
            </motion.div>
          </div>

          <motion.aside initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            className="glass-strong rounded-2xl p-5 border border-white/8 h-fit">
            <h2 className="font-semibold text-white mb-4">Course enrollment</h2>
            {enrolled ? (
              <div className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-sm font-semibold">
                <CheckCircle className="w-4 h-4" /> Enrolled
              </div>
            ) : (
              <button onClick={() => void handleEnroll()} disabled={enrolling}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold hover:from-primary-500 hover:to-accent-500 transition-all disabled:opacity-60">
                {enrolling ? 'Enrolling...' : 'Enroll in Course'}
              </button>
            )}
          </motion.aside>
        </div>
      )}
    </motion.div>
  );
}
