
import React from 'react';
import { CONCEPTS } from '../constants';
import Tooltip from './Tooltip';

interface ConceptSelectorProps {
  selectedConcept: string | null;
  onSelectConcept: (conceptKey: string) => void;
}

const ConceptSelector: React.FC<ConceptSelectorProps> = ({ selectedConcept, onSelectConcept }) => {
  return (
    <div className="bg-slate-900 p-5 rounded-2xl shadow-lg border border-slate-800 flex-grow overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-slate-300 flex items-center flex-shrink-0">
          <span className="bg-amber-500 text-slate-950 rounded-full w-6 h-6 inline-flex items-center justify-center text-xs font-bold mr-3 shadow-sm shadow-amber-500/20">2</span>
          Chọn phong cách
        </h2>
        <Tooltip content="Lựa chọn bối cảnh và trang phục phù hợp với vị thế mong muốn. AI sẽ tự động phối hợp ánh sáng và không gian theo concept này.">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-500 hover:text-amber-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </Tooltip>
      </div>
      <div className="grid grid-cols-1 gap-2.5 overflow-y-auto pr-2 custom-scrollbar" style={{ maxHeight: '50vh' }}>
        {CONCEPTS.map((concept) => (
          <button
            key={concept.key}
            onClick={() => onSelectConcept(concept.key)}
            className={`group w-full flex items-center gap-3 p-2 rounded-xl border transition-all duration-300 focus:outline-none
              ${selectedConcept === concept.key 
                ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 scale-[1.02]' 
                : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800 hover:border-slate-600 hover:text-slate-200'
              }`}
          >
            {concept.thumbnail && (
              <div className="flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden border border-white/10 shadow-inner">
                <img 
                  src={concept.thumbnail} 
                  alt={concept.label} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
            )}
            <span className="text-[11px] md:text-xs font-bold text-left leading-tight">
              {concept.label}
            </span>
            {selectedConcept === concept.key && (
              <div className="ml-auto">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-950" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ConceptSelector;
