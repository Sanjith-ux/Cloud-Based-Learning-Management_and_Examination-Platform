import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth';

const schema = z.object({
  name: z.string().min(2, 'At least 2 chars'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
  role: z.enum(['student', 'teacher']),
});
type FormData = z.infer<typeof schema>;

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema), defaultValues: { role: 'student' },
  });
  const selectedRole = watch('role');

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await authApi.register(data);
      login(res.data.token, res.data.user);
      toast.success('Account created!');
      navigate(`/${res.data.user.role}/dashboard`, { replace: true });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const field = 'w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary-500/60 transition-all';

  return (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
      <div className="glass-strong rounded-2xl p-8 border border-white/10 shadow-2xl neon-border">
        <h2 className="text-2xl font-bold text-white mb-1">Create Account</h2>
        <p className="text-slate-400 text-sm mb-6">Join EduCloud today</p>

        {/* Role Selector */}
        <div className="flex gap-3 mb-6">
          {(['student', 'teacher'] as const).map(role => (
            <button key={role} type="button" onClick={() => setValue('role', role)}
              className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all capitalize ${
                selectedRole === role
                  ? 'border-primary-500 bg-primary-500/15 text-primary-300'
                  : 'border-white/10 glass text-slate-400 hover:border-white/20'
              }`}>
              {role === 'student' ? '👨‍🎓' : '👨‍🏫'} {role}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {[
            { name: 'name',     type: 'text',     placeholder: 'Full Name',         Icon: User },
            { name: 'email',    type: 'email',    placeholder: 'you@example.com',   Icon: Mail },
            { name: 'password', type: 'password', placeholder: '••••••••',          Icon: Lock },
          ].map(({ name, type, placeholder, Icon }) => (
            <div key={name}>
              <div className="relative">
                <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input {...register(name as keyof FormData)} type={type} placeholder={placeholder} className={field} />
              </div>
              {errors[name as keyof FormData] && (
                <p className="text-xs text-red-400 mt-1">{errors[name as keyof FormData]?.message as string}</p>
              )}
            </div>
          ))}

          <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} type="submit" disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-semibold flex items-center justify-center gap-2 glow-blue disabled:opacity-60">
            {loading
              ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <> Create Account <ArrowRight className="w-4 h-4" /></>}
          </motion.button>
        </form>

        <p className="text-center text-sm text-slate-400 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium">Sign In</Link>
        </p>
      </div>
    </motion.div>
  );
}
