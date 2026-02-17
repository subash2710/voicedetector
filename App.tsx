
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Language, AnalysisResult, AudioMetadata } from './types';
import { analyzeVoice } from './services/geminiService';
import Header from './components/Header';
import ConfidenceChart from './components/ConfidenceChart';
import Waveform from './components/Waveform';
import Login from './components/Login';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './services/firebaseinit';
import { logout } from './services/authService';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(Language.ENGLISH);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Monitor auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setStream(mediaStream);
      setIsRecording(true);
      setResult(null);
      setError(null);
      
      const mediaRecorder = new MediaRecorder(mediaStream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([audioBlob], "recorded_audio.webm", { type: 'audio/webm' });
        setAudioFile(file);
        setAudioUrl(URL.createObjectURL(audioBlob));
        
        // Stop all tracks
        mediaStream.getTracks().forEach(track => track.stop());
        setStream(null);
      };

      mediaRecorder.start();
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("Could not access microphone. Please check permissions.");
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('audio/')) {
        setError("Please upload a valid audio file (MP3, WAV, etc.)");
        return;
      }
      setAudioFile(file);
      setAudioUrl(URL.createObjectURL(file));
      setError(null);
      setResult(null);
    }
  };

  const toBase64 = (file: File): Promise<string> => 
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = (error) => reject(error);
    });

  const performAnalysis = async () => {
    if (!audioFile) return;

    setIsAnalyzing(true);
    setError(null);
    
    try {
      const base64 = await toBase64(audioFile);
      // Even if recorded as webm, we pass the type to Gemini
      const data = await analyzeVoice(base64, audioFile.type, selectedLanguage);
      setResult(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setAudioFile(null);
    setAudioUrl(null);
    setResult(null);
    setError(null);
    setIsRecording(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  // Show login if not authenticated
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header user={user} onLogout={handleLogout} />
      
      <main className="flex-grow max-w-6xl mx-auto w-full px-6 py-12 flex flex-col gap-12">
        
        {/* Hero Section */}
        <section className="text-center space-y-4">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
            Detect Voice Deepfakes in Seconds
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg">
            Forensic-grade audio analysis for South Asian languages. Verify authenticity across Tamil, Hindi, Malayalam, Telugu, and English.
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Controls Panel */}
          <div className="lg:col-span-5 space-y-6">
            <div className="glass-card p-8 rounded-3xl shadow-2xl relative overflow-hidden group">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                Input Channel
              </h3>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Select Target Language</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {Object.values(Language).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => setSelectedLanguage(lang)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                          selectedLanguage === lang 
                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' 
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Input Methods Toggle */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="audio/*" 
                      onChange={handleFileChange}
                      className="hidden" 
                      id="audio-upload"
                      ref={fileInputRef}
                    />
                    <label 
                      htmlFor="audio-upload"
                      className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-4 cursor-pointer transition-all h-32 ${
                        audioFile && !isRecording
                          ? 'border-indigo-500/50 bg-indigo-500/5' 
                          : 'border-slate-700 hover:border-slate-500 bg-slate-800/50'
                      }`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 mb-2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                      <p className="text-xs font-bold text-white">Upload File</p>
                    </label>
                  </div>

                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-4 transition-all h-32 ${
                      isRecording 
                        ? 'border-red-500/50 bg-red-500/10 animate-pulse' 
                        : 'border-slate-700 hover:border-slate-500 bg-slate-800/50'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full mb-2 flex items-center justify-center ${isRecording ? 'bg-red-500' : 'bg-slate-400'}`}>
                      {isRecording ? (
                        <div className="w-2.5 h-2.5 bg-white rounded-sm"></div>
                      ) : (
                        <div className="w-2.5 h-2.5 bg-slate-800 rounded-full"></div>
                      )}
                    </div>
                    <p className="text-xs font-bold text-white">{isRecording ? 'Stop Recording' : 'Live Record'}</p>
                  </button>
                </div>

                {isRecording && (
                  <div className="space-y-2 animate-fade-in">
                    <p className="text-[10px] uppercase tracking-widest text-red-500 font-bold flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                      Recording Live Audio
                    </p>
                    <Waveform stream={stream} isRecording={isRecording} />
                  </div>
                )}

                {audioUrl && !isRecording && (
                  <div className="bg-slate-900/80 p-4 rounded-2xl border border-white/5 space-y-2 animate-fade-in">
                    <div className="flex justify-between items-center px-1">
                       <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Preview Sample</p>
                       <p className="text-[10px] text-indigo-400 font-bold truncate max-w-[150px]">{audioFile?.name}</p>
                    </div>
                    <audio src={audioUrl} controls className="w-full h-10 accent-indigo-500" />
                  </div>
                )}

                <button
                  disabled={!audioFile || isAnalyzing || isRecording}
                  onClick={performAnalysis}
                  className={`w-full py-4 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2 ${
                    !audioFile || isAnalyzing || isRecording
                      ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                      : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-600/20 hover:scale-[1.02] active:scale-[0.98]'
                  }`}
                >
                  {isAnalyzing ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                      Forensic Scan In Progress...
                    </>
                  ) : (
                    'Analyze Captured Voice'
                  )}
                </button>

                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/50 rounded-xl text-red-500 text-sm font-medium">
                    {error}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-7">
            {!result && !isAnalyzing ? (
              <div className="h-full min-h-[500px] glass-card rounded-3xl border-dashed border-2 flex flex-col items-center justify-center text-slate-500 gap-4 p-12">
                <div className="p-6 bg-slate-800/50 rounded-full animate-pulse">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/><path d="m9.01 19 .24-1.21c.23-1.15 1.24-1.99 2.41-1.99h.68c1.17 0 2.18.84 2.41 1.99l.24 1.21"/><path d="M16 14 12 10 8 14"/></svg>
                </div>
                <div className="text-center">
                  <h4 className="text-lg font-bold text-white mb-2">Ready for Verification</h4>
                  <p className="text-sm max-w-xs mx-auto">Record your voice live or upload an existing file to perform a deep-scan analysis.</p>
                </div>
              </div>
            ) : isAnalyzing ? (
              <div className="h-full min-h-[500px] glass-card rounded-3xl flex flex-col items-center justify-center gap-8 p-12">
                <div className="relative">
                  <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full"></div>
                  <div className="relative flex gap-1 items-end h-16">
                    {[1,2,3,4,5,6,8,6,5,4,3,2,1,2,3,4,5,4,3,2,1].map((h, i) => (
                      <div 
                        key={i} 
                        className="w-1.5 bg-indigo-500 rounded-full animate-wave" 
                        style={{ height: `${h*10}%`, animationDelay: `${i*0.05}s` }}
                      ></div>
                    ))}
                  </div>
                </div>
                <div className="text-center space-y-2">
                  <h4 className="text-2xl font-bold text-white">Spectral Extraction</h4>
                  <p className="text-slate-400">Comparing prosody, jitters, and phoneme artifacts...</p>
                </div>
              </div>
            ) : result ? (
              <div className="glass-card rounded-3xl p-8 shadow-2xl space-y-8 animate-fade-in">
                <div className="flex flex-col md:flex-row gap-8 items-center border-b border-white/5 pb-8">
                  <ConfidenceChart score={result.confidence} classification={result.classification} />
                  
                  <div className="flex-grow space-y-4 text-center md:text-left">
                    <div className="flex flex-col md:flex-row md:items-center gap-3">
                      <span className={`px-4 py-1.5 rounded-full text-sm font-black uppercase tracking-widest inline-block ${
                        result.classification === 'AI' ? 'bg-red-500/20 text-red-500 border border-red-500/30' : 'bg-green-500/20 text-green-500 border border-green-500/30'
                      }`}>
                        {result.classification} GENERATED
                      </span>
                      <span className="text-slate-500 text-sm font-medium">
                        Language: <span className="text-white">{result.languageDetected}</span>
                      </span>
                    </div>
                    <p className="text-slate-300 text-lg leading-relaxed italic">
                      &ldquo;{result.explanation}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h5 className="text-sm font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-indigo-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
                      Technical Anomalies
                    </h5>
                    <div className="space-y-2">
                      {result.artifacts && result.artifacts.length > 0 ? result.artifacts.map((art, idx) => (
                        <div key={idx} className="bg-slate-800/50 px-4 py-3 rounded-xl text-sm text-slate-300 border border-white/5 flex items-start gap-3">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0"></span>
                          {art}
                        </div>
                      )) : (
                        <p className="text-sm text-slate-500">No major technical anomalies detected.</p>
                      )}
                    </div>
                  </div>

                  <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-2xl p-6 self-start">
                    <h5 className="text-sm font-bold text-white mb-2">Verdict Summary</h5>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      The analyzer has determined with <span className="text-white font-bold">{Math.round(result.confidence * 100)}% confidence</span> that the provided audio is <span className="text-white font-bold">{result.classification.toLowerCase()}</span>. This decision is based on deep neural network analysis of temporal consistency and spectral richness.
                    </p>
                    <button 
                      onClick={reset}
                      className="mt-6 text-indigo-400 text-xs font-bold uppercase tracking-wider hover:text-indigo-300 flex items-center gap-1"
                    >
                      Analyze another sample 
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </main>

      <footer className="py-8 border-t border-white/5 bg-slate-900/50">
        <div className="max-w-6xl mx-auto px-6 text-center md:text-left flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} VoxAudit AI Forensic Laboratories. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-xs font-bold uppercase tracking-widest text-slate-500">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Ethics Guidelines</a>
            <a href="#" className="hover:text-white transition-colors">Security</a>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes wave {
          0%, 100% { transform: scaleY(0.4); }
          50% { transform: scaleY(1.5); }
        }
        .animate-wave {
          animation: wave 1s infinite ease-in-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
};

export default App;
