
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import type { GeneratedImage } from '../types';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: GeneratedImage[];
  initialIndex: number;
  prompt: string;
  onUpdateImages?: (images: GeneratedImage[]) => void;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, images: initialImages, initialIndex, prompt, onUpdateImages }) => {
    const [images, setImages] = useState<GeneratedImage[]>(initialImages);
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [brightness, setBrightness] = useState(100);
    const [contrast, setContrast] = useState(100);
    const [saturation, setSaturation] = useState(100);
    const [warmth, setWarmth] = useState(0); 
    const [hue, setHue] = useState(0); 
    const [isComparing, setIsComparing] = useState(false);
    const [aiEditPrompt, setAiEditPrompt] = useState('');
    const [isAiEditing, setIsAiEditing] = useState(false);
    
    const image = images[currentIndex];
    const modalRef = useRef<HTMLDivElement>(null);

    const resetFilters = () => {
        setBrightness(100);
        setContrast(100);
        setSaturation(100);
        setWarmth(0);
        setHue(0);
    };

    const handleAiEdit = async () => {
        if (!aiEditPrompt.trim()) return;
        
        setIsAiEditing(true);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            // Extract base64 data from data URL
            const base64Data = image.url.split(',')[1];
            const mimeType = image.url.split(';')[0].split(':')[1];

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: {
                    parts: [
                        { inlineData: { data: base64Data, mimeType } },
                        { 
                          text: `You are an expert high-end portrait photo editor. 
                          Modify this professional business portrait according to this instruction: "${aiEditPrompt}".
                          
                          CRITICAL RULES:
                          1. PRESERVE THE PERSON'S IDENTITY EXACTLY. Do not change their facial structure, features, or unique characteristics.
                          2. Maintain the professional lighting and high-quality "8k hyper-realistic photograph" aesthetic.
                          3. Only apply the requested change (e.g., adding sunglasses, changing tie color, darkening background) while keeping everything else as consistent as possible.
                          4. Harmonize the new elements with the existing skin tone and environment.
                          
                          Return only the edited image.` 
                        }
                    ]
                }
            });

            // Iterate through parts to find the image part correctly
            let newUrl = null;
            if (response.candidates?.[0]?.content?.parts) {
                for (const part of response.candidates[0].content.parts) {
                    if (part.inlineData) {
                        newUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                        break;
                    }
                }
            }

            if (newUrl) {
                const newImage: GeneratedImage = {
                    ...image,
                    id: `${image.id}-edited-${Date.now()}`,
                    url: newUrl
                };
                
                const newImages = [...images];
                newImages[currentIndex] = newImage;
                setImages(newImages);
                setAiEditPrompt('');
                
                // Sync back to parent state
                if (onUpdateImages) {
                    onUpdateImages(newImages);
                }
            }
        } catch (error) {
            console.error('AI Edit error:', error);
            alert('Lỗi khi chỉnh sửa bằng AI. Vui lòng thử lại.');
        } finally {
            setIsAiEditing(false);
        }
    };

    const applyPreset = (preset: 'vivid' | 'bw' | 'warm' | 'cool' | 'soft') => {
        resetFilters();
        switch (preset) {
            case 'vivid':
                setContrast(115);
                setSaturation(130);
                setBrightness(105);
                break;
            case 'bw':
                setSaturation(0);
                setContrast(120);
                setBrightness(110);
                break;
            case 'warm':
                setWarmth(30);
                setBrightness(105);
                break;
            case 'cool':
                setHue(190); 
                setSaturation(90);
                break;
            case 'soft':
                setContrast(90);
                setBrightness(105);
                setSaturation(95);
                break;
        }
    };

    const handlePrev = useCallback(() => {
        setCurrentIndex(prev => (prev === 0 ? images.length - 1 : prev - 1));
        resetFilters();
    }, [images.length]);

    const handleNext = useCallback(() => {
        setCurrentIndex(prev => (prev === images.length - 1 ? 0 : prev + 1));
        resetFilters();
    }, [images.length]);
    
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
            if (images.length > 1) {
                if (event.key === 'ArrowLeft') handlePrev();
                else if (event.key === 'ArrowRight') handleNext();
            }
            if (event.code === 'Space' && (event.target as HTMLElement).tagName !== 'TEXTAREA' && (event.target as HTMLElement).tagName !== 'INPUT') {
                event.preventDefault();
                setIsComparing(true);
            }
        };

        const handleKeyUp = (event: KeyboardEvent) => {
            if (event.code === 'Space') setIsComparing(false);
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        if (modalRef.current) modalRef.current.focus();

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [onClose, handlePrev, handleNext, images.length]);

    const filterString = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) sepia(${warmth}%) hue-rotate(${hue}deg)`;
    const filterStyle = { filter: isComparing ? 'none' : filterString };

    const getProcessedImageBlob = async (): Promise<Blob> => {
        const canvas = document.createElement('canvas');
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = image.url;
        await new Promise((resolve) => { img.onload = resolve; });

        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error("Could not get canvas context");

        ctx.filter = filterString;
        ctx.drawImage(img, 0, 0);

        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error("Canvas to Blob failed"));
            }, 'image/jpeg', 0.95);
        });
    };

    const handleDownload = async () => {
        try {
            const blob = await getProcessedImageBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `doanh-nhan-${image.id}.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
            console.error('Download error:', error);
            alert('Lỗi tải ảnh. Vui lòng thử lại.');
        }
    };

    if (!isOpen) return null;

    const FilterSlider = ({ label, value, min, max, onChange, icon }: any) => (
        <div className="space-y-2">
            <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span className="flex items-center gap-2">{icon}{label}</span>
                <span className="text-amber-500">{value}{label === 'Màu' ? '°' : '%'}</span>
            </div>
            <input 
                type="range" min={min} max={max} value={value} 
                onChange={(e) => onChange(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
        </div>
    );

    return (
        <div 
            className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center z-50 p-2 md:p-6 focus:outline-none" 
            onClick={(e) => e.target === e.currentTarget && onClose()}
            ref={modalRef}
            tabIndex={-1}
        >
            <div className="bg-slate-900 border border-slate-800 rounded-[2rem] shadow-2xl w-full max-w-6xl max-h-[98vh] flex flex-col md:flex-row overflow-hidden relative">
                <div className="flex-shrink-0 md:w-3/5 bg-black flex items-center justify-center relative group border-b md:border-b-0 md:border-r border-slate-800">
                    <img 
                        src={image.url} alt="Result" 
                        className="object-contain w-full h-full max-h-[50vh] md:max-h-[90vh] allow-context-menu transition-all duration-300"
                        style={filterStyle}
                    />
                    
                    {isAiEditing && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                            <svg className="animate-spin h-10 w-10 text-amber-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <p className="text-amber-500 font-bold uppercase tracking-widest text-xs">AI đang chỉnh sửa...</p>
                        </div>
                    )}

                    <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                        <button 
                            onMouseDown={() => setIsComparing(true)} onMouseUp={() => setIsComparing(false)}
                            onTouchStart={() => setIsComparing(true)} onTouchEnd={() => setIsComparing(false)}
                            className="bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-4 py-2 rounded-full border border-white/10 hover:bg-amber-500 hover:text-slate-950 transition-all uppercase tracking-widest flex items-center gap-2"
                        >
                            <span className="opacity-60">[Space]</span> So sánh gốc
                        </button>
                    </div>

                    {images.length > 1 && (
                        <>
                            <button onClick={handlePrev} className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-black/40 hover:bg-amber-500 rounded-full text-white hover:text-slate-950 transition-all opacity-0 group-hover:opacity-100"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                            <button onClick={handleNext} className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-black/40 hover:bg-amber-500 rounded-full text-white hover:text-slate-950 transition-all opacity-0 group-hover:opacity-100"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>
                        </>
                    )}
                </div>

                <div className="flex flex-col p-6 md:p-8 w-full md:w-2/5 overflow-y-auto custom-scrollbar">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h3 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500">Hiệu Chỉnh AI</h3>
                            <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 mt-1">Hoàn thiện thương hiệu cá nhân</p>
                        </div>
                        <button onClick={onClose} className="text-slate-500 hover:text-white transition-all text-sm font-bold border border-slate-700 w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-800">&times;</button>
                    </div>

                    <div className="mb-6 bg-slate-800/50 p-4 rounded-2xl border border-white/5">
                        <h4 className="text-[10px] font-bold text-amber-500/80 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
                            Chỉnh sửa bằng AI (Yêu cầu văn bản)
                        </h4>
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                value={aiEditPrompt}
                                onChange={(e) => setAiEditPrompt(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAiEdit()}
                                placeholder="Ví dụ: 'Thêm kính râm', 'Làm phông nền tối'..."
                                className="flex-grow bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 transition-all"
                            />
                            <button 
                                onClick={handleAiEdit}
                                disabled={isAiEditing || !aiEditPrompt.trim()}
                                className="bg-amber-500 text-slate-950 text-[10px] font-bold px-3 py-2 rounded-xl hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                Gửi
                            </button>
                        </div>
                    </div>

                    <div className="mb-6">
                        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Bộ lọc nhanh</h4>
                        <div className="flex flex-wrap gap-2">
                            {['vivid', 'bw', 'warm', 'cool', 'soft'].map(p => (
                                <button key={p} onClick={() => applyPreset(p as any)} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-[10px] font-bold text-slate-300 border border-slate-700 transition-all uppercase tracking-tighter">
                                    {p === 'vivid' ? 'Rực rỡ' : p === 'bw' ? 'Đen trắng' : p === 'warm' ? 'Ấm áp' : p === 'cool' ? 'Lạnh' : 'Mềm mại'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4 bg-slate-800/30 p-5 rounded-3xl border border-white/5 mb-6">
                        <div className="flex justify-between items-center">
                            <h4 className="text-[10px] font-bold text-amber-500/80 uppercase tracking-widest">Thủ công</h4>
                            <button onClick={resetFilters} className="text-[10px] font-bold text-slate-500 hover:text-amber-500 uppercase tracking-widest">Đặt lại</button>
                        </div>
                        <FilterSlider label="Sáng" value={brightness} min={50} max={150} onChange={setBrightness} icon="🔆" />
                        <FilterSlider label="T.Phản" value={contrast} min={50} max={150} onChange={setContrast} icon="🌗" />
                        <FilterSlider label="Bão Hòa" value={saturation} min={0} max={200} onChange={setSaturation} icon="🌈" />
                        <FilterSlider label="Độ ấm" value={warmth} min={0} max={100} onChange={setWarmth} icon="🌡️" />
                    </div>

                    <div className="mt-auto space-y-3">
                        <button onClick={handleDownload} className="w-full bg-amber-500 text-slate-950 font-bold py-4 rounded-2xl hover:bg-amber-400 transition-all shadow-xl shadow-amber-500/10 flex items-center justify-center gap-3 group">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform group-hover:translate-y-0.5 transition-transform" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                            Tải Ảnh Chất Lượng Cao
                        </button>
                        <div className="flex justify-center gap-3 text-[8px] text-slate-600 font-bold uppercase tracking-widest">
                            <span>ESC: Đóng</span>
                            <span>← →: Chuyển</span>
                            <span>Space: So sánh</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Modal;
