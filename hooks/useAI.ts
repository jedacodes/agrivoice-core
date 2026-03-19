'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export type AIState = 'Initial' | 'Downloading' | 'Ready' | 'Processing' | 'Error';

export interface AIAnalysis {
  disease: string;
  crop: string;
  treatment: string;
  severity: string;
  confidence: string;
  topMatches?: { disease: string; crop: string; confidence: string }[];
}

export function useAI() {
  const [state, setState] = useState<AIState>('Initial');
  const [progress, setProgress] = useState<{ file: string; progress: number } | null>(null);
  const [result, setResult] = useState<{ transcript: string, visionDescription: string, analysis: AIAnalysis | null } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    // Initialize WebWorker
    workerRef.current = new Worker(new URL('../workers/inference.worker.ts?v=9', import.meta.url), {
      type: 'module',
    });

    workerRef.current.onmessage = (e) => {
      const { type, data, error, transcript, visionDescription, analysis } = e.data;

      switch(type) {
        case 'progress':
          setState('Downloading');
          if (data.status === 'progress') {
            setProgress({ file: data.file, progress: data.progress });
          }
          break;
        case 'ready':
          setState('Ready');
          setProgress(null);
          break;
        case 'result':
          setResult({ transcript, visionDescription, analysis });
          setState('Ready');
          break;
        case 'error':
          setError(error);
          setState('Error');
          break;
      }
    };

    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const loadModels = useCallback(() => {
    setState('Downloading');
    workerRef.current?.postMessage({ type: 'load' });
  }, []);

  const runInference = useCallback((audioData: Float32Array | null, imageUrl: string | null) => {
    setState('Processing');
    setResult(null);
    workerRef.current?.postMessage({ type: 'infer', audioData, imageUrl });
  }, []);

  const resetState = useCallback(() => {
    setState('Ready');
    setResult(null);
  }, []);

  return { state, progress, result, error, loadModels, runInference, resetState };
}
