import React, { useState } from 'react';
import { Leaf, Mic, ShieldCheck, Zap, ArrowRight } from 'lucide-react';

interface OnboardingProps {
  onComplete: () => void;
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [isFadingOut, setIsFadingOut] = useState(false);

  const handleGetStarted = () => {
    setIsFadingOut(true);
    setTimeout(() => {
      onComplete();
    }, 500); // Wait for fade-out animation
  };

  return (
    <div className={`min-h-[100dvh] flex flex-col bg-slate-50 mx-auto max-w-md relative overflow-hidden ring-1 ring-slate-200 transition-opacity duration-500 ease-in-out ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
      
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-20%] w-[150%] h-[60%] bg-gradient-to-br from-primary-400/30 to-accent-500/20 rounded-[100%] blur-3xl -z-10 animate-fade-in pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[100%] h-[50%] bg-gradient-to-tl from-emerald-400/20 to-transparent rounded-[100%] blur-3xl -z-10 pointer-events-none" />

      {/* Header Splash */}
      <div className="flex flex-col items-center justify-center pt-20 pb-12 px-6 animate-in slide-in-from-bottom-8 duration-700">
        <div className="bg-gradient-to-br from-primary-500 to-accent-500 p-5 rounded-[2rem] shadow-xl shadow-primary-500/30 mb-8 transform rotate-3 hover:rotate-0 transition-transform">
          <Leaf className="w-16 h-16 text-white" />
        </div>
        <h1 className="text-4xl font-black text-slate-800 tracking-tight text-center mb-4">
          Welcome to <span className="text-gradient block mt-1">AgriVoice</span>
        </h1>
        <p className="text-slate-600 text-center font-medium leading-relaxed max-w-[280px]">
          Your personal, AI-powered crop doctor. Right in your pocket.
        </p>
      </div>

      {/* Feature List */}
      <div className="flex-1 px-8 space-y-6 animate-in fade-in zoom-in duration-1000 delay-150 fill-mode-forwards">
        
        <div className="flex items-center gap-4 bg-white/60 p-4 rounded-2xl shadow-sm border border-slate-100/50 backdrop-blur-sm">
           <div className="bg-emerald-100 p-3 rounded-xl shrink-0">
             <ShieldCheck className="w-6 h-6 text-emerald-600" />
           </div>
           <div>
             <h3 className="font-bold text-slate-800">100% Offline AI</h3>
             <p className="text-xs text-slate-500 font-medium">Runs locally. No internet required after setup.</p>
           </div>
        </div>

        <div className="flex items-center gap-4 bg-white/60 p-4 rounded-2xl shadow-sm border border-slate-100/50 backdrop-blur-sm">
           <div className="bg-blue-100 p-3 rounded-xl shrink-0">
             <Mic className="w-6 h-6 text-blue-600" />
           </div>
           <div>
             <h3 className="font-bold text-slate-800">Voice Activated</h3>
             <p className="text-xs text-slate-500 font-medium">Just point the camera and speak your symptoms.</p>
           </div>
        </div>

        <div className="flex items-center gap-4 bg-white/60 p-4 rounded-2xl shadow-sm border border-slate-100/50 backdrop-blur-sm">
           <div className="bg-amber-100 p-3 rounded-xl shrink-0">
             <Zap className="w-6 h-6 text-amber-600" />
           </div>
           <div>
             <h3 className="font-bold text-slate-800">Instant Diagnosis</h3>
             <p className="text-xs text-slate-500 font-medium">Get immediate disease ID and treatment plans.</p>
           </div>
        </div>

      </div>

      {/* Call to Action Footer */}
      <div className="p-6 pb-12 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300 fill-mode-forwards">
         <button 
           onClick={handleGetStarted}
           className="glass-button w-full py-5 px-6 rounded-2xl text-white font-bold text-xl flex items-center justify-center gap-3 shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-transform"
         >
           Get Started <ArrowRight className="w-6 h-6" />
         </button>
      </div>

    </div>
  );
}
