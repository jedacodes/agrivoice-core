import { pipeline, env } from '@huggingface/transformers';

// Disable sending telemetry and set local only, but we allow remote to download first
env.allowLocalModels = false;

const asrPipelineId = 'Xenova/whisper-base.en';
const vlmPipelineId = 'Xenova/vit-gpt2-image-captioning';

class PipelineSingleton {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static asrInstance: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static vlmInstance: any = null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static async getASR(progressCallback: any) {
    if (this.asrInstance === null) {
      this.asrInstance = await pipeline('automatic-speech-recognition', asrPipelineId, {
        device: 'wasm', // Uses Wasm for better compatibility
        progress_callback: progressCallback
      });
    }
    return this.asrInstance;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static async getVLM(progressCallback: any) {
    if (this.vlmInstance === null) {
      this.vlmInstance = await pipeline('image-to-text', vlmPipelineId, {
        device: 'wasm',
        dtype: 'q8', // Quantized 8-bit for BLIP
        progress_callback: progressCallback
      });
    }
    return this.vlmInstance;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cropsDb: any = null;

self.addEventListener('message', async (e: MessageEvent) => {
  const { type, audioData, imageUrl } = e.data;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const notifyProgress = (data: any) => {
    self.postMessage({ type: 'progress', data });
  };

  if (type === 'load') {
    try {
      // 1. Load pipelines
      await PipelineSingleton.getASR(notifyProgress);
      await PipelineSingleton.getVLM(notifyProgress);
      
      // 2. Load the expert system local DB
      // In some Next.js Dev/PWA cases, the worker is an opaque blob.
      // We safely resolve the absolute path to to the db:
      const origin = self.location.origin.replace('blob:', '');
      const dbUrl = new URL('/crops_nigeria.json', origin === 'null' ? 'http://localhost:3000' : origin);
      const res = await fetch(dbUrl.href);
      cropsDb = await res.json();
      
      self.postMessage({ type: 'ready' });
    } catch (err) {
      self.postMessage({ type: 'error', error: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  if (type === 'infer') {
    try {
      const asr = await PipelineSingleton.getASR(() => {});
      const vlm = await PipelineSingleton.getVLM(() => {});

      let transcript = '';
      if (audioData) {
         const result = await asr(audioData);
         transcript = result.text.trim();
      }

      let visionDescription = '';

      if (imageUrl) {
         try {
             const result = await vlm(imageUrl, { max_new_tokens: 50 });
             visionDescription = Array.isArray(result) ? result[0].generated_text : (result.generated_text || '');
         } catch(e) {
             console.error("VLM Error:", e);
             visionDescription = "Visual analysis failed or model too large.";
         }
      }

      // Expert System RAG logic
      const analysis = analyzeWithRAG(transcript, visionDescription);

      self.postMessage({ type: 'result', transcript, visionDescription, analysis });
    } catch (err) {
      console.error(err);
      self.postMessage({ type: 'error', error: err instanceof Error ? err.message : String(err) });
    }
  }
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function analyzeWithRAG(transcript: string, visionText: string) {
  if (!cropsDb) return null;
  
  const text = (transcript + ' ' + visionText).toLowerCase();
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let match: any = null;
  let maxScore = 0;
  
  for (const disease of cropsDb.diseases) {
    let score = 0;
    
    // Keyword matching over combined text
    if (text.includes(disease.name.toLowerCase())) score += 60;
    if (text.includes(disease.crop.toLowerCase())) score += 30;
    
    for (const symptom of disease.symptoms) {
       for (const word of symptom.toLowerCase().split(' ')) {
           if (word.length > 3 && text.includes(word)) {
               score += 5;
           }
       }
    }
    
    if (score > maxScore) {
       maxScore = score;
       match = disease;
    }
  }
  
  // Confidence Threshold for Fallback
  // If maxScore is incredibly low, return a fallback
  if (maxScore < 20 || !match) {
    return {
      disease: "Unidentified Condition",
      crop: "Unknown",
      treatment: "Please provide a clearer image or describe the symptoms in more detail.",
      severity: "Unknown",
      confidence: "0.0"
    };
  }

  // Calculate final confidence
  const confidence = Math.min(99.9, maxScore > 100 ? 99 : Math.max(50, maxScore));

  return {
    disease: match.name,
    crop: match.crop,
    treatment: match.treatment,
    severity: match.severity,
    confidence: confidence.toFixed(1)
  };
}
