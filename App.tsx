
import React, { useState, useCallback, useEffect } from 'react';
import ImageUploader from './components/ImageUploader';
import ConceptSelector from './components/ConceptSelector';
import CustomPromptInput from './components/CustomPromptInput';
import ResultGrid from './components/ResultGrid';
import LoadingModal from './components/LoadingModal';
import TutorialModal from './components/TutorialModal';
import { CONCEPTS, LOADING_QUOTES } from './constants';
import { generatePortraits, refinePromptWithAI } from './services/geminiService';
import type { GeneratedImage } from './types';

const App: React.FC = () => {
  const [uploadedImage, setUploadedImage] = useState<{ file: File, preview: string } | null>(null);
  const [referenceImage, setReferenceImage] = useState<{ file: File, preview: string } | null>(null);
  const [selectedConcept, setSelectedConcept] = useState<string | null>('ceo_office_view');
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [finalPrompt, setFinalPrompt] = useState<string>('');

  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('hasSeenTutorial');
    if (!hasSeenTutorial) {
      setIsTutorialOpen(true);
      localStorage.setItem('hasSeenTutorial', 'true');
    }
  }, []);

  const handleImageUpload = (file: File, previewUrl: string) => {
    setUploadedImage({ file, preview: previewUrl });
    setError(null);
  };

  const handleReferenceUpload = (file: File, previewUrl: string) => {
    setReferenceImage({ file, preview: previewUrl });
    setSelectedConcept(null);
    setError(null);
  };

  const handleUpdateImages = (updatedImages: GeneratedImage[]) => {
    setGeneratedImages(updatedImages);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleGenerate = useCallback(async () => {
    if (!uploadedImage) {
      setError('Vui lòng tải ảnh chân dung khuôn mặt của bạn.');
      return;
    }
    if (!selectedConcept && !referenceImage) {
      setError('Vui lòng chọn một phong cách hoặc tải lên ảnh mẫu mong muốn.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedImages([]);

    try {
      let basePrompt = selectedConcept ? (CONCEPTS.find(c => c.key === selectedConcept)?.prompt || '') : "Follow the reference image style";
      if (customPrompt) basePrompt += `, ${customPrompt}`;

      const refinedPrompt = await refinePromptWithAI(basePrompt);
      setFinalPrompt(refinedPrompt);

      const imageBase64 = await fileToBase64(uploadedImage.file);
      const refBase64 = referenceImage ? await fileToBase64(referenceImage.file) : undefined;
      
      const params = {
        prompt: refinedPrompt,
        negativePrompt: 'blurry, grainy, deformed, distorted, ugly, disfigured, poorly drawn, extra limbs, bad anatomy, mutated, watermark, signature, text, multiple people, casual clothes, messy hair, low quality, cartoonish',
        aspectRatio: '9:16' as const,
        imageBase64,
        mimeType: uploadedImage.file.type,
        referenceImageBase64: refBase64,
        referenceMimeType: referenceImage?.file.type,
        numberOfImages: 8 as const,
        isFaceLockEnabled: true,
      };

      const results = await generatePortraits(params);
      setGeneratedImages(results);

    } catch (err: any) {
      setError(err.message || 'Đã xảy ra lỗi không xác định.');
    } finally {
      setIsLoading(false);
    }
  }, [uploadedImage, referenceImage, selectedConcept, customPrompt]);

  const isGenerateDisabled = isLoading || !uploadedImage || (!selectedConcept && !referenceImage);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans">
      <LoadingModal isOpen={isLoading} quotes={LOADING_QUOTES} />
      <TutorialModal isOpen={isTutorialOpen} onClose={() => setIsTutorialOpen(false)} />
      
      <header className="relative text-center py-8 bg-slate-900 shadow-xl mb-6 border-b border-slate-800">
        <button 
          onClick={() => setIsTutorialOpen(true)}
          className="absolute top-4 right-4 md:right-8 bg-slate-800 hover:bg-slate-700 text-amber-500 p-2 rounded-full border border-slate-700 transition-all group flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <span className="hidden md:inline text-xs font-bold uppercase tracking-wider">Hướng dẫn</span>
        </button>

        <h1 className="text-3xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 tracking-tight uppercase">
          App Ảnh Doanh Nhân
        </h1>
        <p className="mt-2 text-slate-400 font-medium tracking-widest text-sm uppercase">Nâng tầm thương hiệu cá nhân của bạn</p>
      </header>

      <main className="container mx-auto px-4 pb-12 max-w-[1400px] grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6">
          <div className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 space-y-4">
            <ImageUploader 
              id="face-uploader"
              onImageUpload={handleImageUpload} 
              preview={uploadedImage?.preview || null} 
            />
          </div>

          <div className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 space-y-4">
            <h2 className="text-xs font-bold text-amber-500 uppercase tracking-widest mb-2">Bước 2: Chọn mẫu bối cảnh</h2>
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-4">
                <p className="text-[10px] text-slate-500 uppercase mb-2">Tải ảnh mẫu riêng</p>
                <ImageUploader 
                  id="ref-uploader"
                  onImageUpload={handleReferenceUpload} 
                  preview={referenceImage?.preview || null} 
                />
                {referenceImage && (
                  <button 
                    onClick={() => setReferenceImage(null)}
                    className="mt-2 text-[10px] text-red-400 font-bold hover:text-red-300 transition-colors uppercase"
                  >
                    Xóa ảnh mẫu & dùng Concept mặc định
                  </button>
                )}
              </div>
              
              {!referenceImage && (
                <div>
                  <p className="text-[10px] text-slate-500 uppercase mb-2">Hoặc chọn Concept có sẵn</p>
                  <ConceptSelector selectedConcept={selectedConcept} onSelectConcept={setSelectedConcept} />
                </div>
              )}
            </div>
          </div>
          
          <div className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800">
            <CustomPromptInput customPrompt={customPrompt} onCustomPromptChange={setCustomPrompt} />
          </div>
          
          <div className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 sticky bottom-4 z-10">
            {error && <p className="text-red-400 text-xs text-center mb-3 font-semibold">{error}</p>}
            <button
              onClick={handleGenerate}
              disabled={isGenerateDisabled}
              className={`w-full text-slate-900 font-bold py-4 px-4 rounded-xl transition-all duration-300 text-lg shadow-lg
                ${isGenerateDisabled 
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-amber-400 to-yellow-600 hover:from-amber-300 hover:to-yellow-500 transform hover:-translate-y-1 active:translate-y-0'
                }`}
            >
              {isLoading ? 'Đang Phác Thảo...' : '✨ Tạo Bộ 8 Chân Dung'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 xl:col-span-9 flex flex-col h-full">
          <ResultGrid 
            isLoading={isLoading} 
            images={generatedImages} 
            prompt={finalPrompt}
            numberOfImages={8}
            onUpdateImages={handleUpdateImages}
          />
        </div>
      </main>
      
      <footer className="text-center py-8 text-slate-500 text-xs border-t border-slate-900 mt-8">
        © 2025 App Ảnh Doanh Nhân - Powered by Gemini AI
      </footer>
    </div>
  );
};

export default App;
