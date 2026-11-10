import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Users, CheckCircle, XCircle } from 'lucide-react';

const submissions = [
  { student:'Alice Johnson', exam:'DS Final', score:92, total:100, passed:true,  grade:'A+', time:'45 min', date:'2026-09-27' },
  { student:'Bob Smith',     exam:'DS Final', score:74, total:100, passed:true,  grade:'B',  time:'58 min', date:'2026-09-27' },
  { student:'Carol White',   exam:'DS Final', score:55, total:100, passed:true,  grade:'D',  time:'62 min', date:'2026-09-27' },
  { student:'David Brown',   exam:'DS Final', score:38, total:100, passed:false, grade:'F',  time:'60 min', date:'2026-09-27' },
  { student:'Emma Davis',    exam:'DS Final', score:88, total:100, passed:true,  grade:'A',  time:'50 min', date:'2026-09-27' },
];

const dist = [
  { range:'0-40',  count:1 }, { range:'41-50', count:0 },
  { range:'51-60', count:1 }, { range:'61-70', count:0 },
  { range:'71-80', count:1 }, { range:'81-90', count:1 },
  { range:'91-100',count:1 },
];

const cv = { hidden:{opacity:0}, show:{opacity:1,transition:{staggerChildren:0.08}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

const gradeColor = (g:string) =>
  g.startsWith('A') ? 'text-green-400' : g==='B' ? 'text-blue-400' : g==='C'||g==='D' ? 'text-yellow-400' : 'text-red-400';

export default function ViewResults() {
  const avg = Math.round(submissions.reduce((s,r)=>s+r.score,0)/submissions.length);
  const passed = submissions.filter(r=>r.passed).length;

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">Exam Results</h1>
        <p className="text-slate-400 text-sm mt-1">View student performance for your exams</p>
      </motion.div>

      <motion.div variants={ci} className="grid sm:grid-cols-3 gap-4">
        {[
          { label:'Average Score', value:`${avg}%`,        icon:<TrendingUp className="w-5 h-5"/>, color:'from-blue-500 to-cyan-500',    bg:'bg-blue-500/10',   border:'border-blue-500/20' },
          { label:'Pass Rate',     value:`${passed}/${submissions.length}`, icon:<CheckCircle className="w-5 h-5"/>, color:'from-green-500 to-emerald-500',bg:'bg-green-500/10', border:'border-green-500/20' },
          { label:'Submissions',   value:submissions.length.toString(), icon:<Users className="w-5 h-5"/>, color:'from-purple-500 to-pink-500',  bg:'bg-purple-500/10',border:'border-purple-500/20' },
        ].map(s=>(
          <motion.div key={s.label} whileHover={{y:-2}} className={`glass-strong rounded-xl p-4 border ${s.border}`}>
            <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center mb-3`}>
              <div className={`bg-gradient-to-br ${s.color} bg-clip-text text-transparent`}>{s.icon}</div>
            </div>
            <p className="text-2xl font-bold text-white">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
        <h2 className="text-lg font-semibold text-white mb-4">Score Distribution</h2>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={dist} barSize={24}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
            <XAxis dataKey="range" stroke="#64748b" tick={{fontSize:11}}/>
            <YAxis stroke="#64748b" tick={{fontSize:11}} allowDecimals={false}/>
            <Tooltip contentStyle={{background:'rgba(15,15,26,0.95)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'10px',color:'#e2e8f0'}}/>
            <Bar dataKey="count" fill="#0ea5e9" radius={[4,4,0,0]} fillOpacity={0.8} name="Students"/>
          </BarChart>
        </ResponsiveContainer>
      </motion.div>

      <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
        <h2 className="text-lg font-semibold text-white mb-5">Student Submissions</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                {['Student','Exam','Score','Grade','Status','Time','Date'].map(h=>(
                  <th key={h} className="text-left pb-3 text-xs font-medium text-slate-400 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {submissions.map((r,i)=>(
                <motion.tr key={i} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*0.05}}
                  className="border-b border-white/5 last:border-0 hover:bg-white/2 transition-colors">
                  <td className="py-3 pr-4 text-sm text-white font-medium">{r.student}</td>
                  <td className="py-3 pr-4 text-xs text-slate-400">{r.exam}</td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${r.passed?'bg-green-400':'bg-red-400'}`} style={{width:`${r.score}%`}}/>
                      </div>
                      <span className="text-sm text-slate-300">{r.score}/{r.total}</span>
                    </div>
                  </td>
                  <td className={`py-3 pr-4 font-bold text-sm ${gradeColor(r.grade)}`}>{r.grade}</td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 w-fit ${r.passed?'bg-green-500/15 text-green-400 border-green-500/30':'bg-red-500/15 text-red-400 border-red-500/30'}`}>
                      {r.passed ? <CheckCircle className="w-3 h-3"/> : <XCircle className="w-3 h-3"/>}
                      {r.passed?'Pass':'Fail'}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-400">{r.time}</td>
                  <td className="py-3 text-xs text-slate-400">{r.date}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
