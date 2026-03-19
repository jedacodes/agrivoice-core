'use client';

import { AIAnalysis } from "@/hooks/useAI";
import React, { useEffect } from 'react';
import CameraCapture from '@/components/CameraCapture';
import Onboarding from '@/components/Onboarding';
import { useAI } from '@/hooks/useAI';
import { Leaf, Camera, AudioLines, RefreshCcw, AlertTriangle, CheckCircle2, History, Settings, Info, BookOpen, MapPin, Trash2 } from 'lucide-react';

const readOutLoud = (analysis: AIAnalysis) => {
    if ('speechSynthesis' in window) {
        const text = `Diagnosis complete. We detected ${analysis.disease} on your ${analysis.crop}. Certainty is ${analysis.confidence} percent. Recommended treatment: ${analysis.treatment}.`;
        const utterance = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.speak(utterance);
    }
};

const vibrate = (pattern: number | number[]) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
    }
};

type ScanHistoryItem = {
  crop: string;
  disease: string;
  confidence: number;
  treatment: string;
  date: string;
  transcript: string;
  location?: { lat: number; lng: number };
};

export default function Home() {
  const { state, progress, result, error, loadModels, runInference, resetState } = useAI();
  const [showOnboarding, setShowOnboarding] = React.useState<boolean>(true);
  const [activeTab, setActiveTab] = React.useState<'Diagnose' | 'Explore' | 'History' | 'Settings'>('Diagnose');
  const [scanHistory, setScanHistory] = React.useState<ScanHistoryItem[]>([]);
  const [farmerName, setFarmerName] = React.useState<string>('');
  const [farmName, setFarmName] = React.useState<string>('');
  const [exploreDb, setExploreDb] = React.useState<any>(null);
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [showSplash, setShowSplash] = React.useState<boolean>(true);
  const [isFadingSplash, setIsFadingSplash] = React.useState<boolean>(false);

  const deleteHistoryItem = (index: number) => {
      vibrate(50);
      const updatedHistory = scanHistory.filter((_, i) => i !== index);
      setScanHistory(updatedHistory);
      localStorage.setItem('agrivoice_history', JSON.stringify(updatedHistory));
  };

  const handleOnboardingComplete = () => {
    vibrate([50]);
    localStorage.setItem('agrivoice_onboarded', 'true');
    setShowOnboarding(false);
  };

  useEffect(() => {
     const timer = setTimeout(() => {
        setIsFadingSplash(true);
        setTimeout(() => setShowSplash(false), 500);
     }, 2000);

     setFarmerName(localStorage.getItem('agrivoice_farmer_name') || '');
     setFarmName(localStorage.getItem('agrivoice_farm_name') || '');
     fetch('/crops_nigeria.json').then(r => r.json()).then(db => setExploreDb(db)).catch(console.error);
     
     return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
     if (activeTab === 'History') {
        try {
           const data = localStorage.getItem('agrivoice_history');
           // eslint-disable-next-line react-hooks/set-state-in-effect
           if (data) setScanHistory(JSON.parse(data));
        } catch (e) {
           console.error("Failed to parse history", e);
        }
     }
  }, [activeTab]);

  useEffect(() => {
     if (result?.analysis) {
         vibrate([100, 50, 100]); // Success vibration
         readOutLoud(result?.analysis);
         const saveResult = (location: { lat: number; lng: number } | null = null) => {
             try {
                const data = localStorage.getItem('agrivoice_history');
                const history = data ? JSON.parse(data) : [];
                if (!history.length || history[0].transcript !== result.transcript) {
                   history.unshift({
                      ...result.analysis,
                      transcript: result.transcript,
                      date: new Date().toISOString(),
                      location
                   });
                   localStorage.setItem('agrivoice_history', JSON.stringify(history));
                }
             } catch (e) {
                console.error(e);
             }
         };

         if ('geolocation' in navigator) {
             navigator.geolocation.getCurrentPosition(
                 (pos) => saveResult({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                 () => saveResult(null),
                 { timeout: 5000 }
             );
         } else {
             saveResult(null);
         }
     }
  }, [result]);

  if (showSplash) {
    return (
      <div className={`h-[100dvh] w-full flex flex-col items-center justify-center bg-primary-600 relative overflow-hidden transition-opacity duration-500 ease-in-out ${isFadingSplash ? 'opacity-0' : 'opacity-100'}`}>
         {/* Background elements */}
         <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
            <div className="absolute -top-[20%] -left-[10%] w-[140%] h-[60%] bg-gradient-to-br from-primary-400/30 to-accent-500/20 rounded-[100%] blur-3xl opacity-50 animate-pulse" />
            <div className="absolute -bottom-[20%] -right-[10%] w-[140%] h-[60%] bg-gradient-to-tl from-emerald-500/20 to-transparent rounded-[100%] blur-3xl opacity-50" />
         </div>
         
         <div className="relative z-10 flex flex-col items-center animate-in fade-in zoom-in duration-1000">
            <div className="bg-white p-5 rounded-[2.5rem] shadow-2xl shadow-black/20 mb-6 transform rotate-3 relative overflow-hidden">
               <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent pointer-events-none" />
               <Leaf className="w-16 h-16 text-primary-500" />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tight mb-2 flex items-center gap-1">
              AgriVoice<span className="w-2 h-2 rounded-full bg-accent-400 animate-pulse mt-3 ml-1" />
            </h1>
            <p className="text-primary-100 font-bold tracking-[0.2em] uppercase text-[10px] opacity-90">Farmer&apos;s Local Expert</p>
         </div>
      </div>
    );
  }

  if (showOnboarding) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  const renderContent = () => {
    if (activeTab === 'History') {
       return (
          <div className="flex-1 flex flex-col h-full overflow-y-auto relative animate-in fade-in zoom-in duration-300">
              <div className="sticky top-0 bg-slate-50/95 backdrop-blur-md z-20 px-6 pt-6 pb-4 w-full">
                 <div className="flex items-center gap-3">
                    <div className="bg-slate-200 p-2 text-slate-600 rounded-xl">
                       <History className="w-6 h-6" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800">Scan History</h2>
                 </div>
              </div>
              
              <div className="px-6 pb-24 flex-1 flex flex-col">
                 {scanHistory.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center mt-12 mb-auto">
                       <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
                          <History className="w-10 h-10 text-slate-300" />
                       </div>
                       <p className="text-slate-500">Your previous crop diagnoses will appear here. No scans yet.</p>
                    </div>
                 ) : (
                    <div className="space-y-4">
                       {scanHistory.map((item, i) => (
                          <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-2 relative overflow-hidden">
                             <div className="flex justify-between items-start mb-1">
                                <div>
                                   <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
                                      <Leaf className="w-4 h-4 text-emerald-500" /> {item.crop || 'Unknown'}
                                   </h3>
                                   <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                                      <span>{new Date(item.date).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                      {item.location && <span className="inline-flex items-center gap-0.5 text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded"><MapPin className="w-3 h-3" /> {item.location.lat.toFixed(4)}, {item.location.lng.toFixed(4)}</span>}
                                   </p>
                                </div>
                                <div className="flex items-center gap-2">
                                   <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-1 rounded-full border border-emerald-100/50">
                                      {item.confidence}% Match
                                   </span>
                                   <button 
                                     onClick={(e) => { e.stopPropagation(); deleteHistoryItem(i); }} 
                                     className="text-slate-300 hover:text-rose-500 transition-colors p-1" 
                                     title="Delete scan"
                                   >
                                      <Trash2 className="w-4 h-4" />
                                   </button>
                                </div>
                             </div>
                             <div className="bg-rose-50 border border-rose-100 rounded-xl p-3">
                                <h4 className="text-[10px] font-bold text-rose-500 uppercase tracking-widest mb-1">Diagnosis</h4>
                                <p className="text-sm font-bold text-rose-800">{item.disease}</p>
                             </div>
                          </div>
                       ))}
                    </div>
                 )}
              </div>
          </div>
       );
    }

    if (activeTab === 'Explore') {
       const filteredDiseases = exploreDb?.diseases?.filter((d: any) => 
          d.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
          d.crop.toLowerCase().includes(searchQuery.toLowerCase())
       ) || [];

       return (
          <div className="flex-1 flex flex-col h-full overflow-y-auto relative animate-in fade-in duration-300">
              <div className="sticky top-0 bg-slate-50/95 backdrop-blur-md z-20 px-6 pt-6 pb-4 w-full">
                 <div className="flex items-center gap-3 mb-4">
                    <div className="bg-primary-100 p-2 text-primary-700 rounded-xl">
                       <BookOpen className="w-6 h-6" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800">Crop Library</h2>
                 </div>
                 <input 
                     type="text" 
                     placeholder="Search diseases or crops..." 
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     className="w-full px-4 py-3 rounded-xl border border-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white shrink-0"
                 />
              </div>
              
              <div className="px-6 pb-24 space-y-4 pt-2">
                 {filteredDiseases.map((disease: any, idx: number) => (
                    <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-3">
                       <div className="flex justify-between items-start">
                          <div>
                             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{disease.crop}</span>
                             <h3 className="text-lg font-bold text-rose-700 leading-tight mt-0.5">{disease.name}</h3>
                          </div>
                          <span className="bg-rose-50 text-rose-700 text-[10px] font-bold px-2 py-1 rounded-full border border-rose-100">
                             {disease.severity || 'Moderate'}
                          </span>
                       </div>
                       <div className="space-y-2 mt-2">
                          <div>
                             <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Symptoms</h4>
                             <div className="flex flex-wrap gap-1.5">
                                {disease.symptoms.map((sym: string, i: number) => (
                                   <span key={i} className="bg-slate-100 text-slate-600 text-[11px] px-2 py-0.5 rounded-md font-medium">{sym}</span>
                                ))}
                             </div>
                          </div>
                          <div>
                             <h4 className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1 mt-3">Treatment</h4>
                             <p className="text-sm font-medium text-emerald-900 leading-snug">{disease.treatment}</p>
                          </div>
                       </div>
                    </div>
                 ))}
                 {filteredDiseases.length === 0 && (
                    <div className="text-slate-500 text-center py-8 bg-white rounded-2xl border border-slate-100">
                      <BookOpen className="w-8 h-8 mx-auto mb-3 text-slate-300" />
                      <p>No matching diseases found.</p>
                    </div>
                 )}
              </div>
          </div>
       );
    }

    if (activeTab === 'Settings') {
       return (
          <div className="flex-1 flex flex-col h-full overflow-y-auto relative animate-in fade-in zoom-in duration-300">
              <div className="sticky top-0 bg-slate-50/95 backdrop-blur-md z-20 px-6 pt-6 pb-4 w-full">
                 <div className="flex items-center gap-3">
                    <div className="bg-slate-200 p-2 text-slate-600 rounded-xl">
                       <Settings className="w-6 h-6" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800">Settings</h2>
                 </div>
              </div>
              <div className="px-6 pb-24 space-y-4 pt-2">
               <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-slate-800 mb-1">Farm Profile</h3>
                  <p className="text-sm text-slate-500 mb-4">Personalize your AgriVoice dashboard.</p>
                  <div className="space-y-3">
                     <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Your Name</label>
                        <input 
                           type="text" 
                           value={farmerName}
                           onChange={(e) => {
                              setFarmerName(e.target.value);
                              localStorage.setItem('agrivoice_farmer_name', e.target.value);
                           }}
                           placeholder="E.g. John Doe"
                           className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-medium text-slate-800"
                        />
                     </div>
                     <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Farm Name</label>
                        <input 
                           type="text" 
                           value={farmName}
                           onChange={(e) => {
                              setFarmName(e.target.value);
                              localStorage.setItem('agrivoice_farm_name', e.target.value);
                           }}
                           placeholder="E.g. Sunrise Valley Farms"
                           className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-medium text-slate-800"
                        />
                     </div>
                  </div>
               </div>

               <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-rose-600 mb-1">Clear History</h3>
                  <p className="text-sm text-slate-500 mb-4">Permanently delete all saved diagnostic scans.</p>
                  <button 
                    onClick={() => {
                       vibrate(50);
                       if (window.confirm('Are you sure you want to wipe your scan history?')) {
                          localStorage.removeItem('agrivoice_history');
                          setScanHistory([]);
                       }
                    }}
                    className="w-full py-3 bg-rose-50 text-rose-700 font-semibold rounded-xl border border-rose-100 mb-4 transition-colors hover:bg-rose-100"
                  >
                    Delete Scan History
                  </button>
               </div>

               <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-slate-800 mb-1">Local AI Models</h3>
                  <p className="text-sm text-slate-500 mb-4">Manage the downloaded voice and vision models on your device.</p>
                  <button 
                    onClick={loadModels}
                    className="w-full py-3 bg-primary-50 text-primary-700 font-semibold rounded-xl border border-primary-100"
                  >
                    Redownload Models
                  </button>
               </div>

               <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-slate-800 mb-1">App Experience</h3>
                  <p className="text-sm text-slate-500 mb-4">Reset the app to see the welcome screen again.</p>
                  <button 
                    onClick={() => {
                       localStorage.removeItem('agrivoice_onboarded');
                       setShowOnboarding(true);
                       setActiveTab('Diagnose');
                    }}
                    className="w-full py-3 bg-slate-50 text-slate-700 font-semibold rounded-xl border border-slate-200"
                  >
                    Reset Onboarding
                  </button>
               </div>
              </div>
          </div>
       );
    }

    return (
      <div className="flex-1 h-full overflow-y-auto relative flex flex-col items-center z-10 w-full text-center">
          <div className="px-4 py-8 w-full flex-1 flex flex-col relative z-20 items-center justify-center">
          {/* background gradient element */}
          <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-primary-100/40 to-transparent -z-10" />
          
          {state === 'Initial' && (
            <div className="flex-1 flex flex-col items-center justify-center animate-in fade-in zoom-in duration-500 w-full py-8">
               {farmerName && (
                  <div className="w-full mb-6">
                     <p className="text-sm font-bold text-primary-600/80 uppercase tracking-widest mb-1">{farmName || 'Your Farm'}</p>
                     <h2 className="text-3xl font-extrabold text-slate-800">Hello, {farmerName}!</h2>
                  </div>
               )}
               <div className="glass-panel p-8 rounded-[2rem] flex flex-col items-center text-center w-full shadow-lg">
                   <div className="w-20 h-20 bg-primary-50 rounded-2xl shadow-sm flex items-center justify-center mb-6 rotate-3">
                     <AudioLines className="w-10 h-10 text-primary-600 -rotate-3" />
                   </div>
                   <h2 className="text-2xl font-bold mb-3 text-slate-800">Ready to Assist</h2>
                   <p className="text-slate-600 mb-8 leading-relaxed">Download local AI models to enable 100% offline crop diagnostics. No internet needed after setup.</p>
                   
                   <button 
                      onClick={() => {
                          vibrate(50);
                          loadModels();
                      }}
                      className="glass-button text-white text-lg font-semibold py-4 px-8 rounded-2xl w-full flex items-center justify-center gap-2"
                   >
                      <RefreshCcw className="w-5 h-5" /> Initialize Offline AI
                   </button>
                   
                   <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-100/50 text-amber-800 text-[13px] flex gap-3 text-left shadow-sm">
                       <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
                       <p className="leading-tight">Downloads ~1.5GB of AI models. It works entirely offline afterwards. Please keep the app open during download.</p>
                   </div>
               </div>
            </div>
          )}

          {state === 'Downloading' && (
            <div className="flex-1 flex flex-col justify-center animate-in fade-in duration-500 w-full py-8">
               <div className="glass-panel p-8 rounded-[2rem] w-full text-center shadow-lg">
                 <div className="mb-6 relative">
                    <div className="w-24 h-24 mx-auto border-4 border-slate-100 border-t-primary-500 rounded-full animate-spin shadow-sm"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold text-primary-600">{Math.round(progress?.progress || 0)}%</span>
                    </div>
                 </div>
                 
                 <h2 className="text-2xl font-bold mb-2 text-slate-800">Loading AI Models</h2>
                 <p className="text-sm text-slate-500 mb-6 font-mono truncate px-4 bg-slate-100 py-1 rounded-md">
                   {progress?.file ? progress.file.split('/').pop() : 'Preparing Models...'}
                 </p>

                 <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden mb-6 shadow-inner relative">
                    <div 
                       className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary-400 to-primary-600 transition-all duration-300 rounded-full"
                       style={{ width: `${progress?.progress || 0}%` }}
                    />
                 </div>
                 
                 <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-100/80 text-amber-700 text-sm font-medium shadow-sm">
                    <AlertTriangle className="w-4 h-4" /> Keep the app open
                 </div>
               </div>
            </div>
          )}

          {((state as string) === 'Ready' || (state as string) === 'Processing') && !result && (
            <div className="flex-1 flex flex-col items-center animate-in fade-in duration-500 w-full pt-4 pb-8">
                {(state as string) === 'Processing' ? (
                    <div className="w-full aspect-square max-h-[400px] glass-panel rounded-[2rem] flex flex-col items-center justify-center p-8 text-center shadow-lg relative overflow-hidden mt-4">
                        <div className="absolute inset-0 bg-primary-100/20 animate-pulse pointer-events-none"></div>
                        <div className="relative mb-8">
                           <div className="w-24 h-24 border-[6px] border-primary-100 border-t-primary-500 rounded-full animate-spin"></div>
                           <Camera className="w-8 h-8 text-primary-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
                        </div>
                        <h2 className="text-3xl font-extrabold text-gradient mb-2">Analyzing...</h2>
                        <p className="text-slate-500 font-medium text-sm">Local Expert System Processing</p>
                    </div>
                ) : (
                    <div className="w-full flex-1 flex flex-col justify-end">
                        <div className="flex items-center justify-center gap-4 mb-4 relative z-10 shrink-0">
                          <div className="flex items-center gap-2 bg-white/80 px-4 py-2 rounded-full shadow-sm backdrop-blur-md border border-slate-200">
                            <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-xs">1</div>
                            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Point Camera</span>
                          </div>
                          <div className="flex items-center gap-2 bg-white/80 px-4 py-2 rounded-full shadow-sm backdrop-blur-md border border-slate-200">
                            <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-xs">2</div>
                            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Tap to Talk</span>
                          </div>
                        </div>
                        <div className="rounded-3xl overflow-hidden shadow-xl border-[6px] border-white bg-black w-full flex-1 min-h-[250px] relative">
                            <CameraCapture 
                               onCapture={(audio, image) => { vibrate(50); runInference(audio, image); }} 
                               disabled={(state as string) === 'Processing'} 
                            />
                        </div>
                    </div>
                )}
            </div>
          )}

          {result && (
            <div className="flex-1 flex flex-col animate-in slide-in-from-bottom-8 duration-500 w-full pb-8">
                <div className="glass-panel rounded-3xl p-6 mb-6 overflow-hidden relative shadow-lg">
                    <div className="absolute top-0 right-0 p-4 opacity-[0.03] pointer-events-none">
                      <Leaf className="w-40 h-40 rotate-12" />
                    </div>
                    
                    <div className="flex items-center gap-3 mb-6 border-b border-slate-200/60 pb-5 relative z-10">
                        <div className="bg-gradient-to-br from-emerald-400 to-emerald-600 p-2 rounded-xl shadow-md">
                          <CheckCircle2 className="w-6 h-6 text-white" />
                        </div>
                        <h2 className="text-2xl font-extrabold text-slate-800">Analysis Result</h2>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-6 relative z-10">
                        <div className="bg-white/80 p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-center text-center">
                            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Detected Crop</h3>
                            <p className="text-xl font-bold text-slate-800 leading-tight">
                               {result.analysis?.crop || 'Unknown'}
                            </p>
                        </div>

                        <div className="bg-gradient-to-br from-primary-500 to-primary-600 p-4 rounded-2xl shadow-md text-white flex flex-col justify-center text-center relative overflow-hidden">
                            <div className="absolute -right-2 -bottom-2 bg-white/10 w-16 h-16 rounded-full blur-lg"></div>
                            <h3 className="text-[10px] font-bold text-primary-100 uppercase tracking-widest mb-1 relative z-10">Confidence</h3>
                            <div className="flex items-baseline justify-center gap-1 relative z-10 leading-none">
                               <span className="text-3xl font-black">{result.analysis?.confidence || 'N/A'}</span>
                               <span className="text-lg font-bold text-primary-100">%</span>
                            </div>
                        </div>
                    </div>

                    <div className="mb-4 bg-rose-50 border border-rose-100/50 p-5 rounded-2xl shadow-sm relative z-10">
                        <h3 className="text-[10px] font-bold text-rose-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                           <AlertTriangle className="w-3.5 h-3.5" /> Diagnosis
                        </h3>
                        <p className="text-xl font-black text-rose-700 leading-tight">
                            {result.analysis?.disease || 'No direct match'}
                        </p>
                    </div>

                    {/* Startup Edge: Top 3 Matches UI */}
                    {result.analysis?.topMatches && result.analysis.topMatches.length > 1 && (
                        <div className="mb-6 bg-white/80 border border-slate-100 p-5 rounded-2xl shadow-sm relative z-10 backdrop-blur-md">
                            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                <History className="w-3.5 h-3.5" /> Probabilities
                            </h3>
                            <div className="space-y-4">
                               {result.analysis.topMatches.map((m: any, i: number) => (
                                  <div key={i} className="relative">
                                     <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5 px-0.5">
                                        <span className="truncate pr-4">{m.disease}</span>
                                        <span className="shrink-0">{m.confidence}%</span>
                                     </div>
                                     <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden shadow-inner">
                                        <div 
                                          className={`h-full rounded-full transition-all duration-1000 ${i === 0 ? 'bg-primary-500' : i === 1 ? 'bg-amber-400' : 'bg-slate-400'}`} 
                                          style={{ width: `${m.confidence}%` }} 
                                        />
                                     </div>
                                  </div>
                               ))}
                            </div>
                        </div>
                    )}

                    <div className="mb-6 bg-emerald-50 border border-emerald-100/50 p-5 rounded-2xl shadow-sm relative z-10">
                        <h3 className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                           <Leaf className="w-3.5 h-3.5" /> Recommended Treatment
                        </h3>
                        <p className="text-[15px] font-medium text-emerald-900 leading-snug whitespace-pre-line">
                           {result.analysis?.treatment || 'Monitor closely.'}
                        </p>
                    </div>

                    <div className="pt-4 border-t border-slate-200/60 relative z-10">
                         <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">AI Context</h3>
                         <div className="space-y-2">
                           <div className="bg-white/50 p-3 font-mono rounded-xl border border-white text-xs shadow-sm">
                              <span className="font-semibold text-primary-600 mr-2">Voice:</span>
                              <span className="text-slate-700">&quot;{result.transcript}&quot;</span>
                           </div>
                           <div className="bg-white/50 p-3 font-mono rounded-xl border border-white text-xs shadow-sm">
                              <span className="font-semibold text-primary-600 mr-2">Vision:</span>
                              <span className="text-slate-700">&quot;{result.visionDescription}&quot;</span>
                           </div>
                         </div>
                    </div>
                </div>

                <button 
                    onClick={() => { vibrate(50); resetState(); }} 
                    className="glass-button w-full py-4 text-white text-lg font-bold rounded-2xl shadow-lg flex items-center justify-center gap-2 shrink-0"
                >
                    <RefreshCcw className="w-5 h-5" /> Start New Scan
                </button>
            </div>
          )}

          {error && (
            <div className="flex-1 flex flex-col justify-center animate-in fade-in zoom-in duration-300 w-full py-8">
                 <div className="glass-panel p-6 rounded-3xl text-center border-rose-200 shadow-lg">
                    <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl rotate-3 shadow-sm flex items-center justify-center mx-auto mb-5">
                       <AlertTriangle className="w-8 h-8 -rotate-3" />
                    </div>
                    <h2 className="text-2xl font-extrabold text-slate-800 mb-2">Analysis Error</h2>
                    <p className="text-sm font-medium text-rose-700 mb-6 p-4 bg-rose-50 rounded-xl leading-relaxed border border-rose-100/50">{error}</p>
                    <button 
                       onClick={resetState} 
                       className="w-full py-3.5 font-bold text-base text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-colors shadow-md"
                    >
                       Try Again
                    </button>
                 </div>
            </div>
          )}
          </div>
      </div>
    );
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-slate-50 mx-auto max-w-md shadow-2xl relative overflow-hidden ring-1 ring-slate-200 animate-in fade-in duration-700">
      {/* Top App Bar */}
      <header className="bg-primary-600 text-white pt-6 pb-4 px-4 shadow-md z-20 flex items-center justify-between rounded-b-2xl">
         <div className="flex items-center gap-3 mt-2">
           <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
             <Leaf className="w-6 h-6 text-primary-50" />
           </div>
           <div>
             <h1 className="text-xl font-bold tracking-tight">AgriVoice</h1>
             <p className="text-xs text-primary-100 font-medium">Farmer&apos;s Local Expert</p>
           </div>
         </div>
         <div className="mt-2">
            <button 
              onClick={() => setShowOnboarding(true)}
              className="bg-white/10 p-2 rounded-full hover:bg-white/20 transition"
              title="Show App Info"
            >
              <Info className="w-5 h-5 text-white" />
            </button>
         </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-slate-50">
         {renderContent()}
      </main>

      {/* Bottom Navigation App-Like Bar */}
      <nav className="bg-white border-t border-slate-200 pb-6 pt-3 px-6 flex justify-around items-center z-20 shrink-0">
          <div 
            onClick={() => setActiveTab('Diagnose')}
            className={`flex flex-col items-center p-2 cursor-pointer transition ${activeTab === 'Diagnose' ? 'text-primary-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <Camera className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Diagnose</span>
          </div>
          <div 
            onClick={() => setActiveTab('Explore')}
            className={`flex flex-col items-center p-2 cursor-pointer transition ${activeTab === 'Explore' ? 'text-primary-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <BookOpen className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Explore</span>
          </div>
          <div 
            onClick={() => setActiveTab('History')}
            className={`flex flex-col items-center p-2 cursor-pointer transition ${activeTab === 'History' ? 'text-primary-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <History className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">History</span>
          </div>
          <div 
            onClick={() => setActiveTab('Settings')}
            className={`flex flex-col items-center p-2 cursor-pointer transition ${activeTab === 'Settings' ? 'text-primary-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <Settings className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-bold">Settings</span>
          </div>
      </nav>
    </div>
  );
}
