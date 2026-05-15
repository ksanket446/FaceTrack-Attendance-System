import { useState, useEffect, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Camera, QrCode, AlertCircle, Bell, PieChart, CheckCircle, XCircle } from 'lucide-react';
import { QrReader } from 'react-qr-reader';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState([]);
  const [activeSessions, setActiveSessions] = useState([]);
  const [activeTab, setActiveTab] = useState('stats'); // stats, mark
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showConcernModal, setShowConcernModal] = useState(false);
  const [concernReason, setConcernReason] = useState('');
  const webcamRef = useRef(null);

  useEffect(() => {
    fetchData();
    const interval = setInterval(checkActiveSessions, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, []);

  // Tell the teacher we've joined as soon as an active session is detected
  useEffect(() => {
    if (activeSessions.length > 0) {
      joinClass(activeSessions[0].sessionId);
    }
  }, [activeSessions.length]);

  const joinClass = async (sessionId) => {
    try {
      await api.post(`/sessions/${sessionId}/join`);
    } catch (err) {
      console.error("Failed to notify teacher of presence");
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, sessionRes] = await Promise.all([
        api.get(`/analytics/student/${user.profileId}`),
        api.get('/sessions/active')
      ]);
      setStats(statsRes.data);
      setActiveSessions(sessionRes.data);
    } catch (err) {
      console.error("Failed to fetch dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const checkActiveSessions = async () => {
    try {
      const res = await api.get('/sessions/active');
      setActiveSessions(res.data);
    } catch (err) {
      console.error("Failed to check active sessions");
    }
  };

  const handleQrScan = async (result) => {
    // For react-qr-reader v3, result contains { text }
    if (!result?.text) return;
    const qrData = result.text;
    
    setFeedback({ type: 'info', message: 'Verifying QR token...' });
    
    try {
      await api.post('/attendance/mark/qr', {
        sessionId: activeSessions[0]?.sessionId,
        qrCode: qrData
      });
      setFeedback({ type: 'success', message: 'Attendance marked successfully!' });
      fetchData(); // Refresh stats
      setTimeout(() => setActiveTab('stats'), 3000);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Verification failed.' });
    }
  };

  const handleRaiseConcern = async (e) => {
    e.preventDefault();
    try {
      await api.post('/attendance/raise-concern', {
        sessionId: activeSessions[0]?.sessionId,
        reason: concernReason
      });
      setFeedback({ type: 'success', message: 'Concern raised. Teacher will review it.' });
      setShowConcernModal(false);
      setConcernReason('');
    } catch (err) {
      alert("Failed to raise concern");
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading Dashboard...</div>;

  return (
    <div className="space-y-8 animate-fade-in relative">
      {showConcernModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass-panel p-8 w-full max-w-md animate-scale-up border-t-4 border-primary">
            <h3 className="text-2xl font-bold mb-4">Raise a Concern</h3>
            <p className="text-gray-400 mb-6 text-sm">Describe why you cannot mark attendance (e.g. Camera not working, QR not visible).</p>
            <form onSubmit={handleRaiseConcern} className="space-y-4">
              <textarea 
                className="glass-input h-32 resize-none"
                placeholder="Enter reason..."
                value={concernReason}
                onChange={(e) => setConcernReason(e.target.value)}
                required
              />
              <div className="flex gap-4">
                <button type="button" onClick={() => setShowConcernModal(false)} className="flex-1 px-4 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 glass-button !py-3">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <header className="flex justify-between items-center glass-panel p-6 border-l-4 border-primary">
        <div>
          <h2 className="text-3xl font-bold">Student Dashboard</h2>
          <p className="text-gray-400">Welcome, <span className="text-white font-bold">{user.name}</span> (ID: {user.rollNumber})</p>
        </div>
        <div className="flex gap-4">
          <button 
             onClick={() => { setActiveTab('stats'); fetchData(); }}
             className={`px-4 py-2 rounded-lg font-bold transition-all ${activeTab === 'stats' ? 'bg-primary text-white' : 'bg-white/5 hover:bg-white/10'}`}
          >
            My Stats
          </button>
          <button 
             onClick={() => setActiveTab('mark')}
             className={`px-4 py-2 rounded-lg font-bold transition-all ${activeTab === 'mark' ? 'bg-primary text-white' : 'bg-white/5 hover:bg-white/10'}`}
          >
            Attendance
          </button>
        </div>
      </header>

      {activeTab === 'stats' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stats.length === 0 ? (
            <div className="md:col-span-3 glass-panel p-20 text-center text-gray-500 italic">
              No attendance records found yet.
            </div>
          ) : (
            stats.map(s => (
              <StatCard key={s.subjectId} stat={s} />
            ))
          )}
        </div>
      )}

      {activeTab === 'mark' && (
        <div className="max-w-2xl mx-auto space-y-6">
          {activeSessions.length > 0 ? (
            <div className="glass-panel p-8 space-y-8 text-center animate-scale-up relative">
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-primary">Class Session Active!</h3>
                <p className="text-gray-400">Scan the QR code displayed by your teacher for: <span className="text-white font-bold">{activeSessions[0].subjectName}</span></p>
              </div>

              {feedback && (
                <div className={`p-4 rounded-xl flex items-center gap-3 justify-center ${
                  feedback.type === 'success' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                  feedback.type === 'error' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                  'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                }`}>
                  {feedback.type === 'success' ? <CheckCircle className="w-5 h-5" /> : feedback.type === 'error' ? <XCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                  <p className="font-medium">{feedback.message}</p>
                </div>
              )}

              <div className="relative rounded-2xl overflow-hidden border-4 border-primary/20 bg-black shadow-2xl mx-auto max-w-sm aspect-square flex items-center justify-center">
                <QrReader
                  onResult={handleQrScan}
                  containerStyle={{ width: '100%', height: '100%' }}
                  constraints={{ facingMode: 'environment' }}
                  scanDelay={500}
                />
                <div className="absolute inset-0 border-2 border-primary/50 pointer-events-none animate-pulse"></div>
              </div>
              
              <div className="space-y-4">
                <p className="text-xs text-gray-500">Ensure the QR code is centered in the frame.</p>
                <div className="pt-4 border-t border-white/5">
                   <p className="text-sm text-gray-400 mb-2">Having trouble scanning?</p>
                   <button 
                     onClick={() => setShowConcernModal(true)}
                     className="text-primary hover:text-accent font-bold text-sm underline underline-offset-4"
                   >
                     Raise a Concern for Manual Correction
                   </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel p-16 text-center space-y-4 animate-fade-in">
              <div className="p-4 rounded-full bg-white/5 w-fit mx-auto">
                <Camera className="w-12 h-12 text-gray-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-400">No active class session currently available.</h3>
              <p className="text-gray-500 max-w-xs mx-auto">Please wait for your teacher to start the attendance session.</p>
              <button 
                onClick={checkActiveSessions}
                className="text-primary hover:underline font-bold text-sm"
              >
                Refresh Status
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ stat }) {
  const isGood = stat.attendancePercentage >= 75;
  return (
    <div className="glass-panel p-6 border-b-4 transition-all hover:-translate-y-1" style={{ borderBottomColor: isGood ? '#22c55e' : '#ef4444' }}>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h4 className="font-bold text-lg leading-tight">{stat.subjectName}</h4>
          <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">Subject Summary</p>
        </div>
        <div className={`p-2 rounded-lg ${isGood ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
          <PieChart className="w-5 h-5" />
        </div>
      </div>
      
      <div className="flex items-end gap-3 mb-4">
        <span className="text-5xl font-black">{Math.round(stat.attendancePercentage)}%</span>
        <span className={`text-sm font-bold mb-1 ${isGood ? 'text-green-500' : 'text-red-500'}`}>
          {isGood ? 'GOOD' : 'LOW'}
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Attended</span>
          <span className="font-bold">{stat.attendedSessions} Classes</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-400">Total Held</span>
          <span className="font-bold">{stat.totalSessions} Classes</span>
        </div>
        <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all duration-1000 ${isGood ? 'bg-green-500' : 'bg-red-500'}`}
            style={{ width: `${stat.attendancePercentage}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
}
