'use client';

import React, { useRef, useState, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';

interface CaptureFlowProps {
  onCapture: (audioData: Float32Array | null, imageUrl: string | null) => void;
  disabled?: boolean;
}

const resizeImage = (dataUrl: string, width: number, height: number): Promise<string> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                const size = Math.min(img.width, img.height);
                const x = (img.width - size) / 2;
                const y = (img.height - size) / 2;
                ctx.drawImage(img, x, y, size, size, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', 0.8));
            } else {
                resolve(dataUrl);
            }
        };
        img.src = dataUrl;
    });
};

export default function CameraCapture({ onCapture, disabled = false }: CaptureFlowProps) {
  const webcamRef = useRef<Webcam>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const audioChunks = useRef<Blob[]>([]);
  const capturedImageSrc = useRef<string | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    setIsRecording(true);
    audioChunks.current = [];
    capturedImageSrc.current = webcamRef.current?.getScreenshot() || null;
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
        
        let audioData: Float32Array | null = null;
        try {
            const arrayBuffer = await audioBlob.arrayBuffer();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            audioData = audioBuffer.getChannelData(0);
        } catch(err) {
            console.error("Audio decode error", err);
        }

        let resizedImage = null;
        if (capturedImageSrc.current) {
            resizedImage = await resizeImage(capturedImageSrc.current, 384, 384);
        }

        onCapture(audioData, resizedImage);
      };

      mediaRecorder.start();
    } catch(err) {
       console.error("Microphone access denied", err);
       setIsRecording(false);
       // Allow image capture even if audio fails
       let resizedImage = null;
       if (capturedImageSrc.current) {
           resizedImage = await resizeImage(capturedImageSrc.current, 384, 384);
       }
       onCapture(null, resizedImage);
    }
  }, [onCapture]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
    setIsRecording(false);
  }, []);

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-md mx-auto">
      <div className="relative w-full aspect-square bg-[#000000] border-4 border-[#000000] overflow-hidden rounded-xl shadow-[8px_8px_0_0_rgba(0,0,0,1)]">
         <Webcam 
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            videoConstraints={{ facingMode: "environment" }}
            className="w-full h-full object-cover"
         />
         {isRecording && (
             <div className="absolute top-4 right-4 w-6 h-6 bg-red-600 rounded-full animate-pulse border-2 border-white" />
         )}
      </div>

      <button
        onClick={isRecording ? stopRecording : startRecording}
        disabled={disabled}
        className={`w-full py-6 text-2xl font-black rounded-full uppercase tracking-widest transition-all ${
          disabled ? 'opacity-50 cursor-not-allowed bg-gray-400' : 
          isRecording ? 'bg-red-600 text-[#FFFFFF] border-4 border-[#000000] shadow-[4px_4px_0_0_#000000] active:translate-y-1 active:translate-x-1 active:shadow-none' : 'bg-[#000000] text-[#FFFFFF] shadow-[6px_6px_0_0_#000000] active:translate-y-1 active:translate-x-1 active:shadow-[2px_2px_0_0_#000000] hover:bg-gray-900 border-4 border-[#000000]'
        }`}
      >
        {isRecording ? 'Stop & Analyze' : 'Tap to Diagnose'}
      </button>
      {isRecording && <p className="text-lg font-bold animate-pulse text-[#000000]">Speak your symptoms clearly...</p>}
    </div>
  );
}
