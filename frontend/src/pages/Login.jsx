import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, ArrowRight, Camera } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const user = await login(formData.email, formData.password);
      if (user.role === 'TEACHER' || user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        // If a student happens to login, send them to kiosk for now or show error
        navigate('/kiosk');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-12 items-center">
        
        {/* Left Side: Branding */}
        <div className="hidden md:block space-y-8">
          <div className="inline-block p-4 bg-primary/10 rounded-3xl border border-primary/20">
            <ShieldCheck className="w-12 h-12 text-primary" />
          </div>
          <h1 className="text-7xl font-black tracking-tighter leading-none">
            SMART <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">ATTENDANCE</span>
          </h1>
          <p className="text-gray-400 text-xl max-w-md">
            The next generation of real-time smart attendance management. Effortless, secure, and instant.
          </p>
          <div className="pt-8">
            <button 
              onClick={() => navigate('/kiosk')}
              className="px-8 py-4 rounded-2xl border border-white/10 hover:bg-white/5 transition-all flex items-center gap-4 group"
            >
              <Camera className="w-6 h-6 text-primary" />
              <div className="text-left">
                <p className="font-bold">Launch Kiosk Mode</p>
                <p className="text-xs text-gray-500">Public terminal for face check-in</p>
              </div>
              <ArrowRight className="w-4 h-4 ml-4 group-hover:translate-x-2 transition-transform" />
            </button>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="glass-panel p-10 md:p-12 border-t-4 border-primary animate-fade-in-up">
          <h2 className="text-4xl font-black mb-2 uppercase tracking-tight">Teacher Login</h2>
          <p className="text-gray-400 mb-10">Access your dashboard to manage classes and students.</p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-8 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="relative group">
              <Mail className="absolute left-4 top-4 text-gray-500 w-5 h-5 group-focus-within:text-primary transition-colors" />
              <input 
                type="email" 
                placeholder="Email Address" 
                className="glass-input pl-12"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required 
              />
            </div>

            <div className="relative group">
              <Lock className="absolute left-4 top-4 text-gray-500 w-5 h-5 group-focus-within:text-primary transition-colors" />
              <input 
                type="password" 
                placeholder="Password" 
                className="glass-input pl-12"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required 
              />
            </div>

            <button 
              type="submit" 
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-primary to-accent font-black text-white shadow-xl shadow-primary/20 hover:shadow-primary/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-8"
              disabled={loading}
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  SIGN IN TO DASHBOARD
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-10 text-center text-sm">
            <span className="text-gray-500">Need a teacher account?</span>
            <button 
              onClick={() => navigate('/register')}
              className="ml-2 text-primary hover:text-accent font-bold transition-colors"
            >
              Contact Admin or Register
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
