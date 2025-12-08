import React, { useEffect } from 'react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type: ToastType;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000); // Auto close after 4 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: {
      bg: 'bg-white',
      border: 'border-l-4 border-green-500',
      icon: <CheckCircle className="text-green-500" size={20} />,
      titleColor: 'text-gray-800'
    },
    error: {
      bg: 'bg-white',
      border: 'border-l-4 border-red-500',
      icon: <XCircle className="text-red-500" size={20} />,
      titleColor: 'text-gray-800'
    },
    info: {
      bg: 'bg-white',
      border: 'border-l-4 border-indigo-500',
      icon: <Info className="text-indigo-500" size={20} />,
      titleColor: 'text-gray-800'
    }
  };

  const style = styles[type];

  return (
    <div className={`fixed top-4 right-4 z-[100] animate-in slide-in-from-right-full fade-in duration-300`}>
      <div className={`${style.bg} ${style.border} shadow-lg rounded-lg p-4 min-w-[300px] max-w-md flex items-start gap-3 pointer-events-auto ring-1 ring-black/5`}>
        <div className="shrink-0 mt-0.5">
          {style.icon}
        </div>
        <div className="flex-1 mr-2">
          <p className={`text-sm font-medium ${style.titleColor}`}>
            {message}
          </p>
        </div>
        <button 
          onClick={onClose} 
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
