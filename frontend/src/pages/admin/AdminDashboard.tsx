import { motion } from 'framer-motion';
import { Users, BookOpen, ClipboardList, TrendingUp, Activity, Server, ShieldCheck, AlertCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const stats = [
  { label:'Total Users',    value:'342',  change:'+12%', icon:<Users className="w-5 h-5"/>,       color:'from-blue-500 to-cyan-500',    bg:'bg-blue-500/10',    border:'border-blue-500/20' },
  { label:'Active Courses', value:'28',   change:'+3%',  icon:<BookOpen className="w-5 h-5"/>,     color:'from-purple-500 to-pink-500',  bg:'bg-purple-500/10',  border:'border-purple-500/20' },
  { label:'Total Exams',    value:'45',   change:'+8%',  icon:<ClipboardList className="w-5 h-5"/>,color:'from-amber-500 to-orange-500', bg:'bg-amber-500/10',   border:'border-amber-500/20' },
  { label:'Submissions',    value:'1,284',change:'+24%', icon:<TrendingUp className="w-5 h-5"/>,   color:'from-green-500 to-emerald-500', bg:'bg-green-500/10',  border:'border-green-500/20' },
];

const growthData = [
  {month:'Apr',users:210,courses:18},{month:'May',users:245,courses:21},
  {month:'Jun',users:268,courses:23},{month:'Jul',users:290,courses:25},
  {month:'Aug',users:318,courses:27},{month:'Sep',users:342,courses:28},
];

const roleData = [
  {name:'Students',value:290,color:'#0ea5e9'},
  {name:'Teachers',value:42, color:'#d946ef'},
  {name:'Admins',  value:10, color:'#6366f1'},
];

const recentUsers = [
  {name:'Alice Johnson',email:'alice@edu.com',role:'student',joined:'2 hours ago'},
  {name:'Dr. Smith',    email:'smith@edu.com',role:'teacher',joined:'1 day ago'},
  {name:'Bob Lee',      email:'bob@edu.com',  role:'student',joined:'2 days ago'},
  {name:'Carol Davis',  email:'carol@edu.com',role:'teacher',joined:'3 days ago'},
];

const cv = { hidden:{opacity:0}, show:{opacity:1,transition:{staggerChildren:0.08}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

const roleColor = {student:'bg-blue-500/15 text-blue-400 border-blue-500/30', teacher:'bg-purple-500/15 text-purple-400 border-purple-500/30', admin:'bg-red-500/15 text-red-400 border-red-500/30'};

export default function AdminDashboard() {
  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-8">
      <motion.div variants={ci} className="relative overflow-hidden glass-strong rounded-2xl p-6 border border-red-500/20">
        <div className="absolute inset-0 bg-gradient-to-r from-red-600/10 to-orange-600/10"/>
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-sm mb-1">Admin Panel 👑</p>
            <h1 className="text-2xl font-bold text-white">System Overview</h1>
            <p className="text-slate-400 text-sm mt-1">Platform health and statistics</p>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <div className="glass rounded-xl px-4 py-2 border border-green-500/20">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"/>
                <span className="text-xs text-green-400 font-medium">All Systems Operational</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div variants={ci} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s=>(
          <motion.div key={s.label} whileHover={{y:-2,scale:1.01}} className={`glass-strong rounded-xl p-4 border ${s.border}`}>
            <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center mb-3`}>
              <div className={`bg-gradient-to-br ${s.color} bg-clip-text text-transparent`}>{s.icon}</div>
            </div>
            <p className="text-2xl font-bold text-white">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
            <p className="text-xs text-green-400 mt-1">{s.change} this month</p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        <motion.div variants={ci} className="lg:col-span-2 glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-5">Platform Growth</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={growthData}>
              <defs>
                <linearGradient id="uG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#0ea5e9" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
              <XAxis dataKey="month" stroke="#64748b" tick={{fontSize:12}}/>
              <YAxis stroke="#64748b" tick={{fontSize:12}}/>
              <Tooltip contentStyle={{background:'rgba(15,15,26,0.95)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'10px',color:'#e2e8f0'}}/>
              <Area type="monotone" dataKey="users" stroke="#0ea5e9" strokeWidth={2} fill="url(#uG)" name="Users"/>
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-5">User Roles</h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={roleData} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3}>
                {roleData.map((e,i)=><Cell key={i} fill={e.color} fillOpacity={0.85}/>)}
              </Pie>
              <Tooltip contentStyle={{background:'rgba(15,15,26,0.95)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'10px',color:'#e2e8f0'}}/>
              <Legend wrapperStyle={{color:'#94a3b8',fontSize:12}}/>
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
        <h2 className="text-lg font-semibold text-white mb-5">Recent Registrations</h2>
        <div className="space-y-3">
          {recentUsers.map((u,i)=>(
            <motion.div key={i} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*0.05}}
              className="flex items-center justify-between glass rounded-xl p-3 border border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-sm font-bold text-white">
                  {u.name[0]}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{u.name}</p>
                  <p className="text-xs text-slate-400">{u.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs px-2 py-0.5 rounded-full border capitalize font-medium ${roleColor[u.role as keyof typeof roleColor]}`}>{u.role}</span>
                <span className="text-xs text-slate-500">{u.joined}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
