import { motion } from 'framer-motion';
import { useParams, Link } from 'react-router-dom';
import { BookOpen, Clock, Users, Star, Play, FileText, Link as LinkIcon, CheckCircle, ArrowLeft, Award } from 'lucide-react';

const course = {
  _id: '1', title: 'Data Structures & Algorithms',
  description: 'This course covers all fundamental data structures and algorithms used in software engineering. You will learn arrays, linked lists, trees, graphs, sorting algorithms, and more.',
  instructor: { name: 'Dr. Smith', bio: 'PhD in Computer Science, 15 years teaching experience.', avatar: '' },
  category: 'Computer Science', level: 'intermediate', duration: '12 weeks',
  enrolledCount: 245, rating: 4.8, progress: 65,
  materials: [
    { _id: 'm1', title: 'Introduction to Arrays',    type: 'video', duration: '45 min',  completed: true },
    { _id: 'm2', title: 'Linked Lists Explained',    type: 'pdf',   duration: '20 min',  completed: true },
    { _id: 'm3', title: 'Trees and Binary Search',   type: 'video', duration: '1hr 10m', completed: false },
    { _id: 'm4', title: 'Graph Algorithms',          type: 'video', duration: '55 min',  completed: false },
    { _id: 'm5', title: 'LeetCode Practice',         type: 'link',  duration: '',        completed: false },
    { _id: 'm6', title: 'Sorting Algorithms Guide',  type: 'pdf',   duration: '30 min',  completed: false },
  ],
};

const typeIcon = (t: string) =>
  t === 'video' ? <Play className="w-4 h-4 text-blue-400" />
  : t === 'pdf'  ? <FileText className="w-4 h-4 text-red-400" />
  : <LinkIcon className="w-4 h-4 text-green-400" />;

export default function CourseDetail() {
  const { id } = useParams();
  const completed = course.materials.filter(m => m.completed).length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <Link to="/student/courses" className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Courses
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            className="glass-strong rounded-2xl p-6 border border-white/8">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">{course.title}</h1>
                <p className="text-sm text-slate-400 mt-0.5">{course.category} · <span className="capitalize">{course.level}</span></p>
              </div>
            </div>
            <p className="text-slate-300 text-sm leading-relaxed">{course.description}</p>
            <div className="flex items-center gap-4 mt-4 text-xs text-slate-400">
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.duration}</span>
              <span className="flex items-center gap-1"><Users className="w-3 h-3" />{course.enrolledCount} students</span>
              <span className="flex items-center gap-1"><Star className="w-3 h-3 text-amber-400" />{course.rating}</span>
            </div>
          </motion.div>

          {/* Progress */}
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}
            className="glass-strong rounded-2xl p-6 border border-white/8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-white">Your Progress</h2>
              <span className="text-sm text-primary-400 font-semibold">{course.progress}%</span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden mb-2">
              <motion.div className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full"
                initial={{ width: 0 }} animate={{ width: `${course.progress}%` }} transition={{ delay: 0.4, duration: 0.8 }} />
            </div>
            <p className="text-xs text-slate-400">{completed} of {course.materials.length} lessons completed</p>
          </motion.div>

          {/* Materials */}
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}
            className="glass-strong rounded-2xl p-6 border border-white/8">
            <h2 className="font-semibold text-white mb-4">Course Materials</h2>
            <div className="space-y-2">
              {course.materials.map((m, i) => (
                <motion.div key={m._id} whileHover={{ x: 4 }}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${m.completed ? 'border-green-500/20 bg-green-500/5' : 'border-white/8 glass hover:bg-white/5'}`}>
                  <span className="text-slate-500 text-xs w-5 text-center">{i + 1}</span>
                  {typeIcon(m.type)}
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${m.completed ? 'text-slate-400 line-through' : 'text-white'}`}>{m.title}</p>
                    {m.duration && <p className="text-xs text-slate-500">{m.duration}</p>}
                  </div>
                  {m.completed && <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.15 }}
            className="glass-strong rounded-2xl p-5 border border-white/8">
            <h3 className="font-semibold text-white mb-4">Instructor</h3>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                <span className="text-sm font-bold text-white">{course.instructor.name[0]}</span>
              </div>
              <div>
                <p className="text-sm font-medium text-white">{course.instructor.name}</p>
                <p className="text-xs text-slate-400">Instructor</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{course.instructor.bio}</p>
          </motion.div>

          <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.25 }}
            className="glass-strong rounded-2xl p-5 border border-white/8">
            <h3 className="font-semibold text-white mb-4">Actions</h3>
            <div className="space-y-2">
              <Link to="/student/exams"
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold hover:from-primary-500 hover:to-accent-500 transition-all">
                <BookOpen className="w-4 h-4" /> View Exams
              </Link>
              <button className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl glass border border-white/10 text-slate-300 text-sm hover:bg-white/5 transition-all">
                <Award className="w-4 h-4" /> Get Certificate
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
