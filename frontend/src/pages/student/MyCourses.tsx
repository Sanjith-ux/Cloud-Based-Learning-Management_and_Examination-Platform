import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, BookOpen, Clock, Users, Star, ArrowRight, Filter } from 'lucide-react';
import { Link } from 'react-router-dom';

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const CATS   = ['All', 'Computer Science', 'Web Development', 'Data Science', 'Mathematics', 'Physics'];

const mockCourses = [
  { _id: '1', title: 'Data Structures & Algorithms', instructor: 'Dr. Smith', category: 'Computer Science', level: 'intermediate', duration: '12 weeks', enrolledCount: 245, rating: 4.8, progress: 65, enrolled: true,  color: 'from-blue-500 to-cyan-500' },
  { _id: '2', title: 'Web Development with React',   instructor: 'Prof. Jane',  category: 'Web Development',  level: 'beginner',      duration: '8 weeks',  enrolledCount: 389, rating: 4.9, progress: 30, enrolled: true,  color: 'from-purple-500 to-pink-500' },
  { _id: '3', title: 'Machine Learning Basics',      instructor: 'Dr. Lee',    category: 'Data Science',      level: 'advanced',      duration: '10 weeks', enrolledCount: 178, rating: 4.7, progress: 0,  enrolled: false, color: 'from-emerald-500 to-teal-500' },
  { _id: '4', title: 'Database Systems',             instructor: 'Dr. Patel',  category: 'Computer Science',  level: 'intermediate',  duration: '6 weeks',  enrolledCount: 156, rating: 4.5, progress: 0,  enrolled: false, color: 'from-orange-500 to-red-500' },
  { _id: '5', title: 'Linear Algebra',               instructor: 'Prof. Kim',  category: 'Mathematics',       level: 'beginner',      duration: '8 weeks',  enrolledCount: 203, rating: 4.6, progress: 0,  enrolled: false, color: 'from-violet-500 to-purple-500' },
  { _id: '6', title: 'Quantum Physics',              instructor: 'Dr. Chen',   category: 'Physics',           level: 'advanced',      duration: '14 weeks', enrolledCount: 89,  rating: 4.3, progress: 0,  enrolled: false, color: 'from-rose-500 to-pink-500' },
];

const cv = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const ci = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

export default function MyCourses() {
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('All');
  const [cat, setCat] = useState('All');
  const [showEnrolledOnly, setShowEnrolledOnly] = useState(false);

  const filtered = mockCourses.filter(c =>
    (search === '' || c.title.toLowerCase().includes(search.toLowerCase())) &&
    (level === 'All' || c.level.toLowerCase() === level.toLowerCase()) &&
    (cat === 'All' || c.category === cat) &&
    (!showEnrolledOnly || c.enrolled)
  );

  const levelBadge = (l: string) =>
    l === 'beginner' ? 'bg-green-500/15 text-green-400 border-green-500/30'
    : l === 'intermediate' ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
    : 'bg-red-500/15 text-red-400 border-red-500/30';

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Courses</h1>
          <p className="text-slate-400 text-sm mt-1">Browse and manage your courses</p>
        </div>
        <button onClick={() => setShowEnrolledOnly(e => !e)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm transition-all ${showEnrolledOnly ? 'border-primary-500 bg-primary-500/15 text-primary-300' : 'glass border-white/10 text-slate-400'}`}>
          <Filter className="w-4 h-4" /> {showEnrolledOnly ? 'My Courses' : 'All Courses'}
        </button>
      </motion.div>

      {/* Filters */}
      <motion.div variants={ci} className="glass-strong rounded-2xl p-4 border border-white/8 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search courses..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/50 transition-all" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {LEVELS.map(l => (
            <button key={l} onClick={() => setLevel(l)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${level === l ? 'bg-primary-500/20 border border-primary-500/50 text-primary-300' : 'glass border-white/10 text-slate-400 hover:bg-white/5'}`}>
              {l}
            </button>
          ))}
          <span className="w-px bg-white/10 mx-1 self-stretch" />
          {CATS.map(c => (
            <button key={c} onClick={() => setCat(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${cat === c ? 'bg-accent-500/20 border border-accent-500/50 text-accent-300' : 'glass border-white/10 text-slate-400 hover:bg-white/5'}`}>
              {c}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Course Grid */}
      <motion.div variants={cv} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(course => (
          <motion.div key={course._id} variants={ci} whileHover={{ y: -4, scale: 1.01 }}
            className="glass-strong rounded-2xl overflow-hidden border border-white/8 flex flex-col group">
            {/* Thumbnail */}
            <div className={`h-32 bg-gradient-to-br ${course.color} relative overflow-hidden`}>
              <div className="absolute inset-0 flex items-center justify-center opacity-20">
                <BookOpen className="w-20 h-20 text-white" />
              </div>
              <div className="absolute inset-0 bg-black/20" />
              <div className="absolute top-3 right-3">
                <span className={`text-xs px-2 py-0.5 rounded-full border capitalize font-medium ${levelBadge(course.level)}`}>
                  {course.level}
                </span>
              </div>
              {course.enrolled && (
                <div className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-green-500/20 border border-green-500/50 text-green-400 text-xs font-medium">
                  Enrolled
                </div>
              )}
            </div>

            <div className="p-4 flex flex-col flex-1">
              <h3 className="font-semibold text-white text-sm leading-snug mb-1 group-hover:text-primary-300 transition-colors">{course.title}</h3>
              <p className="text-xs text-slate-400 mb-3">{course.instructor}</p>

              <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.duration}</span>
                <span className="flex items-center gap-1"><Users className="w-3 h-3" />{course.enrolledCount}</span>
                <span className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400" />{course.rating}</span>
              </div>

              {course.enrolled && (
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Progress</span><span>{course.progress}%</span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <motion.div className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full"
                      initial={{ width: 0 }} animate={{ width: `${course.progress}%` }} transition={{ delay: 0.3 }} />
                  </div>
                </div>
              )}

              <Link to={`/student/courses/${course._id}`}
                className="mt-auto flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-primary-600/80 to-accent-600/80 hover:from-primary-500 hover:to-accent-500 text-white text-xs font-semibold transition-all group-hover:glow-blue">
                {course.enrolled ? 'Continue Learning' : 'View Course'} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {filtered.length === 0 && (
        <div className="text-center py-20 text-slate-500">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No courses found</p>
        </div>
      )}
    </motion.div>
  );
}
