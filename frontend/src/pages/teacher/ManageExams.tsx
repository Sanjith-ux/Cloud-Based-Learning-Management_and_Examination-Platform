import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ClipboardList, Clock, Users, ToggleLeft, ToggleRight, Trash2, Eye, Edit } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

const mockExams = [
  { _id:'1', title:'Data Structures Final', course:'DSA', duration:60, questions:10, totalMarks:100, isPublished:true,  submissions:42, startTime: new Date(Date.now()-3600000).toISOString(), endTime: new Date(Date.now()+86400000).toISOString() },
  { _id:'2', title:'Web Dev Midterm',       course:'WD',  duration:45, questions:8,  totalMarks:80,  isPublished:true,  submissions:38, startTime: new Date(Date.now()-86400000).toISOString(), endTime: new Date(Date.now()+172800000).toISOString() },
  { _id:'3', title:'React Components Quiz', course:'WD',  duration:30, questions:5,  totalMarks:50,  isPublished:false, submissions:0,  startTime: new Date(Date.now()+86400000).toISOString(), endTime: new Date(Date.now()+259200000).toISOString() },
];

const cv = { hidden:{opacity:0}, show:{opacity:1,transition:{staggerChildren:0.08}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

export default function ManageExams() {
  const [exams, setExams] = useState(mockExams);
  const [deleteId, setDeleteId] = useState<string|null>(null);

  const togglePublish = (id: string) => {
    setExams(es => es.map(e => e._id===id ? {...e, isPublished:!e.isPublished} : e));
    toast.success('Exam status updated');
  };

  const deleteExam = (id: string) => {
    setExams(es => es.filter(e => e._id!==id));
    setDeleteId(null);
    toast.success('Exam deleted');
  };

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Manage Exams</h1>
          <p className="text-slate-400 text-sm mt-1">Create and manage examinations</p>
        </div>
        <Link to="/teacher/exams/create">
          <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white text-sm font-semibold glow-blue">
            <Plus className="w-4 h-4" /> Create Exam
          </motion.button>
        </Link>
      </motion.div>

      <motion.div variants={ci} className="grid gap-4">
        {exams.map((exam, i) => (
          <motion.div key={exam._id} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*0.07}}
            className="glass-strong rounded-2xl p-5 border border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0">
                <ClipboardList className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">{exam.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Course: {exam.course}</p>
                <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                  <span><Clock className="w-3 h-3 inline mr-1" />{exam.duration} min</span>
                  <span>{exam.questions} questions · {exam.totalMarks} marks</span>
                  <span><Users className="w-3 h-3 inline mr-1" />{exam.submissions} submitted</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Ends {formatDistanceToNow(new Date(exam.endTime), {addSuffix:true})}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button onClick={()=>togglePublish(exam._id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${exam.isPublished ? 'border-green-500/40 bg-green-500/10 text-green-400' : 'border-white/10 glass text-slate-400'}`}>
                {exam.isPublished ? <><ToggleRight className="w-3.5 h-3.5"/>Published</> : <><ToggleLeft className="w-3.5 h-3.5"/>Draft</>}
              </button>
              <Link to="/teacher/results">
                <button className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-blue-400 transition-colors"><Eye className="w-4 h-4"/></button>
              </Link>
              <button className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-amber-400 transition-colors"><Edit className="w-4 h-4"/></button>
              <button onClick={()=>setDeleteId(exam._id)} className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-red-400 transition-colors"><Trash2 className="w-4 h-4"/></button>
            </div>
          </motion.div>
        ))}
      </motion.div>

      <AnimatePresence>
        {deleteId && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{scale:0.9}} animate={{scale:1}} exit={{scale:0.9}}
              className="glass-strong rounded-2xl p-6 max-w-sm w-full border border-red-500/30">
              <h3 className="text-lg font-bold text-white mb-2">Delete Exam?</h3>
              <p className="text-slate-400 text-sm mb-5">All questions and submissions will be permanently deleted.</p>
              <div className="flex gap-3">
                <button onClick={()=>setDeleteId(null)} className="flex-1 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm">Cancel</button>
                <button onClick={()=>deleteExam(deleteId)} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
