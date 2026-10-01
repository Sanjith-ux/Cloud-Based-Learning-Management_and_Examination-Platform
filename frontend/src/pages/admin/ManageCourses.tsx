import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Users, Star, ToggleLeft, ToggleRight, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const mockCourses = [
  {_id:'1',title:'Data Structures & Algorithms',instructor:'Dr. Smith',  category:'CS',  level:'intermediate',students:245,isPublished:true, rating:4.8},
  {_id:'2',title:'Web Dev with React',          instructor:'Prof. Jane', category:'WD',  level:'beginner',     students:389,isPublished:true, rating:4.9},
  {_id:'3',title:'Machine Learning Basics',     instructor:'Dr. Lee',   category:'DS',  level:'advanced',     students:178,isPublished:true, rating:4.7},
  {_id:'4',title:'Advanced TypeScript',         instructor:'Prof. Kim',  category:'WD',  level:'advanced',     students:112,isPublished:false,rating:0  },
];

const cv = { hidden:{opacity:0}, show:{opacity:1,transition:{staggerChildren:0.07}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

export default function AdminManageCourses() {
  const [courses, setCourses] = useState(mockCourses);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string|null>(null);

  const filtered = courses.filter(c=>c.title.toLowerCase().includes(search.toLowerCase()));

  const toggle = (id:string) => {
    setCourses(cs=>cs.map(c=>c._id===id?{...c,isPublished:!c.isPublished}:c));
    toast.success('Course status updated');
  };

  const del = (id:string) => {
    setCourses(cs=>cs.filter(c=>c._id!==id));
    setDeleteId(null);
    toast.success('Course deleted');
  };

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">All Courses</h1>
        <p className="text-slate-400 text-sm mt-1">Manage all platform courses</p>
      </motion.div>

      <motion.div variants={ci} className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"/>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search courses..."
          className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/50 transition-all"/>
      </motion.div>

      <motion.div variants={ci} className="glass-strong rounded-2xl border border-white/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/8">
                {['Course','Instructor','Level','Students','Status','Rating','Actions'].map(h=>(
                  <th key={h} className="text-left px-5 py-4 text-xs font-medium text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c,i)=>(
                <motion.tr key={c._id} initial={{opacity:0}} animate={{opacity:1}} transition={{delay:i*0.05}}
                  className="border-b border-white/5 last:border-0 hover:bg-white/2 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-4 h-4 text-white"/>
                      </div>
                      <p className="text-sm font-medium text-white">{c.title}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-400">{c.instructor}</td>
                  <td className="px-5 py-3 text-xs text-slate-300 capitalize">{c.level}</td>
                  <td className="px-5 py-3 text-xs text-slate-300 flex items-center gap-1 mt-2"><Users className="w-3 h-3"/>{c.students}</td>
                  <td className="px-5 py-3">
                    <button onClick={()=>toggle(c._id)} className="flex items-center gap-1 text-xs">
                      {c.isPublished ? <><ToggleRight className="w-4 h-4 text-green-400"/><span className="text-green-400">Published</span></>
                                     : <><ToggleLeft className="w-4 h-4 text-slate-400"/><span className="text-slate-400">Draft</span></>}
                    </button>
                  </td>
                  <td className="px-5 py-3 text-xs text-amber-400">{c.rating>0?`⭐ ${c.rating}`:'—'}</td>
                  <td className="px-5 py-3">
                    <button onClick={()=>setDeleteId(c._id)} className="p-1.5 glass rounded-lg border border-white/10 text-slate-400 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5"/></button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      <AnimatePresence>
        {deleteId && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{scale:0.9}} animate={{scale:1}} exit={{scale:0.9}}
              className="glass-strong rounded-2xl p-6 max-w-sm w-full border border-red-500/30">
              <h3 className="text-lg font-bold text-white mb-2">Delete Course?</h3>
              <p className="text-slate-400 text-sm mb-5">This will permanently remove the course from the platform.</p>
              <div className="flex gap-3">
                <button onClick={()=>setDeleteId(null)} className="flex-1 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm">Cancel</button>
                <button onClick={()=>del(deleteId)} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
