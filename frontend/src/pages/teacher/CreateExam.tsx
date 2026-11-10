import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Plus, Trash2, Save, ChevronDown, ChevronUp, Lock } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { coursesApi } from '../../api/courses';
import { examsApi } from '../../api/exams';
import { apiErrorMessage } from '../../api/errors';
import type { Course, Exam, QuestionInput, QuestionType } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const examSchema = z.object({
  title:       z.string().trim().min(5, 'At least 5 characters').max(200),
  description: z.string().max(5000),
  courseId:    z.string().min(1,'Select a course'),
  duration:    z.coerce.number().int().min(5,'Min 5 minutes').max(600, 'Max 600 minutes'),
  passingMarks:z.coerce.number().int().min(0),
  startTime:   z.string().min(1, 'Required'),
  endTime:     z.string().min(1, 'Required'),
  publishNow:  z.boolean(),
}).refine((v) => !v.startTime || !v.endTime || new Date(v.endTime) > new Date(v.startTime), {
  message: 'End time must be after the start time', path: ['endTime'],
});
type EF = z.infer<typeof examSchema>;

interface FormQuestion { key:string; text:string; type:QuestionType; options:string[]; correctAnswer:string; marks:number; }

const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/60 transition-all disabled:opacity-60';

const toLocalInput = (iso: string) => format(new Date(iso), "yyyy-MM-dd'T'HH:mm");
const newKey = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function toFormQuestion(q: NonNullable<Exam['questions']>[number]): FormQuestion {
  return {
    key: String(q.id), text: q.text, type: q.type, marks: q.marks,
    options: q.options ?? ['', '', '', ''],
    correctAnswer: q.correct_answer ?? '',
  };
}

// Turns the form questions into the API format, or returns the first problem found
function buildQuestions(questions: FormQuestion[]): { questions?: QuestionInput[]; error?: string } {
  const result: QuestionInput[] = [];
  for (const [i, q] of questions.entries()) {
    const label = `Question ${i + 1}`;
    if (!q.text.trim()) return { error: `${label}: enter the question text` };
    if (!Number.isInteger(q.marks) || q.marks < 1) return { error: `${label}: marks must be at least 1` };

    if (q.type === 'mcq') {
      // Blank options are dropped, so the correct index is remapped to the remaining ones
      const kept = q.options.map((text, index) => ({ text: text.trim(), index })).filter((o) => o.text);
      if (kept.length < 2) return { error: `${label}: fill in at least 2 options` };
      const correct = kept.findIndex((o) => o.index === Number(q.correctAnswer));
      if (correct < 0) return { error: `${label}: the correct option is empty` };
      result.push({ text: q.text.trim(), type: 'mcq', options: kept.map((o) => o.text), correct_answer: correct, marks: q.marks });
    } else if (q.type === 'true-false') {
      result.push({ text: q.text.trim(), type: 'true-false', correct_answer: q.correctAnswer === 'False' ? 'False' : 'True', marks: q.marks });
    } else {
      result.push({ text: q.text.trim(), type: 'short', correct_answer: q.correctAnswer.trim(), marks: q.marks });
    }
  }
  return { questions: result };
}

export default function CreateExam() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<FormQuestion[]>([]);
  const [expandedQ, setExpandedQ] = useState<string|null>(null);

  // Once students have submitted, scoring cannot change (the API rejects it too)
  const locked = isEdit && (exam?.submission_count ?? 0) > 0;

  const { register, handleSubmit, reset, formState:{errors} } = useForm<EF>({
    resolver: zodResolver(examSchema),
    defaultValues: { title:'', description:'', courseId:'', duration:60, passingMarks:50, startTime:'', endTime:'', publishNow:false },
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [coursesResponse, examResponse] = await Promise.all([
          coursesApi.getTeacherCourses(),
          id ? examsApi.getById(id) : Promise.resolve(null),
        ]);
        if (cancelled) return;
        setCourses(coursesResponse.data.data);
        if (examResponse) {
          const loaded = examResponse.data.data;
          setExam(loaded);
          setQuestions((loaded.questions ?? []).map(toFormQuestion));
          reset({
            title: loaded.title, description: loaded.description, courseId: String(loaded.course_id),
            duration: loaded.duration, passingMarks: loaded.passing_marks,
            startTime: toLocalInput(loaded.start_time), endTime: toLocalInput(loaded.end_time),
            publishNow: false,
          });
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(apiErrorMessage(error, isEdit ? 'Unable to load this exam' : 'Unable to load your courses'));
          if (isEdit) navigate('/teacher/exams');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, isEdit, navigate, reset]);

  const addQuestion = () => {
    const q: FormQuestion = { key: newKey(), text:'', type:'mcq', options:['','','',''], correctAnswer:'0', marks:10 };
    setQuestions(qs => [...qs, q]);
    setExpandedQ(q.key);
  };

  const removeQuestion = (key:string) => setQuestions(qs => qs.filter(q => q.key!==key));

  const updateQ = (key:string, updates: Partial<FormQuestion>) =>
    setQuestions(qs => qs.map(q => q.key===key ? {...q,...updates} : q));

  const changeType = (q: FormQuestion, type: QuestionType) => {
    const defaults: Record<QuestionType, Partial<FormQuestion>> = {
      'mcq': { correctAnswer: '0', options: q.options.length ? q.options : ['', '', '', ''] },
      'true-false': { correctAnswer: 'True' },
      'short': { correctAnswer: '' },
    };
    updateQ(q.key, { type, ...defaults[type] });
  };

  const totalMarks = questions.reduce((s,q)=>s+Number(q.marks || 0),0);

  const onSubmit = async (data: EF) => {
    const built = buildQuestions(questions);
    if (!locked) {
      if (questions.length === 0) { toast.error('Add at least one question'); return; }
      if (built.error) { toast.error(built.error); return; }
      if (data.passingMarks > totalMarks) { toast.error(`Passing marks cannot be more than the total (${totalMarks})`); return; }
    }

    const common = {
      title: data.title.trim(),
      description: data.description.trim(),
      start_time: new Date(data.startTime).toISOString(),
      end_time: new Date(data.endTime).toISOString(),
    };

    setSaving(true);
    try {
      if (isEdit && exam) {
        await examsApi.update(exam.id, locked ? common : {
          ...common, duration: data.duration, passing_marks: data.passingMarks, questions: built.questions!,
        });
        toast.success('Exam updated');
      } else {
        const created = await examsApi.create({
          ...common, course_id: Number(data.courseId), duration: data.duration,
          passing_marks: data.passingMarks, questions: built.questions!,
        });
        if (data.publishNow) {
          await examsApi.setPublished(created.data.data.id, true);
          toast.success('Exam created and published');
        } else {
          toast.success('Exam saved as a draft. Publish it from Manage Exams.');
        }
      }
      navigate('/teacher/exams');
    } catch (error) {
      toast.error(apiErrorMessage(error, 'Unable to save the exam'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-16 flex justify-center"><LoadingSpinner size="lg" text="Loading..." /></div>;

  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <Link to="/teacher/exams" className="p-2 glass rounded-lg border border-white/10 text-slate-400 hover:text-white transition-colors"><ArrowLeft className="w-4 h-4"/></Link>
        <div>
          <h1 className="text-2xl font-bold text-white">{isEdit ? 'Edit Exam' : 'Create Exam'}</h1>
          <p className="text-slate-400 text-sm">{isEdit ? exam?.title : 'Build a new examination'}</p>
        </div>
      </div>

      {locked && (
        <div className="glass-strong rounded-xl p-4 border border-yellow-500/30 bg-yellow-500/5 flex items-start gap-3">
          <Lock className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-yellow-200">
            {exam?.submission_count} student(s) have already submitted, so questions, duration and passing marks are locked.
            You can still change the title, description and times.
          </p>
        </div>
      )}

      {!isEdit && courses.length === 0 && (
        <div className="glass-strong rounded-xl p-4 border border-blue-500/30 text-sm text-blue-200">
          You need a course first. <Link to="/teacher/courses/create" className="underline">Create a course</Link>, then add exams to it.
        </div>
      )}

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
              <select {...register('courseId')} disabled={isEdit} className={inputCls+' cursor-pointer'}>
                <option value="">Select course</option>
                {courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              {errors.courseId && <p className="text-xs text-red-400 mt-1">{errors.courseId.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Duration (minutes) *</label>
              <input {...register('duration')} type="number" placeholder="60" disabled={locked} className={inputCls} />
              {errors.duration && <p className="text-xs text-red-400 mt-1">{errors.duration.message}</p>}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Start Time *</label>
              <input {...register('startTime')} type="datetime-local" className={inputCls} />
              {errors.startTime && <p className="text-xs text-red-400 mt-1">{errors.startTime.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">End Time *</label>
              <input {...register('endTime')} type="datetime-local" className={inputCls} />
              {errors.endTime && <p className="text-xs text-red-400 mt-1">{errors.endTime.message}</p>}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Passing Marks</label>
              <input {...register('passingMarks')} type="number" disabled={locked} className={inputCls} />
              {errors.passingMarks && <p className="text-xs text-red-400 mt-1">{errors.passingMarks.message}</p>}
            </div>
            {!isEdit && (
              <label className="flex items-center gap-2 text-sm text-slate-300 pb-3 cursor-pointer">
                <input {...register('publishNow')} type="checkbox" className="w-4 h-4 accent-primary-500" />
                Publish now (students can see it)
              </label>
            )}
          </div>
        </motion.div>

        {/* Questions */}
        <motion.div initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} transition={{delay:0.1}} className="glass-strong rounded-2xl p-6 border border-white/8">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-semibold text-white">Questions ({questions.length})</h2>
              <p className="text-xs text-slate-400">Total marks: <span className="text-primary-400 font-semibold">{totalMarks}</span></p>
            </div>
            {!locked && (
              <motion.button whileHover={{scale:1.03}} whileTap={{scale:0.97}} type="button" onClick={addQuestion}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary-600/80 hover:bg-primary-500 text-white text-sm font-medium transition-colors">
                <Plus className="w-4 h-4"/> Add Question
              </motion.button>
            )}
          </div>

          <fieldset disabled={locked} className="space-y-3">
            {questions.map((q,i)=>(
              <div key={q.key} className="glass rounded-xl border border-white/8 overflow-hidden">
                <div className="flex items-center justify-between p-4 cursor-pointer" onClick={()=>setExpandedQ(expandedQ===q.key?null:q.key)}>
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-600 to-accent-600 flex items-center justify-center text-xs font-bold text-white">{i+1}</div>
                    <p className="text-sm text-slate-300 truncate max-w-xs">{q.text||'New Question'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">{q.marks}m</span>
                    {!locked && (
                      <button type="button" aria-label={`Remove question ${i+1}`} onClick={e=>{e.stopPropagation();removeQuestion(q.key)}} className="p-1 text-red-400 hover:text-red-300"><Trash2 className="w-3.5 h-3.5"/></button>
                    )}
                    {expandedQ===q.key ? <ChevronUp className="w-4 h-4 text-slate-400"/> : <ChevronDown className="w-4 h-4 text-slate-400"/>}
                  </div>
                </div>

                <AnimatePresence>
                  {expandedQ===q.key && (
                    <motion.div initial={{height:0}} animate={{height:'auto'}} exit={{height:0}} className="overflow-hidden">
                      <div className="px-4 pb-4 space-y-3 border-t border-white/8 pt-3">
                        <div>
                          <label className="text-xs text-slate-400 mb-1 block">Question Text</label>
                          <textarea value={q.text} onChange={e=>updateQ(q.key,{text:e.target.value})} rows={2}
                            placeholder="Enter your question..." className={inputCls+' resize-none'} />
                        </div>
                        <div className="grid sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs text-slate-400 mb-1 block">Type</label>
                            <select value={q.type} onChange={e=>changeType(q, e.target.value as QuestionType)} className={inputCls+' cursor-pointer'}>
                              <option value="mcq">MCQ</option>
                              <option value="true-false">True/False</option>
                              <option value="short">Short Answer</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-slate-400 mb-1 block">Marks</label>
                            <input type="number" min={1} value={q.marks} onChange={e=>updateQ(q.key,{marks:Number(e.target.value)})} className={inputCls} />
                          </div>
                          <div>
                            <label className="text-xs text-slate-400 mb-1 block">Correct Answer</label>
                            {q.type==='true-false'
                              ? <select value={q.correctAnswer} onChange={e=>updateQ(q.key,{correctAnswer:e.target.value})} className={inputCls+' cursor-pointer'}>
                                  <option value="True">True</option>
                                  <option value="False">False</option>
                                </select>
                              : q.type==='mcq'
                              ? <select value={q.correctAnswer} onChange={e=>updateQ(q.key,{correctAnswer:e.target.value})} className={inputCls+' cursor-pointer'}>
                                  {q.options.map((_,n)=><option key={n} value={n}>Option {n+1}</option>)}
                                </select>
                              : <input value={q.correctAnswer} onChange={e=>updateQ(q.key,{correctAnswer:e.target.value})} placeholder="Leave empty for manual marking" className={inputCls} />}
                          </div>
                        </div>
                        {q.type==='mcq' && (
                          <div className="grid sm:grid-cols-2 gap-2">
                            {q.options.map((opt,oi)=>(
                              <div key={oi}>
                                <label className="text-xs text-slate-500 mb-1 block">Option {oi+1}</label>
                                <input value={opt} onChange={e=>{const o=[...q.options];o[oi]=e.target.value;updateQ(q.key,{options:o});}}
                                  placeholder={`Option ${oi+1}`} className={inputCls} />
                              </div>
                            ))}
                          </div>
                        )}
                        {q.type==='short' && (
                          <p className="text-xs text-slate-500">Answers are matched ignoring capitals and extra spaces. With no correct answer, the question is marked by hand.</p>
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
          </fieldset>
        </motion.div>

        <div className="flex gap-3">
          <Link to="/teacher/exams" className="flex-1 py-3 glass rounded-xl border border-white/10 text-slate-300 text-sm text-center hover:bg-white/5 transition-colors">Cancel</Link>
          <motion.button whileHover={{scale:1.01}} whileTap={{scale:0.99}} type="submit" disabled={saving}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold text-sm flex items-center justify-center gap-2 glow-blue disabled:opacity-60">
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : <><Save className="w-4 h-4"/>{isEdit ? 'Save Changes' : 'Create Exam'}</>}
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
}

function ClipboardListIcon({className}:{className?:string}) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>;
}
