
import React, { useState, useEffect } from 'react';

interface LoadingModalProps {
  isOpen: boolean;
  quotes: string[];
}

const LoadingModal: React.FC<LoadingModalProps> = ({ isOpen, quotes }) => {
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);

  useEffect(() => {
    if (isOpen && quotes.length > 0) {
      const interval = setInterval(() => {
        setCurrentQuoteIndex((prevIndex) => (prevIndex + 1) % quotes.length);
      }, 4000); 

      return () => clearInterval(interval);
    }
  }, [isOpen, quotes.length]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center z-50 transition-opacity duration-500">
      <div className="text-center text-slate-100 p-12 max-w-lg">
        <div className="relative mb-10">
          <svg className="animate-spin h-20 w-20 text-amber-500 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-10" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"></circle>
            <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-10 h-10 bg-amber-500/20 rounded-full animate-pulse"></div>
          </div>
        </div>
        
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-yellow-500">
          Đang Tạo 8 Chân Dung...
        </h2>
        <p className="text-slate-400 mt-3 text-sm font-medium tracking-wide uppercase">AI đang xử lý song song 8 biến thể chuyên nghiệp</p>

        <div className="mt-12 min-h-[100px] flex items-center justify-center px-6">
            <p className="text-xl font-medium italic text-slate-300 transition-all duration-1000 transform opacity-100 leading-relaxed border-l-2 border-amber-500 pl-6 text-left">
                "{quotes[currentQuoteIndex]}"
            </p>
        </div>
      </div>
    </div>
  );
};

export default LoadingModal;
