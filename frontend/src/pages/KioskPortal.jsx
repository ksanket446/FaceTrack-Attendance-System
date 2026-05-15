import { useState, useEffect, useRef } from 'react';
import Webcam from 'react-webcam';
import api from '../api/axios';
import { Camera, User, RefreshCw, LogOut, CheckCircle, AlertCircle, Clock } from 'lucide-react';

const KioskPortal = () => {
  const [activeSessions, setActiveSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const webcamRef = useRef(null);

  useEffect(() => {
    fetchActiveSessions();
    const interval = setInterval(fetchActiveSessions, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchActiveSessions = async () => {
    try {
      const res = await api.get('/sessions/active');
      setActiveSessions(res.data);
    } catch (err) {
      console.error("Failed to fetch sessions");
    }
  };

  const captureAndIdentify = async () => {
    if (isProcessing || !selectedSession) return;
    
    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) return;

    setIsProcessing(true);
    setFeedback({ type: 'info', message: 'Identifying face...' });

    try {
      const res = await api.post('/attendance/kiosk/identify', {
        sessionId: selectedSession.sessionId,
        imageBase64: imageSrc
      });
      
      // The backend broadcasts the result via WebSocket to the teacher.
      // We can also handle local feedback if the backend returns the name.
      setFeedback({ type: 'success', message: 'Face captured. Checking records...' });
      
      // Auto clear feedback after 3s
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFeedback({ type: 'error', message: 'Server error. Please try again.' });
    } finally {
      setIsProcessing(false);
    }
  };

  // Auto-scan every 4 seconds if a session is selected
  useEffect(() => {
    let scanInterval;
    if (selectedSession && !isProcessing) {
      scanInterval = setInterval(captureAndIdentify, 4000);
    }
    return () => clearInterval(scanInterval);
  }, [selectedSession, isProcessing]);

  if (!selectedSession) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8">
        <div className="glass-panel p-8 w-full max-w-2xl text-center space-y-8 border-t-4 border-primary">
          <div className="space-y-2">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent uppercase tracking-widest">Attendance Kiosk</h1>
            <p className="text-gray-400">Please select an active session to begin</p>
          </div>

          <div className="grid gap-4">
            {activeSessions.length === 0 ? (
              <div className="p-12 bg-white/5 rounded-2xl border border-white/5 space-y-4">
                <Clock className="w-12 h-12 text-gray-600 mx-auto animate-pulse" />
                <p className="text-gray-500 italic">Waiting for a teacher to start a class...</p>
              </div>
            ) : (
              activeSessions.map(s => (
                <button 
                  key={s.sessionId}
                  onClick={() => setSelectedSession(s)}
                  className="p-6 bg-white/5 hover:bg-primary/20 border border-white/10 rounded-2xl transition-all flex items-center justify-between group"
                >
                  <div className="text-left">
                    <p className="font-bold text-xl group-hover:text-primary transition-colors">{s.subjectName}</p>
                    <p className="text-sm text-gray-500">Teacher: {s.startedBy}</p>
                  </div>
                  <Camera className="w-8 h-8 text-primary group-hover:scale-110 transition-transform" />
                </button>
              ))
            )}
          </div>
          
          <button onClick={fetchActiveSessions} className="flex items-center gap-2 mx-auto text-sm text-gray-500 hover:text-white transition-colors">
            <RefreshCw className="w-4 h-4" /> Refresh List
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-8 z-10 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent">
        <div>
          <h2 className="text-3xl font-black tracking-tighter text-white uppercase">{selectedSession.subjectName}</h2>
          <p className="text-primary font-bold tracking-widest text-xs">SMART KIOSK MODE ACTIVE</p>
        </div>
        <button 
          onClick={() => setSelectedSession(null)}
          className="p-4 bg-white/10 hover:bg-red-500/20 text-white rounded-full transition-all border border-white/10"
        >
          <LogOut className="w-6 h-6" />
        </button>
      </div>

      {/* Camera View */}
      <div className="flex-1 flex items-center justify-center relative">
        <Webcam
          ref={webcamRef}
          audio={false}
          screenshotFormat="image/jpeg"
          videoConstraints={{ facingMode: "user", width: 1280, height: 720 }}
          className="w-full h-full object-cover"
        />
        
        {/* Face Overlay Frame */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[80vw] h-[60vh] md:w-[500px] md:h-[500px] border-2 border-white/20 rounded-[40px] relative">
            <div className="absolute top-0 left-0 w-20 h-20 border-t-8 border-l-8 border-primary rounded-tl-[40px]"></div>
            <div className="absolute top-0 right-0 w-20 h-20 border-t-8 border-r-8 border-primary rounded-tr-[40px]"></div>
            <div className="absolute bottom-0 left-0 w-20 h-20 border-b-8 border-l-8 border-primary rounded-bl-[40px]"></div>
            <div className="absolute bottom-0 right-0 w-20 h-20 border-b-8 border-r-8 border-primary rounded-br-[40px]"></div>
            
            {isProcessing && (
              <div className="absolute inset-0 bg-primary/10 animate-scan"></div>
            )}
          </div>
        </div>

        {/* Feedback Bubble */}
        {feedback && (
          <div className={`absolute bottom-32 left-1/2 -translate-x-1/2 px-8 py-4 rounded-full flex items-center gap-3 backdrop-blur-xl border animate-scale-up ${
            feedback.type === 'success' ? 'bg-green-500/20 border-green-500/50 text-green-300' :
            feedback.type === 'error' ? 'bg-red-500/20 border-red-500/50 text-red-300' :
            'bg-primary/20 border-primary/50 text-primary-light'
          }`}>
            {feedback.type === 'success' ? <CheckCircle className="w-6 h-6" /> : feedback.type === 'error' ? <AlertCircle className="w-6 h-6" /> : <RefreshCw className="w-6 h-6 animate-spin" />}
            <span className="font-bold text-lg">{feedback.message}</span>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="p-8 bg-black border-t border-white/5 flex flex-col items-center gap-2">
        <p className="text-gray-400 font-medium">Stand still and look directly at the camera</p>
        <div className="flex gap-2">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse delay-75"></div>
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse delay-150"></div>
        </div>
      </div>
    </div>
  );
};

export default KioskPortal;
