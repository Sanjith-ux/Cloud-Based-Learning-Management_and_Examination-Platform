import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, BookOpen, ArrowRight, Filter } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { coursesApi } from '../../api/courses';
import { apiErrorMessage } from '../../api/errors';
import type { Course, EnrolledCourse } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const cardColors = [
  'from-blue-500 to-cyan-500',
  'from-purple-500 to-pink-500',
  'from-emerald-500 to-teal-500',
  'from-orange-500 to-red-500',
  'from-violet-500 to-purple-500',
  'from-rose-500 to-pink-500',
];

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function MyCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [search, setSearch] = useState('');
  const [showEnrolledOnly, setShowEnrolledOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catalog, enrolled] = await Promise.all([
        coursesApi.getAll(),
        coursesApi.getMyEnrollments(),
      ]);
      setCourses(catalog.data.data);
      setEnrolledCourses(enrolled.data.data);
    } catch (requestError) {
      const message = apiErrorMessage(requestError, 'Unable to load courses');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  const enrolledIds = useMemo(
    () => new Set(enrolledCourses.map((course) => course.id)),
    [enrolledCourses]
  );
  const sourceCourses: Course[] = showEnrolledOnly ? enrolledCourses : courses;
  const filtered = sourceCourses.filter((course) =>
    course.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Courses</h1>
          <p className="text-slate-400 text-sm mt-1">Browse published courses and manage your enrollments</p>
        </div>
        <button
          onClick={() => setShowEnrolledOnly((current) => !current)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition-all ${showEnrolledOnly ? 'border-primary-500 bg-primary-500/15 text-primary-300' : 'glass border-white/10 text-slate-400'}`}
        >
          <Filter className="w-4 h-4" /> {showEnrolledOnly ? 'My Courses' : 'All Courses'}
        </button>
      </motion.div>

      <motion.div variants={ci} className="glass-strong rounded-2xl p-4 border border-white/8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search courses..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/50 transition-all"
          />
        </div>
      </motion.div>

      {loading ? (
        <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading courses..." /></div>
      ) : error ? (
        <div className="text-center py-16 text-slate-400">
          <p>{error}</p>
          <button onClick={() => void loadCourses()} className="mt-3 text-primary-400 hover:text-primary-300">Try again</button>
        </div>
      ) : (
        <>
          <motion.div variants={cv} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((course, index) => {
              const enrolled = enrolledIds.has(course.id);
              return (
                <motion.div key={course.id} variants={ci} whileHover={{ y: -4, scale: 1.01 }}
                  className="glass-strong rounded-2xl overflow-hidden border border-white/8 flex flex-col group">
                  <div className={`h-32 bg-gradient-to-br ${cardColors[index % cardColors.length]} relative overflow-hidden`}>
                    <div className="absolute inset-0 flex items-center justify-center opacity-20">
                      <BookOpen className="w-20 h-20 text-white" />
                    </div>
                    <div className="absolute inset-0 bg-black/20" />
                    {enrolled && (
                      <div className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-green-500/20 border border-green-500/50 text-green-400 text-xs font-medium">
                        Enrolled
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <h3 className="font-semibold text-white text-sm leading-snug mb-2 group-hover:text-primary-300 transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-3 mb-4">{course.description}</p>
                    <Link to={`/student/courses/${course.id}`}
                      className="mt-auto flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-primary-600/80 to-accent-600/80 hover:from-primary-500 hover:to-accent-500 text-white text-xs font-semibold transition-all group-hover:glow-blue">
                      {enrolled ? 'View Enrolled Course' : 'View Course'} <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
          {filtered.length === 0 && (
            <div className="text-center py-20 text-slate-500">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>{showEnrolledOnly ? 'You have not enrolled in any courses yet' : 'No courses found'}</p>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
