import { useState, useEffect } from 'react';
import { Play, Square, Users, Download, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [qrCode, setQrCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [liveFeed, setLiveFeed] = useState([]);
  
  // Hardcoded subject ID for demo purposes
  const DEMO_SUBJECT_ID = 1;

  const toggleSession = async () => {
    setLoading(true);
    try {
      if (!isSessionActive) {
        // Start a new session
        const response = await api.post('/sessions/start', {
          subjectId: DEMO_SUBJECT_ID,
          durationMinutes: 60
        });
        const session = response.data;
        setActiveSessionId(session.id);
        setQrCode(session.qrCode);
        setIsSessionActive(true);
        setLiveFeed([]);
      } else {
        // Stop session
        if (activeSessionId) {
          await api.post(`/sessions/${activeSessionId}/stop`);
        }
        setIsSessionActive(false);
        setActiveSessionId(null);
        setQrCode(null);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle session. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <header className="flex justify-between items-center glass-panel p-4">
        <div>
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
            Welcome, {user?.name || 'Admin'}
          </h2>
          <p className="text-sm text-gray-400">Database Systems - CS301</p>
        </div>
        <div className="flex gap-3">
          <button className="glass-button !py-2 !px-4 flex gap-2 items-center text-sm">
            <Download className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-panel p-6 flex flex-col items-center justify-center text-center">
            <h3 className="text-lg font-semibold mb-6">Session Control</h3>
            
            <button 
              onClick={toggleSession}
              disabled={loading}
              className={`w-40 h-40 rounded-full flex flex-col items-center justify-center gap-2 transition-all shadow-2xl ${isSessionActive ? 'bg-red-500 hover:bg-red-600 shadow-red-500/50 animate-pulse' : 'bg-gradient-to-tr from-primary to-accent shadow-primary/50 hover:scale-105'}`}
            >
              {isSessionActive ? (
                <>
                  <Square className="w-10 h-10 fill-white" />
                  <span className="font-bold text-lg">{loading ? 'Stopping...' : 'Stop'}</span>
                </>
              ) : (
                <>
                  <Play className="w-10 h-10 fill-white ml-2" />
                  <span className="font-bold text-lg">{loading ? 'Starting...' : 'Start Session'}</span>
                </>
              )}
            </button>

            {isSessionActive && qrCode && (
              <div className="mt-8 p-4 bg-white rounded-xl shadow-lg">
                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${qrCode}`} alt="QR" className="mx-auto" />
                <p className="text-gray-800 font-mono mt-3 font-bold tracking-widest text-xs truncate max-w-[150px]" title={qrCode}>{qrCode}</p>
                <p className="text-gray-500 text-xs mt-1">Students can scan this QR code to mark attendance</p>
              </div>
            )}
          </div>

          <div className="glass-panel p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-accent"/> Pending Corrections</h3>
            <div className="space-y-3">
              {[1].map(i => (
                <div key={i} className="bg-white/5 p-3 rounded-lg border border-white/10 text-sm">
                  <div className="flex justify-between mb-2">
                    <span className="font-bold">John Doe</span>
                    <span className="text-gray-400">Oct 12</span>
                  </div>
                  <p className="text-gray-300 text-xs mb-3">Marked absent but I was present in the back row.</p>
                  <div className="flex gap-2">
                    <button className="flex-1 bg-green-500/20 text-green-400 py-1 rounded border border-green-500/30 hover:bg-green-500/30">Approve</button>
                    <button className="flex-1 bg-red-500/20 text-red-400 py-1 rounded border border-red-500/30 hover:bg-red-500/30">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="glass-panel p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Users className="w-6 h-6 text-primary" /> Live Attendance Feed
              </h3>
              <div className="flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                  {isSessionActive && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
                  <span className={`relative inline-flex rounded-full h-3 w-3 ${isSessionActive ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                </span>
                <span className="text-sm font-medium text-gray-300">{isSessionActive ? 'Live' : 'Offline'}</span>
              </div>
            </div>

            <div className="flex-1 overflow-auto space-y-3 pr-2">
              {liveFeed.length === 0 ? (
                <div className="h-full flex items-center justify-center text-gray-500 italic">
                  {isSessionActive ? 'Waiting for students to mark attendance...' : 'No active session.'}
                </div>
              ) : (
                liveFeed.map((student, idx) => (
                  <div key={student.id} className="bg-white/5 border border-white/10 p-4 rounded-xl flex justify-between items-center animate-fade-in-up" style={{ animationDelay: `${idx * 50}ms` }}>
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center font-bold text-lg">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold">{student.name}</p>
                        <p className="text-xs text-gray-400">{student.roll}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs px-2 py-1 rounded-full border ${student.method === 'FACE' ? 'border-primary text-primary bg-primary/10' : 'border-accent text-accent bg-accent/10'}`}>
                        {student.method}
                      </span>
                      <p className="text-sm text-gray-300 mt-2">{student.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
