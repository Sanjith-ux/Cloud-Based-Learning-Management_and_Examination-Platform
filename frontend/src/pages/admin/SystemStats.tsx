import { motion } from 'framer-motion';
import { Server, Cpu, HardDrive, Activity, TrendingUp, Shield, Clock, CheckCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

const requestData = [
  {time:'00:00',requests:120},{time:'04:00',requests:80},{time:'08:00',requests:340},
  {time:'12:00',requests:520},{time:'16:00',requests:480},{time:'20:00',requests:390},{time:'Now',requests:265},
];

const errData = [
  {day:'Mon',errors:2},{day:'Tue',errors:0},{day:'Wed',errors:5},{day:'Thu',errors:1},
  {day:'Fri',errors:3},{day:'Sat',errors:0},{day:'Sun',errors:1},
];

const cv = { hidden:{opacity:0}, show:{opacity:1,transition:{staggerChildren:0.08}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

const health = [
  {service:'API Server',   status:'healthy', uptime:'99.9%', latency:'12ms',  icon:<Server className="w-4 h-4"/>},
  {service:'Database',     status:'healthy', uptime:'99.7%', latency:'3ms',   icon:<HardDrive className="w-4 h-4"/>},
  {service:'Auth Service', status:'healthy', uptime:'100%',  latency:'8ms',   icon:<Shield className="w-4 h-4"/>},
  {service:'File Storage', status:'warning', uptime:'98.2%', latency:'45ms',  icon:<HardDrive className="w-4 h-4"/>},
];

export default function SystemStats() {
  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">System Statistics</h1>
        <p className="text-slate-400 text-sm mt-1">Platform health, performance, and monitoring</p>
      </motion.div>

      <motion.div variants={ci} className="grid sm:grid-cols-4 gap-4">
        {[
          {label:'Uptime',      value:'99.9%',  icon:<Activity className="w-4 h-4"/>, color:'text-green-400', bg:'bg-green-500/10'},
          {label:'Avg Latency', value:'18ms',   icon:<Clock className="w-4 h-4"/>,    color:'text-blue-400',  bg:'bg-blue-500/10'},
          {label:'CPU Usage',   value:'34%',    icon:<Cpu className="w-4 h-4"/>,      color:'text-amber-400', bg:'bg-amber-500/10'},
          {label:'Memory',      value:'2.1 GB', icon:<HardDrive className="w-4 h-4"/>,color:'text-purple-400',bg:'bg-purple-500/10'},
        ].map(s=>(
          <motion.div key={s.label} whileHover={{y:-2}} className="glass-strong rounded-xl p-4 border border-white/8">
            <div className={`w-9 h-9 ${s.bg} rounded-lg flex items-center justify-center mb-3 ${s.color}`}>{s.icon}</div>
            <p className="text-xl font-bold text-white">{s.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Health Checks */}
      <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
        <h2 className="text-lg font-semibold text-white mb-4">Service Health</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {health.map((h,i)=>(
            <div key={i} className={`glass rounded-xl p-4 border ${h.status==='healthy'?'border-green-500/20':'border-yellow-500/20'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={h.status==='healthy'?'text-green-400':'text-yellow-400'}>{h.icon}</span>
                  <span className="text-sm font-medium text-white">{h.service}</span>
                </div>
                <div className={`w-2 h-2 rounded-full ${h.status==='healthy'?'bg-green-400 animate-pulse':'bg-yellow-400'}`}/>
              </div>
              <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                <span>Uptime: <span className="text-white font-medium">{h.uptime}</span></span>
                <span>Latency: <span className="text-white font-medium">{h.latency}</span></span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-4">API Requests (24h)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={requestData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
              <XAxis dataKey="time" stroke="#64748b" tick={{fontSize:11}}/>
              <YAxis stroke="#64748b" tick={{fontSize:11}}/>
              <Tooltip contentStyle={{background:'rgba(15,15,26,0.95)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'10px',color:'#e2e8f0'}}/>
              <Line type="monotone" dataKey="requests" stroke="#0ea5e9" strokeWidth={2} dot={false} name="Requests"/>
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div variants={ci} className="glass-strong rounded-2xl p-6 border border-white/8">
          <h2 className="text-lg font-semibold text-white mb-4">Errors This Week</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={errData} barSize={22}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
              <XAxis dataKey="day" stroke="#64748b" tick={{fontSize:11}}/>
              <YAxis stroke="#64748b" tick={{fontSize:11}} allowDecimals={false}/>
              <Tooltip contentStyle={{background:'rgba(15,15,26,0.95)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'10px',color:'#e2e8f0'}}/>
              <Bar dataKey="errors" fill="#ef4444" radius={[4,4,0,0]} fillOpacity={0.8} name="Errors"/>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </motion.div>
  );
}
