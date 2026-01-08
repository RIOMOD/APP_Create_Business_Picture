
import React, { useState } from 'react';
import type { GeneratedImage } from '../types';
import Modal from './Modal';

interface ResultGridProps {
  isLoading: boolean;
  images: GeneratedImage[];
  prompt: string;
  numberOfImages: number;
  onUpdateImages: (images: GeneratedImage[]) => void;
}

const Skeleton: React.FC = () => (
  <div className="relative aspect-[9/16] bg-slate-800 rounded-2xl overflow-hidden animate-pulse">
     <div className="w-full h-full bg-slate-700 opacity-50"></div>
  </div>
);


const ResultGrid: React.FC<ResultGridProps> = ({ isLoading, images, prompt, numberOfImages, onUpdateImages }) => {
  const [modalState, setModalState] = useState<{ images: GeneratedImage[], index: number } | null>(null);

  const handleImageClick = (index: number) => {
    setModalState({ images, index });
  };

  const handleCloseModal = () => {
    setModalState(null);
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {Array.from({ length: numberOfImages }).map((_, index) => (
            <Skeleton key={index} />
          ))}
        </div>
      );
    }

    if (images.length > 0) {
      return (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {images.map((image, index) => (
            <div
              key={image.id}
              className="relative group cursor-pointer overflow-hidden rounded-2xl shadow-2xl hover:shadow-amber-500/10 transition-all duration-500 border border-slate-800 hover:border-amber-500/30"
              onClick={() => handleImageClick(index)}
            >
              <img
                src={image.url}
                alt={`Business Portrait ${image.id}`}
                className="w-full h-auto object-cover aspect-[9/16] transition-transform duration-700 group-hover:scale-105 allow-context-menu"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-8">
                 <div className="text-white bg-amber-500/90 backdrop-blur-md px-4 py-2 rounded-full text-xs font-bold text-slate-950 uppercase tracking-wider">
                    Phóng to
                 </div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="flex-grow flex flex-col items-center justify-center text-center text-slate-400 p-12 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/30">
        <div className="w-24 h-24 bg-slate-800/50 rounded-full flex items-center justify-center mb-6 border border-slate-700">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
        </div>
        <h3 className="text-xl font-bold text-slate-200">Chưa có chân dung nào</h3>
        <p className="mt-3 text-sm text-slate-500 max-w-sm">
          Hãy tải ảnh của bạn, chọn một phong cách doanh nhân và bắt đầu kiến tạo thương hiệu cá nhân ngay hôm nay.
        </p>
      </div>
    );
  };

  return (
    <div className="bg-slate-900 p-6 rounded-3xl shadow-xl border border-slate-800 h-full flex flex-col">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-slate-100 flex items-center">
          <span className="w-2 h-8 bg-amber-500 rounded-full mr-4"></span>
          Kết Quả Chân Dung
        </h2>
        {images.length > 0 && (
          <span className="bg-slate-800 text-amber-500 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-slate-700">
            AI Generated Collection
          </span>
        )}
      </div>
      <div className="flex-grow">
        {renderContent()}
      </div>
      {modalState && (
        <Modal
          isOpen={!!modalState}
          onClose={handleCloseModal}
          images={modalState.images}
          initialIndex={modalState.index}
          prompt={prompt}
          onUpdateImages={onUpdateImages}
        />
      )}
    </div>
  );
};

export default ResultGrid;
