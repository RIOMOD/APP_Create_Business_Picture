
import React, { useState } from 'react';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const steps = [
  {
    title: "Tải Ảnh Chân Dung",
    description: "Chọn một bức ảnh chụp rõ mặt, ánh sáng tốt. AI sẽ giữ lại đường nét khuôn mặt của bạn để kiến tạo chân dung mới.",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    )
  },
  {
    title: "Chọn Phong Cách",
    description: "Lựa chọn concept doanh nhân phù hợp với thương hiệu cá nhân: CEO tòa nhà, Diễn giả, hay Giám đốc sáng tạo.",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    )
  },
  {
    title: "Yêu Cầu Riêng",
    description: "Thêm các mô tả cụ thể như: 'đeo kính', 'mặc vest trắng', 'môi mỉm cười' để có kết quả ưng ý nhất.",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    )
  },
  {
    title: "Tạo & Tải Ảnh",
    description: "Nhấn nút 'Tạo Chân Dung'. Sau khi AI hoàn thành, bạn có thể phóng to, tải về hoặc chia sẻ ngay lên mạng xã hội.",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
      </svg>
    )
  }
];

const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  const [activeStep, setActiveStep] = useState(0);

  if (!isOpen) return null;

  const handleNext = () => {
    if (activeStep < steps.length - 1) {
      setActiveStep(activeStep + 1);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center z-[60] p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-300">
        <div className="p-8 text-center">
          <div className="mb-6 flex justify-center">
             <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center border border-amber-500/20">
                {steps[activeStep].icon}
             </div>
          </div>
          
          <h3 className="text-2xl font-bold text-slate-100 mb-4">{steps[activeStep].title}</h3>
          <p className="text-slate-400 leading-relaxed mb-8">
            {steps[activeStep].description}
          </p>

          <div className="flex justify-center gap-2 mb-8">
            {steps.map((_, i) => (
              <div 
                key={i} 
                className={`h-1.5 rounded-full transition-all duration-300 ${i === activeStep ? 'w-8 bg-amber-500' : 'w-2 bg-slate-700'}`}
              />
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={handleNext}
              className="w-full bg-gradient-to-r from-amber-400 to-yellow-600 text-slate-950 font-bold py-4 rounded-2xl shadow-lg hover:from-amber-300 hover:to-yellow-500 transition-all"
            >
              {activeStep === steps.length - 1 ? 'Bắt Đầu Ngay' : 'Tiếp Theo'}
            </button>
            <button
              onClick={onClose}
              className="text-slate-500 hover:text-slate-300 text-xs font-bold uppercase tracking-widest transition-colors py-2"
            >
              Bỏ qua hướng dẫn
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TutorialModal;
