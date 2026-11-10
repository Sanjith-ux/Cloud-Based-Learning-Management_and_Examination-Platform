import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Trash2, Edit, UserCheck, UserX, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

const mockUsers = [
  {_id:'1',name:'Alice Johnson', email:'alice@edu.com',  role:'student', isActive:true,  joined:'2026-09-01'},
  {_id:'2',name:'Dr. Smith',     email:'smith@edu.com',  role:'teacher', isActive:true,  joined:'2026-08-15'},
  {_id:'3',name:'Bob Lee',       email:'bob@edu.com',    role:'student', isActive:false, joined:'2026-09-10'},
  {_id:'4',name:'Carol Davis',   email:'carol@edu.com',  role:'teacher', isActive:true,  joined:'2026-08-20'},
  {_id:'5',name:'Emma Wilson',   email:'emma@edu.com',   role:'student', isActive:true,  joined:'2026-09-15'},
  {_id:'6',name:'Admin User',    email:'admin@edu.com',  role:'admin',   isActive:true,  joined:'2026-07-01'},
];

const roleBadge = (r:string) =>
  r==='student' ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
  : r==='teacher' ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
  : 'bg-red-500/15 text-red-400 border-red-500/30';

const cv = { hidden:{opacity:0}, show:{opacity:1,transition:{staggerChildren:0.06}} };
const ci = { hidden:{opacity:0,y:20}, show:{opacity:1,y:0} };

export default function ManageUsers() {
  const [users, setUsers] = useState(mockUsers);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [deleteId, setDeleteId] = useState<string|null>(null);

  const filtered = users.filter(u =>
    (search==='' || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())) &&
    (roleFilter==='all' || u.role===roleFilter)
  );

  const toggleActive = (id:string) => {
    setUsers(us=>us.map(u=>u._id===id?{...u,isActive:!u.isActive}:u));
    toast.success('User status updated');
  };

  const deleteUser = (id:string) => {
    setUsers(us=>us.filter(u=>u._id!==id));
    setDeleteId(null);
    toast.success('User deleted');
  };

  return (
    <motion.div variants={cv} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={ci}>
        <h1 className="text-2xl font-bold text-white">Manage Users</h1>
        <p className="text-slate-400 text-sm mt-1">View and manage all platform users</p>
      </motion.div>

      <motion.div variants={ci} className="glass-strong rounded-2xl p-4 border border-white/8 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name or email..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/50 transition-all"/>
        </div>
        <div className="flex gap-2">
          {['all','student','teacher','admin'].map(r=>(
            <button key={r} onClick={()=>setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${roleFilter===r?'bg-primary-500/20 border border-primary-500/50 text-primary-300':'glass border-white/10 text-slate-400 hover:bg-white/5'}`}>
              {r}
            </button>
          ))}
        </div>
      </motion.div>

      <motion.div variants={ci} className="glass-strong rounded-2xl border border-white/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/8">
                {['User','Role','Status','Joined','Actions'].map(h=>(
                  <th key={h} className="text-left px-5 py-4 text-xs font-medium text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((u,i)=>(
                <motion.tr key={u._id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}} transition={{delay:i*0.04}}
                  className="border-b border-white/5 last:border-0 hover:bg-white/2 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                        {u.name[0]}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{u.name}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full border capitalize font-medium ${roleBadge(u.role)}`}>{u.role}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.isActive?'text-green-400 bg-green-500/10':'text-slate-400 bg-white/5'}`}>
                      {u.isActive?'Active':'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-400">{u.joined}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={()=>toggleActive(u._id)}
                        className={`p-1.5 glass rounded-lg border border-white/10 transition-colors ${u.isActive?'text-green-400 hover:text-green-300':'text-slate-400 hover:text-green-400'}`}>
                        {u.isActive ? <UserCheck className="w-3.5 h-3.5"/> : <UserX className="w-3.5 h-3.5"/>}
                      </button>
                      <button className="p-1.5 glass rounded-lg border border-white/10 text-slate-400 hover:text-blue-400 transition-colors"><Edit className="w-3.5 h-3.5"/></button>
                      <button onClick={()=>setDeleteId(u._id)} className="p-1.5 glass rounded-lg border border-white/10 text-slate-400 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5"/></button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {filtered.length===0 && (
            <div className="text-center py-12 text-slate-500 text-sm">No users found</div>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {deleteId && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{scale:0.9}} animate={{scale:1}} exit={{scale:0.9}}
              className="glass-strong rounded-2xl p-6 max-w-sm w-full border border-red-500/30">
              <h3 className="text-lg font-bold text-white mb-2">Delete User?</h3>
              <p className="text-slate-400 text-sm mb-5">This action cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={()=>setDeleteId(null)} className="flex-1 py-2.5 glass rounded-xl border border-white/10 text-slate-300 text-sm">Cancel</button>
                <button onClick={()=>deleteUser(deleteId)} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
