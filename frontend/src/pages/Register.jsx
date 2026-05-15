import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'TEACHER'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuth();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await register(formData);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-panel p-10 md:p-12 w-full max-w-md border-t-4 border-accent animate-fade-in-up">
        <h2 className="text-4xl font-black mb-2 uppercase tracking-tight">Teacher Signup</h2>
        <p className="text-gray-400 mb-10">Create an account to manage your students and classes.</p>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-8 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-6">
          <div className="relative group">
            <User className="absolute left-4 top-4 text-gray-500 w-5 h-5 group-focus-within:text-accent transition-colors" />
            <input 
              type="text" 
              placeholder="Full Name" 
              className="glass-input pl-12"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required 
            />
          </div>

          <div className="relative group">
            <Mail className="absolute left-4 top-4 text-gray-500 w-5 h-5 group-focus-within:text-accent transition-colors" />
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
            <Lock className="absolute left-4 top-4 text-gray-500 w-5 h-5 group-focus-within:text-accent transition-colors" />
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
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-accent to-primary font-black text-white shadow-xl shadow-accent/20 hover:shadow-accent/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-8"
            disabled={loading}
          >
            {loading ? (
              <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <>
                CREATE TEACHER ACCOUNT
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-10 text-center text-sm">
          <span className="text-gray-500">Already have an account?</span>
          <button 
            onClick={() => navigate('/login')}
            className="ml-2 text-accent hover:text-primary font-bold transition-colors"
          >
            Login Here
          </button>
        </div>
      </div>
    </div>
  );
}
