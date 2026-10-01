import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Plus, Trash2, Save, ChevronDown, ChevronUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const examSchema = z.object({
  title:       z.string().min(5),
  description: z.string().min(10),
  courseId:    z.string().min(1,'Select a course'),
  duration:    z.coerce.number().min(5,'Min 5 minutes'),
  passingMarks:z.coerce.number().min(1),
  startTime:   z.string().min(1),
  endTime:     z.string().min(1),
});
type EF = z.infer<typeof examSchema>;

interface Question { id:string; text:string; type:'mcq'|'true-false'|'short'; options:string[]; correctAnswer:string; marks:number; }

const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/60 transition-all';

const mockCourses = [
  {_id:'1',title:'Data Structures & Algorithms'},
  {_id:'2',title:'Web Development with React'},
  {_id:'3',title:'Advanced TypeScript'},
];

export default function CreateExam() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [expandedQ, setExpandedQ] = useState<string|null>(null);

  const { register, handleSubmit, formState:{errors} } = useForm<EF>({
    resolver: zodResolver(examSchema), defaultValues: { duration:60, passingMarks:50 }
  });

  const addQuestion = () => {
    const q: Question = { id: Date.now().toString(), text:'', type:'mcq', options:['','','',''], correctAnswer:'0', marks:10 };
    setQuestions(qs => [...qs, q]);
    setExpandedQ(q.id);
  };

  const removeQuestion = (id:string) => setQuestions(qs => qs.filter(q => q.id!==id));

  const updateQ = (id:string, updates: Partial<Question>) =>
    setQuestions(qs => qs.map(q => q.id===id ? {...q,...updates} : q));

  const onSubmit = async (data: EF) => {
    if (questions.length === 0) { toast.error('Add at least one question'); return; }
    setLoading(true);
    await new Promise(r=>setTimeout(r,1500));
    toast.success('Exam created successfully!');
    navigate('/teacher/exams');
    setLoading(false);
  };

  const totalMarks = questions.reduce((s,q)=>s+Number(q.marks),0);

  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <Link to="/teacher/exams" className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-white transition-colors"><ArrowLeft className="w-4 h-4"/></Link>
        <div><h1 className="text-2xl font-bold text-white">Create Exam</h1><p className="text-slate-400 text-sm">Build a new examination</p></div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <motion.div initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} className="glass-strong rounded-2xl p-6 border border-white/8 space-y-5">
          <h2 className="font-semibold text-white">Exam Details</h2>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Title *</label>
            <input {...register('title')} placeholder="e.g. Midterm Examination" className={inputCls} />
            {errors.title && <p className="text-xs text-red-400 mt-1">{errors.title.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Description</label>
            <textarea {...register('description')} rows={3} placeholder="Exam instructions for students..." className={inputCls+' resize-none'} />
            {errors.description && <p className="text-xs text-red-400 mt-1">{errors.description.message}</p>}
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Course *</label>
              <select {...register('courseId')} className={inputCls+' cursor-pointer'}>
                <option value="">Select course</option>
                {mockCourses.map(c=><option key={c._id} value={c._id}>{c.title}</option>)}
              </select>
              {errors.courseId && <p className="text-xs text-red-400 mt-1">{errors.courseId.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Duration (minutes) *</label>
              <input {...register('duration')} type="number" placeholder="60" className={inputCls} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Start Time *</label>
              <input {...register('startTime')} type="datetime-local" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">End Time *</label>
              <input {...register('endTime')} type="datetime-local" className={inputCls} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Passing Marks</label>
            <input {...register('passingMarks')} type="number" className={inputCls} />
          </div>
        </motion.div>

        {/* Questions */}
        <motion.div initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:0.1}} className="glass-strong rounded-2xl p-6 border border-white/8">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-semibold text-white">Questions ({questions.length})</h2>
              <p className="text-xs text-slate-400">Total marks: <span className="text-primary-400 font-semibold">{totalMarks}</span></p>
            </div>
            <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} type="button" onClick={addQuestion}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary-600/80 hover:bg-primary-500 text-white text-sm font-medium transition-colors">
              <Plus className="w-4 h-4"/> Add Question
            </motion.button>
          </div>

          <div className="space-y-3">
            {questions.map((q,i)=>(
              <div key={q.id} className="glass rounded-xl border border-white/8 overflow-hidden">
                <div className="flex items-center justify-between p-4 cursor-pointer" onClick={()=>setExpandedQ(expandedQ===q.id?null:q.id)}>
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-600 to-accent-600 flex items-center justify-center text-xs font-bold text-white">{i+1}</div>
                    <p className="text-sm text-slate-300 truncate max-w-xs">{q.text||'New Question'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">{q.marks}m</span>
                    <button type="button" onClick={e=>{e.stopPropagation();removeQuestion(q.id)}} className="p-1 text-red-400 hover:text-red-300"><Trash2 className="w-3.5 h-3.5"/></button>
                    {expandedQ===q.id ? <ChevronUp className="w-4 h-4 text-slate-400"/> : <ChevronDown className="w-4 h-4 text-slate-400"/>}
                  </div>
                </div>

                <AnimatePresence>
                  {expandedQ===q.id && (
                    <motion.div initial={{height:0}} animate={{height:'auto'}} exit={{height:0}} className="overflow-hidden">
                      <div className="px-4 pb-4 space-y-3 border-t border-white/8 pt-3">
                        <div>
                          <label className="text-xs text-slate-400 mb-1 block">Question Text</label>
                          <textarea value={q.text} onChange={e=>updateQ(q.id,{text:e.target.value})} rows={2}
                            placeholder="Enter your question..." className={inputCls+' resize-none'} />
                        </div>
                        <div className="grid sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs text-slate-400 mb-1 block">Type</label>
                            <select value={q.type} onChange={e=>updateQ(q.id,{type:e.target.value as any})} className={inputCls+' cursor-pointer'}>
                              <option value="mcq">MCQ</option>
                              <option value="true-false">True/False</option>
                              <option value="short">Short Answer</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-slate-400 mb-1 block">Marks</label>
                            <input type="number" value={q.marks} onChange={e=>updateQ(q.id,{marks:Number(e.target.value)})} className={inputCls} />
                          </div>
                          <div>
                            <label className="text-xs text-slate-400 mb-1 block">Correct Answer</label>
                            {q.type==='true-false'
                              ? <select value={q.correctAnswer} onChange={e=>updateQ(q.id,{correctAnswer:e.target.value})} className={inputCls+' cursor-pointer'}>
                                  <option value="True">True</option>
                                  <option value="False">False</option>
                                </select>
                              : q.type==='mcq'
                              ? <select value={q.correctAnswer} onChange={e=>updateQ(q.id,{correctAnswer:e.target.value})} className={inputCls+' cursor-pointer'}>
                                  {[0,1,2,3].map(n=><option key={n} value={n}>Option {n+1}</option>)}
                                </select>
                              : <input value={q.correctAnswer} onChange={e=>updateQ(q.id,{correctAnswer:e.target.value})} placeholder="Manual grading" className={inputCls} />}
                          </div>
                        </div>
                        {q.type==='mcq' && (
                          <div className="grid sm:grid-cols-2 gap-2">
                            {q.options.map((opt,oi)=>(
                              <div key={oi}>
                                <label className="text-xs text-slate-500 mb-1 block">Option {oi+1}</label>
                                <input value={opt} onChange={e=>{const o=[...q.options];o[oi]=e.target.value;updateQ(q.id,{options:o});}}
                                  placeholder={`Option ${oi+1}`} className={inputCls} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
            {questions.length===0 && (
              <div className="text-center py-10 text-slate-500">
                <ClipboardListIcon className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No questions yet. Click "Add Question" to start.</p>
              </div>
            )}
          </div>
        </motion.div>

        <div className="flex gap-3">
          <Link to="/teacher/exams" className="flex-1 py-3 glass rounded-xl border border-white/10 text-slate-300 text-sm text-center hover:bg-white/5 transition-colors">Cancel</Link>
          <motion.button whileHover={{scale:1.01}} whileTap={{scale:0.99}} type="submit" disabled={loading}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold text-sm flex items-center justify-center gap-2 glow-blue disabled:opacity-60">
            {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : <><Save className="w-4 h-4"/>Create Exam</>}
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
}

function ClipboardListIcon({className}:{className?:string}) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>;
}
