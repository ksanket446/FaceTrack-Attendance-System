import { useState, useEffect } from 'react';
import { 
  Play, Square, Users, Download, ShieldCheck, Check, X, 
  RefreshCw, Bell, UserPlus, Search, Camera, Trash2 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('attendance'); // attendance, management, reports
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  
  // Data States
  const [students, setStudents] = useState([]); // All enrolled students
  const [attendanceFeed, setAttendanceFeed] = useState([]); // Live feed
  const [unknownFaces, setUnknownFaces] = useState([]); // List of { id, image }
  const [loading, setLoading] = useState(true);
  
  // Management States
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({ name: '', email: '', rollNumber: '', departmentId: 1, password: 'password123' });
  
  const [stompClient, setStompClient] = useState(null);
  const [subject] = useState({ id: 1, name: 'Database Systems' });

  useEffect(() => {
    initDashboard();
    return () => {
      if (stompClient) stompClient.deactivate();
    };
  }, []);

  const initDashboard = async () => {
    try {
      setLoading(true);
      await fetchStudents();
      
      const sessionRes = await api.get('/sessions/active');
      const active = sessionRes.data.find(s => s.subjectId === subject.id);
      if (active) {
        setActiveSession(active);
        setIsSessionActive(true);
        connectWebSocket(active.sessionId);
      }
    } catch (err) {
      console.error("Initialization failed", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    const res = await api.get('/students');
    setStudents(res.data);
  };

  const connectWebSocket = (sessionId) => {
    const socket = new SockJS('http://localhost:8080/ws');
    const client = new Client({
      webSocketFactory: () => socket,
      onConnect: () => {
        client.subscribe(`/topic/attendance/${sessionId}`, (message) => {
          const event = JSON.parse(message.body);
          if (event.status === 'UNKNOWN') {
            setUnknownFaces(prev => [{ id: Date.now(), image: event.image }, ...prev]);
          } else {
            setAttendanceFeed(prev => {
              if (prev.find(e => e.rollNo === event.rollNo)) return prev;
              return [event, ...prev];
            });
          }
        });
      }
    });
    client.activate();
    setStompClient(client);
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      await api.post('/students', newStudent);
      setShowAddStudent(false);
      fetchStudents();
      setNewStudent({ name: '', email: '', rollNumber: '', departmentId: 1, password: 'password123' });
    } catch (err) {
      alert("Failed to add student: " + (err.response?.data?.message || err.message));
    }
  };

  const assignFace = async (studentId, faceImage, unknownId) => {
    try {
      await api.post(`/students/${studentId}/assign-face`, { 
        imageBase64: faceImage,
        sessionId: activeSession?.sessionId 
      });
      setUnknownFaces(prev => prev.filter(f => f.id !== unknownId));
      alert("Face successfully labeled and attendance marked!");
    } catch (err) {
      alert("Failed to label face");
    }
  };

  const toggleSession = async () => {
    try {
      if (!isSessionActive) {
        const res = await api.post('/sessions/start', { subjectId: subject.id });
        setActiveSession(res.data);
        setIsSessionActive(true);
        connectWebSocket(res.data.sessionId);
      } else {
        await api.post(`/sessions/${activeSession.sessionId}/stop`);
        if (stompClient) stompClient.deactivate();
        setIsSessionActive(false);
        setActiveSession(null);
        setAttendanceFeed([]);
      }
    } catch (err) {
      alert("Failed to toggle session");
    }
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text(`Attendance Report: ${subject.name}`, 14, 15);
    const tableData = attendanceFeed.map(s => [s.rollNo, s.studentName, 'PRESENT', new Date(s.time).toLocaleTimeString()]);
    doc.autoTable({
      head: [['Roll Number', 'Student Name', 'Status', 'Time']],
      body: tableData,
      startY: 30,
    });
    doc.save(`${subject.name}_report.pdf`);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading Teacher Portal...</div>;

  return (
    <div className="space-y-6 animate-fade-in relative">
      {/* Modals */}
      {showAddStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass-panel p-8 w-full max-w-md animate-scale-up border-t-4 border-primary">
            <h3 className="text-2xl font-bold mb-6">Enroll New Student</h3>
            <form onSubmit={handleAddStudent} className="space-y-4">
              <input type="text" placeholder="Full Name" className="glass-input" required value={newStudent.name} onChange={e => setNewStudent({...newStudent, name: e.target.value})} />
              <input type="email" placeholder="Email" className="glass-input" required value={newStudent.email} onChange={e => setNewStudent({...newStudent, email: e.target.value})} />
              <input type="text" placeholder="Roll Number" className="glass-input" required value={newStudent.rollNumber} onChange={e => setNewStudent({...newStudent, rollNumber: e.target.value})} />
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setShowAddStudent(false)} className="flex-1 px-4 py-3 rounded-xl border border-white/10 hover:bg-white/5">Cancel</button>
                <button type="submit" className="flex-1 glass-button">Save Record</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center glass-panel p-6 border-l-4 border-accent gap-4">
        <div>
          <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent uppercase tracking-tighter">Admin Control Center</h2>
          <p className="text-gray-400">Manage students and track real-time attendance sessions.</p>
        </div>
        <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
          <button onClick={() => setActiveTab('attendance')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'attendance' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400 hover:text-white'}`}>Attendance</button>
          <button onClick={() => setActiveTab('management')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'management' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400 hover:text-white'}`}>Students</button>
          <button onClick={() => setActiveTab('reports')} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'reports' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-400 hover:text-white'}`}>Reports</button>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-6">
        
        {/* Left Column: Context Controls */}
        <div className="lg:col-span-3 space-y-6">
          <div className="glass-panel p-6 border-t-4 border-primary text-center">
            <h3 className="text-lg font-bold mb-6 text-gray-400 uppercase tracking-widest">Active Class</h3>
            <p className="text-2xl font-black mb-8">{subject.name}</p>
            <button 
              onClick={toggleSession}
              className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-black uppercase tracking-widest transition-all ${
                isSessionActive ? 'bg-red-500 hover:bg-red-600 animate-pulse shadow-lg shadow-red-500/20' : 'bg-primary hover:bg-primary-light shadow-lg shadow-primary/20'
              }`}
            >
              {isSessionActive ? <><Square className="w-5 h-5 fill-current" /> Stop Session</> : <><Play className="w-5 h-5 fill-current" /> Start Session</>}
            </button>
            {isSessionActive && (
              <div className="mt-6 pt-6 border-t border-white/5">
                <p className="text-xs text-gray-500 mb-2">SCANNING ACTIVE AT KIOSK</p>
                <div className="flex justify-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-bounce"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-bounce delay-75"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-bounce delay-150"></div>
                </div>
              </div>
            )}
          </div>

          {/* Unknown Face Queue */}
          {isSessionActive && (
            <div className="glass-panel p-6 border-l-4 border-yellow-500">
              <div className="flex items-center gap-2 mb-6">
                <Camera className="w-5 h-5 text-yellow-500" />
                <h3 className="font-bold text-yellow-500">New Face Detected</h3>
              </div>
              <div className="space-y-4 max-h-[400px] overflow-auto pr-2 custom-scrollbar">
                {unknownFaces.length === 0 ? (
                  <p className="text-sm text-gray-500 italic text-center py-4">No unknown faces detected yet.</p>
                ) : (
                  unknownFaces.map(f => (
                    <div key={f.id} className="bg-white/5 rounded-2xl p-4 border border-white/10 space-y-4 animate-scale-up">
                      <img src={f.image} className="w-full h-40 object-cover rounded-xl border border-white/10" alt="Unknown" />
                      <select 
                        onChange={(e) => assignFace(e.target.value, f.image, f.id)}
                        className="glass-input !py-2 text-xs"
                      >
                        <option value="">Label this person...</option>
                        {students.filter(s => !s.faceEncoding).map(s => (
                          <option key={s.id} value={s.id}>{s.user.name} ({s.rollNumber})</option>
                        ))}
                      </select>
                      <button onClick={() => setUnknownFaces(prev => prev.filter(x => x.id !== f.id))} className="w-full text-[10px] text-gray-500 hover:text-red-400">Ignore</button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Main Content */}
        <div className="lg:col-span-9">
          
          {activeTab === 'attendance' && (
            <div className="glass-panel p-8 h-full flex flex-col border-t-4 border-accent">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold flex items-center gap-3"><Users className="w-8 h-8 text-primary" /> Live Feed</h3>
                <div className="bg-white/5 px-4 py-2 rounded-xl border border-white/5">
                  <span className="text-gray-400 text-xs font-bold mr-2 uppercase">Students Present:</span>
                  <span className="text-primary font-black text-xl">{attendanceFeed.length}</span>
                </div>
              </div>
              
              <div className="flex-1 overflow-auto rounded-2xl border border-white/5 bg-black/20">
                <table className="w-full text-left">
                  <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-widest">
                    <tr>
                      <th className="p-4">Roll No</th>
                      <th className="p-4">Student Name</th>
                      <th className="p-4">Method</th>
                      <th className="p-4">Marked At</th>
                      <th className="p-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {attendanceFeed.length === 0 ? (
                      <tr><td colSpan="5" className="p-12 text-center text-gray-500 italic">Waiting for students to check in at the Kiosk...</td></tr>
                    ) : (
                      attendanceFeed.map((entry, i) => (
                        <tr key={i} className="hover:bg-white/5 transition-colors animate-fade-in">
                          <td className="p-4 font-mono text-sm">{entry.rollNo}</td>
                          <td className="p-4 font-bold">{entry.studentName}</td>
                          <td className="p-4 text-xs text-gray-500">{entry.method}</td>
                          <td className="p-4 text-sm text-gray-400">{new Date(entry.time).toLocaleTimeString()}</td>
                          <td className="p-4 text-center">
                            <span className="px-3 py-1 rounded-full text-[10px] font-black bg-green-500/20 text-green-500 border border-green-500/30 uppercase">Present</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'management' && (
            <div className="glass-panel p-8 h-full flex flex-col border-t-4 border-primary">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-bold flex items-center gap-3"><Users className="w-8 h-8 text-primary" /> Student Records</h3>
                <button onClick={() => setShowAddStudent(true)} className="glass-button !py-2 !px-4 flex items-center gap-2">
                  <UserPlus className="w-4 h-4" /> Add Student
                </button>
              </div>

              <div className="flex-1 overflow-auto rounded-2xl border border-white/5 bg-black/20">
                <table className="w-full text-left">
                  <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-widest">
                    <tr>
                      <th className="p-4">Roll No</th>
                      <th className="p-4">Name</th>
                      <th className="p-4">Face Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {students.map(s => (
                      <tr key={s.id} className="hover:bg-white/5 transition-colors">
                        <td className="p-4 font-mono text-sm">{s.rollNumber}</td>
                        <td className="p-4 font-bold">{s.user.name}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.faceEncoding ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {s.faceEncoding ? 'ENROLLED' : 'NO FACE DATA'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                           <button className="p-2 text-gray-500 hover:text-white transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="glass-panel p-8 h-full flex flex-col items-center justify-center text-center space-y-6">
               <Download className="w-20 h-20 text-primary/20" />
               <div className="space-y-2">
                 <h3 className="text-2xl font-bold">Generate Session Report</h3>
                 <p className="text-gray-400 max-w-sm">Download the attendance log for the current or last active session in PDF format.</p>
               </div>
               <button onClick={exportPDF} className="glass-button !px-8">Download PDF Report</button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
