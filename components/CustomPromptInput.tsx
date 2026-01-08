
import React, { useState, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import Tooltip from './Tooltip';

interface CustomPromptInputProps {
  customPrompt: string;
  onCustomPromptChange: (prompt: string) => void;
}

const CustomPromptInput: React.FC<CustomPromptInputProps> = ({ customPrompt, onCustomPromptChange }) => {
  const [isRecording, setIsRecording] = useState(false);
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Helper functions for Gemini Live Audio
  const encode = (bytes: Uint8Array) => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const createBlob = (data: Float32Array) => {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  };

  const stopRecording = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            const source = audioContext.createMediaStreamSource(stream);
            const scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContext.destination);
          },
          onmessage: (message) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              if (text) {
                onCustomPromptChange(customPrompt ? `${customPrompt} ${text}` : text);
              }
            }
          },
          onerror: (e) => {
            console.error('STT Error:', e);
            stopRecording();
          },
          onclose: () => {
            setIsRecording(false);
          }
        }
      });

      sessionRef.current = await sessionPromise;
      setIsRecording(true);
    } catch (err) {
      console.error('Không thể truy cập microphone:', err);
      alert('Vui lòng cấp quyền truy cập microphone để sử dụng tính năng này.');
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-slate-300 flex items-center">
           <span className="bg-amber-500 text-slate-950 rounded-full w-6 h-6 inline-flex items-center justify-center text-xs font-bold mr-3 shadow-sm shadow-amber-500/20">3</span>
           Yêu cầu riêng
        </h2>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleRecording}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all duration-300 border ${
              isRecording 
                ? 'bg-red-500/20 border-red-500 text-red-500 animate-pulse' 
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-amber-500 hover:border-amber-500/50'
            }`}
            title={isRecording ? "Đang nghe... Bấm để dừng" : "Bấm để nói yêu cầu"}
          >
            {isRecording ? (
              <div className="flex gap-0.5 items-center h-3">
                <div className="w-1 bg-red-500 h-2 animate-bounce" style={{ animationDelay: '0s' }}></div>
                <div className="w-1 bg-red-500 h-3 animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-1 bg-red-500 h-1 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
            <span className="text-[10px] font-bold uppercase tracking-wider">
              {isRecording ? "Đang nghe..." : "Nói yêu cầu"}
            </span>
          </button>
          
          <Tooltip content="Mô tả thêm các đặc điểm như: đeo kính, kiểu tóc, màu vest, hoặc biểu cảm khuôn mặt để kết quả chính xác hơn.">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500 hover:text-amber-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </Tooltip>
        </div>
      </div>
      <div className="relative">
        <textarea
          value={customPrompt}
          onChange={(e) => onCustomPromptChange(e.target.value)}
          placeholder="Ví dụ: Đeo kính, tóc vuốt ngược, mặc áo sơ mi trắng..."
          className="w-full h-24 p-4 bg-slate-800/50 border border-slate-700 rounded-xl focus:ring-1 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300 text-sm text-slate-200 resize-none placeholder-slate-500 outline-none"
          aria-label="Custom prompt details"
        />
        {isRecording && (
          <div className="absolute bottom-3 right-3">
             <span className="flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomPromptInput;
