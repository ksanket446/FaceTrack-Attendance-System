import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, ShieldCheck } from 'lucide-react';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background text-white font-sans selection:bg-primary selection:text-white relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 blur-[120px] -z-10 animate-pulse"></div>
      <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/5 blur-[120px] -z-10"></div>

      {/* Navbar */}
      <nav className="glass-panel mx-4 mt-4 md:mx-8 md:mt-6 p-4 border-b border-white/5 flex justify-between items-center z-50">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => navigate('/admin')}>
          <div className="bg-gradient-to-tr from-primary to-accent p-2 rounded-xl shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-black uppercase tracking-tighter hidden md:block">FaceTrack <span className="text-primary">Pro</span></h1>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-3 px-4 py-2 bg-white/5 rounded-full border border-white/5">
            <User className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold">{user?.name}</span>
            <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded font-black">{user?.role}</span>
          </div>
          
          <button 
            onClick={handleLogout}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all border border-white/5 group"
            title="Logout"
          >
            <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
