
import React, { useCallback, useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import ImageCropperModal from './ImageCropperModal';
import Tooltip from './Tooltip';

interface ImageUploaderProps {
  onImageUpload: (file: File, previewUrl: string) => void;
  preview: string | null;
  id: string; // Thêm ID để phân biệt các input file khác nhau
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ 
  onImageUpload, 
  preview,
  id
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<{file: File, url: string} | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);

  const handleFileChange = (files: FileList | null) => {
    if (files && files.length > 0) {
      const file = files[0];
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert('Định dạng file không hợp lệ. Vui lòng chọn JPG, PNG, hoặc WebP.');
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        alert('Dung lượng file quá lớn. Vui lòng chọn ảnh nhỏ hơn 15MB.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImageToCrop({ file, url: result });
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async () => {
    if (!preview) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Sử dụng fetch để lấy Blob từ preview URL (hỗ trợ cả blob: và data:)
      const responseBlob = await fetch(preview);
      const blob = await responseBlob.blob();
      
      const base64Data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]);
        };
        reader.readAsDataURL(blob);
      });
      
      const mimeType = blob.type;

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType } },
            { text: "Hãy phân tích khuôn mặt và phong thái của người trong ảnh này. Gợi ý phong cách doanh nhân phù hợp nhất (ví dụ: CEO quyết đoán, Nhà sáng tạo trẻ, Diễn giả truyền cảm hứng). Hãy đưa ra nhận xét ngắn gọn, tinh tế và chuyên nghiệp bằng tiếng Việt." }
          ]
        },
        config: {
          thinkingConfig: { thinkingBudget: 32768 }
        }
      });

      setAnalysisResult(response.text || "AI không thể phân tích vào lúc này.");
    } catch (error) {
      console.error('Analysis error:', error);
      setAnalysisResult("Có lỗi khi phân tích ảnh. Vui lòng thử lại.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCropComplete = (croppedFile: File, previewUrl: string) => {
    onImageUpload(croppedFile, previewUrl);
    setImageToCrop(null); 
    setAnalysisResult(null);
  };

  const handleUseOriginal = () => {
      if (imageToCrop) {
        onImageUpload(imageToCrop.file, imageToCrop.url);
        setImageToCrop(null);
        setAnalysisResult(null);
      }
  };

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileChange(e.dataTransfer.files);
  }, []);

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileChange(e.target.files);
    e.target.value = ''; 
  };
  
  const triggerFileInput = (e: React.MouseEvent) => {
    e.stopPropagation();
    document.getElementById(id)?.click();
  }

  return (
    <div className="space-y-4">
      {imageToCrop && (
        <ImageCropperModal
          isOpen={!!imageToCrop}
          onClose={() => setImageToCrop(null)}
          imgSrc={imageToCrop.url}
          onConfirm={handleCropComplete}
          onUseOriginal={handleUseOriginal}
        />
      )}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-300 flex items-center">
          {id === 'face-uploader' && <span className="bg-amber-500 text-slate-950 rounded-full w-6 h-6 inline-flex items-center justify-center text-xs font-bold mr-3 shadow-sm shadow-amber-500/20">1</span>}
          {id === 'face-uploader' ? 'Tải ảnh chân dung' : 'Ảnh bối cảnh mẫu'}
        </h2>
        {preview && id === 'face-uploader' && (
          <button 
            onClick={analyzeImage}
            disabled={isAnalyzing}
            className="text-[10px] font-bold text-amber-500 hover:text-amber-400 flex items-center gap-1 transition-all"
          >
            {isAnalyzing ? (
              <span className="flex items-center gap-1">
                <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Đang phân tích...
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" /></svg>
                Phân tích phong thái
              </span>
            )}
          </button>
        )}
      </div>
      
      <div 
        className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl transition-all duration-300 ${isDragging ? 'border-amber-400 bg-slate-800' : 'border-slate-700 bg-slate-800/30'} ${!preview ? 'cursor-pointer hover:border-amber-500/50 hover:bg-slate-800/50' : ''}`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={!preview ? (e) => triggerFileInput(e) : undefined}
      >
        <input 
          type="file" 
          id={id} 
          className="hidden" 
          accept="image/jpeg,image/png,image/webp"
          onChange={onFileInputChange}
        />
        {preview ? (
          <div className="flex flex-col w-full gap-4">
            <div className="flex items-center gap-4">
              <img src={preview} alt="Xem trước" className="h-20 w-20 rounded-xl object-cover shadow-lg border border-slate-700" />
              <div className="flex-grow">
                  <p className="text-sm text-green-400 font-bold mb-1 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Sẵn sàng
                  </p>
                  <button onClick={(e) => triggerFileInput(e)} className="text-xs font-semibold text-amber-500 hover:text-amber-400 transition-colors">
                      Đổi ảnh khác
                  </button>
              </div>
            </div>
            
            {analysisResult && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 animate-in fade-in slide-in-from-top-1">
                <p className="text-[10px] text-amber-500 font-bold uppercase tracking-widest mb-1 flex items-center gap-1">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                  Gợi ý từ AI:
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed italic">
                  {analysisResult}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-slate-600 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-xs text-slate-400">
              <span className="font-bold text-slate-200">Bấm để chọn</span> hoặc kéo thả
            </p>
            <p className="text-[10px] text-slate-500 mt-2">Định dạng: JPG, PNG, WebP</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageUploader;
